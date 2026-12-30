/**
 * speler-2034.ts — Bureau X, honderd jaar later.
 * Leest live wat 1934 achterliet en lost de puzzels op.
 * Antwoorden staan als SHA-256 hash in de bundle (zelfde aanpak als kamer-14).
 */
import '../../../shared/js/sentry.ts';
import { bewaakHints } from './dua-hints.ts';
import {
  luisterNaarStatus,
  puzzelVoltooid,
  sluitSessie,
  bewaakSessieGesloten,
} from '../../../shared/js/session.ts';
import { metVangnet } from '../../../shared/js/verbinding.ts';
import {
  antwoordKlopt,
  requireEl,
  escHtml,
  beoordeelAntwoord,
  type Beoordeling,
  koppelHints,
} from '../../../shared/js/utils.ts';
import {
  registreerPoging,
  registreerOpgelost,
  registreerVrijgaves,
  luisterNaarHints,
  puzzelUitHintBlok,
} from '../../../shared/js/speldata.ts';
import { initHulp } from '../../../shared/js/hulp.ts';
import { meetSpel } from '../../../shared/js/meet.ts';
import { koppelDemoModus } from '../../../shared/js/demo.ts';
import {
  DUA_HASHES,
  DUA_REGELS,
  DUA_VRIJGAVE,
  DUA_P1,
  beoordeelDoorslag,
  archiefNummer,
} from './dua-config.ts';
import { duaInactief, duaHulpHtml, duaVrijgaveMelding } from './dua-hulp.ts';
import { duaTaal, tekst, vul } from './dua-tekst.ts';
import {
  luisterDua,
  wisVerstopPlekAls,
  wisPin1934Als,
  luisterRapportIngediend,
  verhoogVerdenking,
  dienDuaRapportIn,
  zetBadge,
  DOORZOCHT,
  type DuaState,
} from './dua-session.ts';
import {
  melding,
  volgDuaKlok,
  koppelMeta,
  tekenVoortgang,
  ontgrendeld,
  duaHint,
  koppelAanwezigheid,
  koppelMuteKnop,
  koppelEasterEggs,
  herstelHints,
  controleerSessie,
  leesSessie,
  maakSvgToegankelijk,
  meldInsigne,
  type PuzzelStatus,
} from './dua-ui.ts';
import { STUKKEN_2034, maakScherm, toonNieuw } from './dua-scherm.ts';
import { startSfeer, fx, koppelTypgeluid } from './dua-audio.ts';
import { speelStem } from './dua-stemmen.ts';
import { startDua } from './dua-start.ts';

// Eerst de taal van de sessie en de vertaalde pagina, dan pas de rest (ADR-001, G1).
await startDua();
const T = tekst().s2034;
// P1 in de speltaal: dezelfde brief als 1934 (dua-config.ts).
const P1 = DUA_P1[duaTaal()];
const BRIEFTEKST = P1.brief;

/** Een <p class="hintje"> met platte tekst. */
function hintje(zin: string): HTMLParagraphElement {
  const p = document.createElement('p');
  p.className = 'hintje';
  p.textContent = zin;
  return p;
}

const sessie = leesSessie();
meetSpel('game_start', sessie, { rol: '2034' });
const rol = new URLSearchParams(window.location.search).get('rol') ?? 'archivaris';

requireEl('sys-case').textContent = vul(tekst().kop.sysCase, { sessie });
requireEl('sys-rol').textContent =
  `2034 · ${rol === 'restaurateur' ? tekst().kop.rol.restaurateur : tekst().kop.rol.archivaris}`;

// Demomodus: wisselen naar 1934 zonder lobby (zie demo.ts).
koppelDemoModus(sessie, '2034', [
  { label: '1934', href: `speler-1934.html?sessie=${encodeURIComponent(sessie)}&rol=schrijver` },
]);

// Antwoord-hashes staan in dua-config.ts (nooit plain-text in de bundle).
const HASH_WOORD = P1.woordHash; // P1, in de speltaal
const HASH_ROUTE = DUA_HASHES.route ?? []; // P3
const HASH_PLEK = DUA_HASHES.plek ?? []; // P5 overleeft de eeuw

// ── Hulp: hint-tip, verhaalmeldingen, vrijgave en "Hulp nodig?" ──
const hulp = initHulp({
  hintBlokVoor: puzzel =>
    (
      ({ p1: 'hint-p1', p2: 'hint-p2', p3: 'hint-p3', p4: 'hint-p4b', p5: 'hint-p5' }) as Record<
        string,
        string
      >
    )[puzzel] ?? null,
  vrijgave: DUA_VRIJGAVE,
  inactiefMeldingen: duaInactief('2034'),
  vrijgaveMelding: (oud, nieuw) => {
    const m = duaVrijgaveMelding('2034', oud, nieuw);
    if (m) fx.radio();
    return m;
  },
  hulpHtml: duaHulpHtml(),
});

