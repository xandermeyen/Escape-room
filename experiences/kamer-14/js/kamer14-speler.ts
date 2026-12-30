/**
 * kamer14-speler.ts: alles wat Speler A (het bureau van An) en Speler B (de
 * kamer van Lena) gemeen hebben. speler-a.ts en speler-b.ts geven enkel nog
 * hun rol en eigen extra's mee (bij B de voicemail).
 *
 * De pagina is een tekening met klikbare voorwerpen. Een voorwerp opent een
 * close-up (<dialog class="closeup">) met documenten en soms een slot.
 * Wat pas later vrijkomt, draagt data-na="p1 p3": het blijft verborgen tot
 * al die puzzels opgelost zijn. data-weg-na="p2" verdwijnt juist zodra p2
 * opgelost is. Zo staat de hele vrijgave in de HTML en niet verspreid in code.
 */
import '../../../shared/js/sentry.ts';
import { luisterNaarStatus, bewaakSessieGesloten } from '../../../shared/js/session.ts';
import { MAX_FOUTE_POGINGEN } from './einde-verloop.ts';
import { koppelHints, sessieUitUrl } from '../../../shared/js/utils.ts';
import { installeerNavigatieGuard } from '../../../shared/js/game.ts';
import {
  KAMER14_TIMER_WAARSCHUWINGEN,
  KAMER14_VRIJGAVE,
  KAMER14_LAATSTE,
} from './kamer14-config.ts';
import { toonVolledigeBladzijde } from './bladzijde.ts';
import {
  registreerVrijgaves,
  luisterNaarHints,
  puzzelUitHintBlok,
} from '../../../shared/js/speldata.ts';
import { initHulp } from '../../../shared/js/hulp.ts';
import { meetSpel } from '../../../shared/js/meet.ts';
import { koppelDemoModus } from '../../../shared/js/demo.ts';
import {
  KAMER14_INACTIEF,
  KAMER14_HULP_HTML,
  kamer14VrijgaveMelding,
  type Kamer14Rol,
} from './kamer14-hulp.ts';
import { speelUnlock, speelEnvelopGeluid, FRAGMENT_NA_PUZZEL, type FragmentId } from './audio.ts';
import { initialiseerTimer } from '../../../shared/js/timer.ts';
import { initRapportDoel, updateRapportDoel } from './rapport-doel.ts';
import { toonBerichten, toonGeluidsmelding } from './berichten.ts';
import { hintBlokId, initHints, updateHints } from './hints.ts';
import { haalFoutRapporten } from './kamer14-rapport.ts';
import { initCloseups } from './closeups.ts';
import { koppelPuzzels } from './kamer14-puzzels.ts';
import { maakSpelerGeluid } from './kamer14-geluid.ts';

type Status = Record<string, boolean>;

export interface SpelerConfig {
  rol: Kamer14Rol;
  /** Eigen extra's van deze speler. */
  extra?: (ctx: SpelerContext) => void;
}

export interface SpelerContext {
  sessie: string;
  zorgVoorAudio: () => void;
}

const ANDER: Record<Kamer14Rol, { naam: string; pagina: string }> = {
  a: { naam: 'Speler B', pagina: 'speler-b.html' },
  b: { naam: 'Speler A', pagina: 'speler-a.html' },
};
const NAAM: Record<Kamer14Rol, string> = { a: 'Speler A', b: 'Speler B' };

/** Zijn alle puzzels in de lijst opgelost? Een lege lijst is altijd vrij. */
export function isVrij(p: Status, na: string[]): boolean {
  return na.every(nr => !!p[nr]);
}

/** Leest data-na / data-weg-na ("p1 p3") als lijst. */
export function puzzelLijst(waarde: string | undefined): string[] {
  return (waarde ?? '').split(/\s+/).filter(Boolean);
}

/**
 * Past de zichtbaarheid toe volgens data-na en data-weg-na. Geeft de
 * elementen terug die net zichtbaar werden (voor de gele "nieuw"-gloed).
 */
export function pasZichtbaarheidToe(p: Status, root: ParentNode = document): Element[] {
  const nieuw: Element[] = [];
  root.querySelectorAll('[data-na]').forEach(el => {
    const zichtbaar = isVrij(p, puzzelLijst((el as HTMLElement).dataset['na']));
    if (zichtbaar && el.hasAttribute('hidden')) nieuw.push(el);
    el.toggleAttribute('hidden', !zichtbaar);
  });
  root.querySelectorAll('[data-weg-na]').forEach(el => {
    el.toggleAttribute('hidden', isVrij(p, puzzelLijst((el as HTMLElement).dataset['wegNa'])));
  });
  return nieuw;
}

/** Laat net vrijgekomen voorwerpen gloeien. True als er minstens één op de tekening ligt. */
function markeerNieuw(elementen: Element[]): boolean {
  for (const el of elementen) {
    if (el.matches('.voorwerp')) el.classList.add('nieuw');
    else if (el.matches('li')) el.querySelector('[data-open]')?.classList.add('nieuw');
  }
  return elementen.some(el => el.matches('.voorwerp'));
}

/** Opgeloste sloten staan open en zijn niet meer te bedienen. */
function tekenSloten(p: Status): void {
  document.querySelectorAll<HTMLElement>('.slot-paneel[data-puzzel]').forEach(paneel => {
    const isOpgelost = !!p[paneel.dataset['puzzel'] ?? ''];
    paneel.classList.toggle('opgelost', isOpgelost);
    if (!isOpgelost) return;
    paneel
      .querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button')
      .forEach(el => (el.disabled = true));
  });
}