/** Een mislukte poging: hulp (hint-tip) en speldata, met wat er geprobeerd werd. */
function poging(puzzel: string, oordeel: Beoordeling, invoer?: string): void {
  hulp.poging(puzzel, oordeel);
  if (oordeel !== 'juist') void registreerPoging(sessie, puzzel, oordeel, invoer);
}

/**
 * Puzzel opgelost: status voor beide tijdperken en speldata. False als het bewaren
 * mislukte; de speler ziet dan de verbindingsbalk en hoort geen "opgelost" te lezen.
 */
async function voltooi(nr: number): Promise<boolean> {
  if (!(await puzzelVoltooid(sessie, nr))) return false;
  void registreerOpgelost(sessie, `p${nr}`);
  return true;
}

luisterNaarHints(sessie, blokId => {
  const puzzel = puzzelUitHintBlok(blokId);
  return puzzel ? { puzzel, rol: '2034' } : null;
});

let dua: DuaState = {};
let puzzels: PuzzelStatus = {};

koppelHints(blokId => duaHint(sessie, blokId));
bewaakHints();

// ═══════════════════ P0: HET ZEGEL ═══════════════════
function tekenZegel(): void {
  // Is de handdruk al bevestigd (door jou, een teamgenoot of vóór een herlaad),
  // dan hoort de bevestigknop er niet meer te staan.
  if (puzzels['p0']) {
    requireEl('zegel-actie').style.display = 'none';
    return;
  }
  if (!dua.p0zegel) return;
  requireEl('zegel-tekst').textContent = T.zegelTekst;
  requireEl('zegel-toon').innerHTML = '<span class="zegel">D.U.A.</span>';
  requireEl('zegel-actie').style.display = 'block';
}

document.getElementById('btn-zegel-bevestig')?.addEventListener(
  'click',
  metVangnet('speler-2034 btn-zegel-bevestig', async () => {
    if (!dua.p0zegel || puzzels['p0']) return;
    fx.kerkklok(1, true);
    if (!(await voltooi(0))) return;
    requireEl('zegel-actie').style.display = 'none';
    melding(T.handdruk);
  }),
);

// ═══════════════════ P1: DE DOORSLAG ═══════════════════
function briefWoord(): string {
  const letters = (dua.brief?.letters ?? '').split(',').filter(Boolean).map(Number);
  return letters
    .sort((a, b) => a - b)
    .map(i => BRIEFTEKST[i])
    .join('');
}

// null = nog niet gekend (eerste keer tekenen: geen scanner bij een herlaad)
let doorslagGezien: boolean | null = null;

function tekenDoorslag(): void {
  const inhoud = requireEl('doorslag-inhoud');
  const vraag = requireEl('doorslag-vraag');
  const verstuurd = !!dua.brief?.verstuurd;
  if (doorslagGezien === false && verstuurd) fx.scanner();
  doorslagGezien = verstuurd;
  if (!dua.brief?.verstuurd) {
    inhoud.replaceChildren(hintje(T.nogNiets));
    vraag.style.display = 'none';
    return;
  }
  const set = new Set((dua.brief.letters ?? '').split(',').filter(Boolean).map(Number));
  const p = document.createElement('p');
  [...BRIEFTEKST].forEach((ch, i) => {
    if (set.has(i)) {
      const b = document.createElement('span');
      b.className = 'doorgedrukt';
      b.textContent = ch;
      p.appendChild(b);
    } else {
      p.appendChild(document.createTextNode(ch));
    }
  });
  inhoud.innerHTML = '';
  inhoud.appendChild(p);
  vraag.style.display = puzzels['p1'] ? 'none' : 'block';
  document.getElementById('s-doorslag')?.classList.toggle('klaar', !!puzzels['p1']);
}

document.getElementById('btn-woord')?.addEventListener(
  'click',
  metVangnet('speler-2034 btn-woord', async () => {
    if (!dua.brief?.verstuurd) {
      fx.fout();
      melding(T.geenDoorslag);
      return;
    }
    const input = requireEl<HTMLInputElement>('ant-woord');
    const woord = briefWoord().toLowerCase();
    const oordeel = beoordeelDoorslag(input.value, woord);

    if (oordeel !== 'juist') {
      fx.fout();
      poging('p1', oordeel, input.value);
      input.classList.add('fout');
      setTimeout(() => input.classList.remove('fout'), 1500);
      melding(oordeel === 'bijna' ? T.woordBijna : T.woordFout);
      return;
    }
    if (await antwoordKlopt(woord, HASH_WOORD)) {
      fx.kerkklok(1, true);
      if (!(await voltooi(1))) return;
      melding(T.p1Opgelost);
    } else {
      // Geen nieuwe poging tellen: 1934 kreeg deze foute doorslag al te zien bij het versturen.
      fx.fout();
      hulp.poging('p1', 'fout');
      melding(vul(T.doorslagFout, { woord: woord.toUpperCase() }));
    }
  }),
);

// ═══════════════════ P2: DE KLUIS ═══════════════════
let draaiHoek = 0;
let draaiCijfer = 0;
let kluisInvoer = '';

function tekenTicket(): void {
  const inhoud = requireEl('ticket-inhoud');
  const spel = requireEl('kluis-spel');
  if (!dua.kluisNummer) {
    inhoud.replaceChildren(hintje(T.geenTicket));
    spel.style.display = 'none';
    return;
  }
  // Veilig: kluisNummer wordt door escHtml gehaald, de rest is statische opmaak.
  // eslint-disable-next-line no-unsanitized/property
  inhoud.innerHTML =
    `<p class="kluisticket">` +
    `${escHtml(T.ticket)} ${escHtml(dua.kluisNummer[0])}<span class="vervaagd">▓</span> · 1934</p>` +
    `<p class="hintje">${escHtml(T.ticketUitleg)}</p>`;
  spel.style.display = puzzels['p2'] ? 'none' : 'block';
  document.getElementById('s-kluis')?.classList.toggle('klaar', !!puzzels['p2']);
}

function toonDraai(): void {
  requireEl('draaiknop').style.transform = `rotate(${draaiHoek}deg)`;
  requireEl('kluis-display').textContent =
    (kluisInvoer || '') + draaiCijfer + (kluisInvoer ? '' : '_');
}

function draai(stap: 1 | -1): void {
  if (puzzels['p2']) return;
  fx.klik();
  draaiCijfer = (draaiCijfer + stap + 10) % 10;
  draaiHoek += 36 * stap;
  toonDraai();
}

// Klikken op de draaiknop of op + draait verder, − draait terug. Bevestigen
// gebeurt met een aparte knop (vroeger een dubbelklik, die eerst twee keer
// verder draaide en op gsm niet werkte).
document.getElementById('draaiknop')?.addEventListener('click', () => draai(1));
document.getElementById('btn-draai')?.addEventListener('click', () => draai(1));
document.getElementById('btn-draai-terug')?.addEventListener('click', () => draai(-1));

document.getElementById('btn-cijfer-ok')?.addEventListener(
  'click',
  metVangnet('speler-2034 btn-cijfer-ok', async () => {
    if (puzzels['p2'] || !dua.kluisNummer) return;
    kluisInvoer += draaiCijfer;
    fx.lade();
    requireEl('kluis-display').textContent = kluisInvoer.padEnd(2, '_');
    if (kluisInvoer.length >= 2) {
      if (kluisInvoer === dua.kluisNummer) {
        fx.kerkklok(2, true);
        if (!(await voltooi(2))) {
          kluisInvoer = '';
          return;
        }
        melding(T.p2Opgelost);
      } else {
        fx.fout();
        poging('p2', 'fout', kluisInvoer);
        kluisInvoer = '';
        requireEl('kluis-display').textContent = '__';
        melding(T.slotWeigert);
      }
    }
  }),
);

// ═══════════════════ P3: DE GETUIGEN ═══════════════════
document.getElementById('btn-route')?.addEventListener(
  'click',
  metVangnet('speler-2034 btn-route', async () => {
    if (!puzzels['p1']) {
      fx.fout();
      melding(T.eerstP1);
      return;
    }
    const input = requireEl<HTMLInputElement>('ant-route');
    const oordeel = await beoordeelAntwoord(input.value, HASH_ROUTE, DUA_REGELS.route);
    if (oordeel === 'juist') {
      fx.kerkklok(3, true);
      if (!(await voltooi(3))) return;
      melding(T.p3Opgelost);
    } else {
      fx.fout();
      poging('p3', oordeel, input.value);
      input.classList.add('fout');
      setTimeout(() => input.classList.remove('fout'), 1500);
      melding(oordeel === 'bijna' ? tekst().bijna.route : T.routeFout);
    }
  }),
);