/** De weg naar het rapport: in de zijbalk én onder de bladzijde, waar de spelers dan kijken. */
function toonRapportKnoppen(href: string, bijKlik: () => void): void {
  document.querySelectorAll('[data-rapport-knop]').forEach(plek => {
    if (plek.childElementCount > 0) return;
    const link = document.createElement('a');
    link.href = href;
    link.className = 'rapport-knop';
    link.textContent = 'Schrijf het rapport voor An';
    link.addEventListener('click', bijKlik);
    plek.append(link);
  });
}

/** De eerste stand van Firebase komt doorgaans binnen 2 seconden. */
const WACHT_NA_LADEN_MS = 4000;

/**
 * Geeft het verhaalfragment bij een puzzel, maar enkel als die opgelost wordt terwijl de
 * pagina open is. Na een herlaad blijft het stil.
 */
function maakFragmentKiezer(): (p: Status) => FragmentId[] {
  const geladenOp = Date.now();
  const gehad = new Set<string>();
  return p => {
    const net = Object.entries(FRAGMENT_NA_PUZZEL).filter(([nr]) => p[nr] && !gehad.has(nr));
    net.forEach(([nr]) => gehad.add(nr));
    return Date.now() - geladenOp > WACHT_NA_LADEN_MS ? net.map(([, id]) => id) : [];
  };
}

/**
 * De host of de andere speler sloot de sessie. Kwam dat door twee foute rapporten, dan
 * hoort ook deze speler het einde "Vermist" te zien, niet "tijd voorbij".
 */
async function naarSlotpagina(sessie: string): Promise<void> {
  const fouten = await haalFoutRapporten(sessie).catch(() => 0);
  const pagina = fouten >= MAX_FOUTE_POGINGEN ? 'einde.html' : 'tijd-voorbij.html';
  window.location.href = `${pagina}?sessie=${encodeURIComponent(sessie)}`;
}

export function startSpelerPagina({ rol, extra }: SpelerConfig): void {
  const sessie = sessieUitUrl();
  const sessieParam = `sessie=${encodeURIComponent(sessie)}`;
  const ander = ANDER[rol];
  meetSpel('game_start', sessie, { rol });

  // ── Navigatie, demo en klok ──
  const schakelGuardUit = installeerNavigatieGuard();
  koppelDemoModus(
    sessie,
    NAAM[rol],
    [{ label: ander.naam, href: `${ander.pagina}?${sessieParam}` }],
    schakelGuardUit,
  );
  void initialiseerTimer(sessie, {
    waarschuwingen: KAMER14_TIMER_WAARSCHUWINGEN,
    voorRedirect: schakelGuardUit,
  });
  bewaakSessieGesloten(sessie, () => {
    schakelGuardUit();
    void naarSlotpagina(sessie);
  });
  const sysCase = document.getElementById('sys-case');
  if (sysCase) sysCase.textContent = `Sessie ${sessie}`;

  // ── Hints, close-ups en puzzels ──
  const geluid = maakSpelerGeluid(rol, sessie);
  initHints(rol);
  const hulp = initHulp({
    hintBlokVoor: puzzel => hintBlokId(rol, puzzel),
    vrijgave: KAMER14_VRIJGAVE,
    inactiefMeldingen: KAMER14_INACTIEF[rol],
    vrijgaveMelding: (oud, nieuw) => kamer14VrijgaveMelding(rol, oud, nieuw),
    hulpHtml: KAMER14_HULP_HTML,
  });
  initCloseups(() => {
    geluid.zorgVoorAudio();
    speelEnvelopGeluid();
  });
  koppelPuzzels({ sessie, rol, naamAnder: ander.naam, hulp });
  koppelHints();
  extra?.({ sessie, zorgVoorAudio: geluid.zorgVoorAudio });
  initRapportDoel();
  toonGeluidsmelding(geluid.zetGeluidAan);

  // ── Alles bijwerken na een statuswijziging ──
  const nieuweFragmenten = maakFragmentKiezer();
  let isEersteStatus = true;

  function werkBij(p: Status): void {
    document.body.dataset['opgelost'] = Object.keys(p)
      .filter(nr => p[nr])
      .join(' ');
    const nieuw = pasZichtbaarheidToe(p);
    if (!isEersteStatus && markeerNieuw(nieuw)) speelUnlock();
    isEersteStatus = false;
    tekenSloten(p);
    for (const id of nieuweFragmenten(p)) {
      speelUnlock();
      geluid.speelMetOndertitel(id);
    }
    const bladzijde = document.getElementById('bladzijde-volledig');
    if (p['p6'] && bladzijde) toonVolledigeBladzijde(bladzijde);
    if (p[KAMER14_LAATSTE])
      toonRapportKnoppen(`einde.html?${sessieParam}&rol=${rol}`, schakelGuardUit);
    updateHints(p);
    updateRapportDoel(p);
    toonBerichten(p, undefined, id => geluid.speelMetOndertitel(id, 0));
  }

  const stop = luisterNaarStatus(sessie, puzzels => {
    werkBij(puzzels);
    registreerVrijgaves(sessie, puzzels, KAMER14_VRIJGAVE);
    hulp.status(puzzels);
  });
  window.addEventListener('pagehide', stop);

  // ── Speldata: geopende hintstappen ──
  luisterNaarHints(sessie, blokId => {
    const puzzel = puzzelUitHintBlok(blokId);
    return puzzel ? { puzzel, rol } : null;
  });
}