// ═══════════════════ P4: HET MUSEUM ═══════════════════
document.querySelectorAll<SVGElement>('#museum-spel [data-plek]').forEach(el => {
  el.addEventListener(
    'click',
    metVangnet('speler-2034 museum', async () => {
      if (puzzels['p4'] || !ontgrendeld(puzzels, 4)) return;
      if (!dua.verstopPlek) {
        fx.fout();
        melding(T.nietsVerstopt);
        return;
      }
      const plek = el.getAttribute('data-plek');
      if (!plek) return;
      if (plek !== dua.verstopPlek) {
        fx.fout();
        poging('p4', 'fout', plek);
        melding(T.nietsOnderStof);
        return;
      }
      if (DOORZOCHT.includes(plek)) {
        fx.fout();
        fx.fluitje();
        poging('p4', 'fout', plek);
        melding(T.inBeslag);
        await verhoogVerdenking(sessie, 15);
        // Alleen wissen als 1934 ondertussen niet al een nieuwe plek koos.
        await wisVerstopPlekAls(sessie, plek);
        return;
      }
      el.classList.add('gevonden');
      fx.kerkklok(4, true);
      if (!(await voltooi(4))) return;
      melding(T.p4Opgelost);
    }),
  );
});

// ═══════════════════ P5: HET STADSPLAN ═══════════════════
document.getElementById('kaart-2034')?.addEventListener(
  'click',
  metVangnet('speler-2034 kaart-2034', async (e: Event) => {
    if (puzzels['p5'] || !ontgrendeld(puzzels, 5)) return;
    const doel = (e.target as Element).closest('[data-plek]')?.getAttribute('data-plek');
    if (!doel) {
      fx.fout();
      return;
    }
    if (!dua.pin1934) {
      fx.fout();
      melding(T.nogNietVerstopt);
      return;
    }
    if (doel !== dua.pin1934) {
      fx.fout();
      poging('p5', 'fout', doel);
      melding(T.nietHier);
      return;
    }
    if (!(await antwoordKlopt(doel, HASH_PLEK))) {
      fx.fout();
      fx.fluitje();
      poging('p5', 'fout', doel);
      melding(T.verloren);
      await verhoogVerdenking(sessie, 15);
      // Alleen wissen als 1934 ondertussen niet al een nieuwe plek koos.
      await wisPin1934Als(sessie, doel);
      return;
    }
    fx.kerkklok(5, true);
    if (!(await voltooi(5))) return;
    melding(T.gevonden);
  }),
);

// ═══════════════════ FINALE: DE BRIEF VAN 1934 ═══════════════════
/** Schrijft 1934 langer dan dit, dan kan 2034 alvast aan het rapport beginnen. */
const MAX_WACHT_BRIEF_MS = 3 * 60 * 1000;
let briefWacht: ReturnType<typeof setTimeout> | null = null;
let briefWachtVoorbij = false;

function bewaakBriefWacht(): void {
  if (!puzzels['p5']) {
    // Nog bezig, of een gereset spel (demo).
    if (briefWacht) clearTimeout(briefWacht);
    briefWacht = null;
    briefWachtVoorbij = false;
    return;
  }
  briefWacht ??= setTimeout(() => {
    briefWachtVoorbij = true;
    tekenBrief14();
    tekenScherm();
  }, MAX_WACHT_BRIEF_MS);
}

/** De inkt komt terug: de brief van 1934, of na lang wachten alvast één zin. */
function tekenBrief14(): void {
  const klaar = !!dua.brief14?.klaar;
  const zin = klaar ? (dua.brief14?.tekst ?? '') : briefWachtVoorbij ? T.briefZin : '';
  requireEl('brief14-status').textContent = klaar
    ? T.briefTerug
    : briefWachtVoorbij
      ? T.briefTraag
      : T.briefVervaagd;
  const brief = requireEl('brief14-tekst');
  brief.textContent = zin; // spelerstekst: nooit als HTML
  brief.classList.toggle('verborgen', !zin);
  // Bureau X legt de brief naast de notities: dit is de onthulling.
  if (klaar && puzzels['p5']) speelStem('finale-2034', { eenmalig: `${sessie}:finale-2034` });
}

// ═══════════════════ FINALE: HET RAPPORT ═══════════════════
document.getElementById('btn-rapport')?.addEventListener(
  'click',
  metVangnet('speler-2034 btn-rapport', async () => {
    const tekst = requireEl<HTMLTextAreaElement>('rapport').value.trim();
    if (tekst.length < 20) {
      fx.fout();
      melding(T.meerZinnen);
      return;
    }
    const knop = requireEl<HTMLButtonElement>('btn-rapport');
    knop.disabled = true;
    try {
      await dienDuaRapportIn(sessie, tekst);
      await sluitSessie(sessie);
      gaNaarEinde();
    } catch (err) {
      console.error('Rapport indienen mislukt:', err);
      knop.disabled = false;
      melding(T.verbinding);
    }
  }),
);

// Heeft een teamgenoot het rapport al ingediend (of gebeurde dat vóór een herlaad),
// dan is het spel af: iedereen gaat mee naar het eindscherm.
let naarEinde = false;
function gaNaarEinde(): void {
  if (naarEinde) return;
  naarEinde = true;
  window.location.href = `einde.html?sessie=${encodeURIComponent(sessie)}&era=2034`;
}
luisterRapportIngediend(sessie, gaNaarEinde);

// ═══════════════════ ARCHIEFZOEKER EN EASTER EGGS (2034) ═══════════════════
document.getElementById('btn-archief')?.addEventListener('click', () => {
  const v = requireEl<HTMLInputElement>('archief-zoek').value.trim().toUpperCase();
  const nummer = archiefNummer(v);
  if (nummer === 12) {
    // P1: de codekaart van D.U.A.
    const kaart = requireEl('codekaart');
    kaart.classList.remove('verborgen');
    fx.lade();
    melding(T.codekaart);
    kaart.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return;
  }
  if (nummer === 13) {
    document.getElementById('brief13')?.classList.remove('verborgen');
    fx.lade();
    void zetBadge(sessie, 'de-dertiende-brief');
    meldInsigne('de-dertiende-brief', puzzels['p1'] ? '' : `. ${T.geenCodekaart}`);
  } else {
    fx.fout();
    melding(T.geenStuk);
  }
});

let lamTeller = 0;
document.getElementById('lam')?.addEventListener('click', () => {
  lamTeller++;
  if (lamTeller >= 3) {
    fx.blaat();
    void zetBadge(sessie, 'het-lam-waakt');
    meldInsigne('het-lam-waakt');
    lamTeller = 0;
  }
});

document.getElementById('briefkaart')?.addEventListener('click', () => {
  fx.fluister();
  void zetBadge(sessie, 'groeten-uit-geel');
  meldInsigne('groeten-uit-geel');
});

// ═══════════════════ WAT LIGT ER OP TAFEL ═══════════════════
const schermBijwerken = maakScherm(STUKKEN_2034);
let duaGeladen = false;
let statusGeladen = false;

/** Pas tekenen als beide bronnen binnen zijn: anders lijkt bij een herlaad alles nieuw. */
function tekenScherm(): void {
  if (!duaGeladen || !statusGeladen) return;
  tekenBrief14();
  const nieuw = schermBijwerken({ puzzels, dua, briefWachtVoorbij });
  // Het rapport opent samen met de brief: breng de brief in beeld, die komt eerst.
  toonNieuw(nieuw.includes('s-rapport') ? ['s-brief14', ...nieuw] : nieuw);
  // 1934 staat in de werkkamer: de klok loopt, dus dit moet opvallen.
  if (nieuw.includes('s-huiszoeking')) {
    fx.scanner();
    melding(T.verslagOpgedoken);
  }
}

// ═══════════════════ LIVE SYNC ═══════════════════
luisterDua(sessie, nieuw => {
  dua = nieuw;
  tekenZegel();
  tekenDoorslag();
  tekenTicket();
  duaGeladen = true;
  tekenScherm();
});

luisterNaarStatus(sessie, p => {
  puzzels = p;
  tekenVoortgang(p);
  registreerVrijgaves(sessie, p, DUA_VRIJGAVE);
  hulp.status(p);
  tekenZegel(); // de bevestigknop weg zodra P0 klaar is, ook voor een teamgenoot
  tekenDoorslag();
  tekenTicket();

  void volgDuaKlok(sessie, !!p['p0'], !!p['p5']);
  bewaakBriefWacht();
  statusGeladen = true;
  tekenScherm();
});

// ═══════════════════ OPSTART ═══════════════════
maakSvgToegankelijk('#museum-spel [data-plek], #kaart-2034 [data-plek]');
herstelHints(sessie);
controleerSessie(sessie);
koppelAanwezigheid(sessie, '1934');
koppelMuteKnop();
koppelTypgeluid();
startSfeer('2034');
speelStem('intro-2034', { eenmalig: `${sessie}:intro-2034` });
koppelEasterEggs(sessie);
koppelMeta(sessie);

// Host kan de sessie deactiveren → naar het tijd-voorbij-scherm
bewaakSessieGesloten(sessie, () => {
  window.location.href = `tijd-voorbij.html?sessie=${encodeURIComponent(sessie)}`;
});
