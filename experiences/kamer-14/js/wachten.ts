/**
 * wachten.ts (Kamer 14): het wachtscherm tussen rolkeuze en spel.
 *
 * Elke speler heeft sloten die alleen de ander kan openen. Wie alleen in een sessie
 * zit, bijvoorbeeld omdat jullie elk apart boekten, komt dus nooit verder dan twee
 * puzzels. Daarom start het spel (en de klok) pas als beide rollen gekozen zijn.
 *
 * "Gekozen" is niet hetzelfde als "aanwezig": dat laatste weten we niet zeker (een gsm
 * die naar WhatsApp wisselt, verbreekt de verbinding). Vandaar de bewuste klik op start.
 */
import type { WachtContext } from '../../../shared/js/lobby-ui.ts';
import {
  haalLobbyStand,
  laatRolLos,
  luisterNaarRollen,
  luisterNaarStart,
  zoekSessieCode,
} from '../../../shared/js/session.ts';
import { zorgStartTijd } from '../../../shared/js/timer.ts';
import { teksten } from '../../../shared/js/i18n.ts';

const NAAM: Record<string, string> = { a: 'Speler A', b: 'Speler B' };
const ANDER: Record<string, string> = { a: 'b', b: 'a' };

/** Haalt de code uit wat de speler plakt: de code zelf, of de hele link uit de mail. */
export function codeUitInvoer(invoer: string): string {
  return /[?&]sessie=([^&#\s]+)/i.exec(invoer)?.[1] ?? invoer;
}

/**
 * Mag deze speler overstappen naar `doel`? Geeft een foutmelding, of null als het mag.
 * Een lege sessie weigeren we: vullen beide spelers tegelijk elkaars code in, dan
 * zouden ze anders van plaats wisselen en opnieuw apart zitten.
 */
export function overstapFout(
  eigen: string,
  doel: string | null,
  stand: { ervaringsId: string | null; rollen: Record<string, string> } | null,
): string | null {
  if (!doel || !stand)
    return 'Die code werkt niet. Vraag je medespeler om ze nog eens voor te lezen.';
  if (doel === eigen) return 'Dat is je eigen code. Vul de code in die je medespeler ziet.';
  if (stand.ervaringsId !== 'kamer-14') return 'Die code hoort bij een ander spel.';
  if (!Object.values(stand.rollen).includes('bezet')) {
    return 'In die sessie zit niemand. Misschien stapt je medespeler net over naar die van jou. Blijf dan hier.';
  }
  return null;
}

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

function zetFout(tekst: string): void {
  const fout = el('wacht-fout');
  fout.textContent = tekst;
  fout.classList.toggle('verborgen', !tekst);
}

export function wachtOpMedespeler({ code, rol, naarSpel, naarRolkeuze }: WachtContext): void {
  const ander = ANDER[rol] ?? 'b';
  const link = new URL(`./?sessie=${encodeURIComponent(code)}`, location.href).href;
  let klaar = false;
  let startBezig = false;
  let stopRollen = (): void => {};
  let stopStart = (): void => {};

  /** Verlaat het wachtscherm, precies één keer. */
  const verlaat = (dan: () => void): void => {
    if (klaar) return;
    klaar = true;
    stopRollen();
    stopStart();
    dan();
  };

  // ── Vaste teksten ──
  el('wacht-ander').textContent = NAAM[ander] ?? '';
  el('wacht-link').textContent = link;
  el('wacht-code').textContent = code;
  el<HTMLInputElement>('wacht-andere-code').value = '';
  zetFout('');
  const bericht = `${teksten().whatsappUitnodiging} ${link}`;
  el<HTMLAnchorElement>('wacht-whatsapp').href =
    `https://wa.me/?text=${encodeURIComponent(bericht)}`;

  // ── Knoppen (onclick: het scherm kan meermaals openen, met een andere code) ──
  const kopieer = el('wacht-kopieer');
  kopieer.textContent = 'Kopieer de link';
  kopieer.onclick = () => {
    void navigator.clipboard
      ?.writeText(link)
      .then(() => {
        kopieer.textContent = teksten().linkGekopieerd;
      })
      .catch(() => {
        getSelection()?.selectAllChildren(el('wacht-link'));
      });
  };

  const start = el<HTMLButtonElement>('btn-start');
  start.disabled = false;
  start.onclick = async () => {
    start.disabled = true;
    startBezig = true;
    const tijd = await zorgStartTijd(code).catch(() => null);
    if (tijd !== null) return verlaat(naarSpel);
    startBezig = false;
    start.disabled = false;
    zetFout('Starten lukte niet. Controleer je internetverbinding en probeer opnieuw.');
  };

  const los = el<HTMLButtonElement>('wacht-los');
  los.disabled = false;
  los.onclick = async () => {
    los.disabled = true;
    zetFout('');
    const gelukt = await laatRolLos(code, rol);
    if (gelukt) return verlaat(() => naarRolkeuze());
    los.disabled = false;
    zetFout('Je rol vrijgeven lukte niet. Probeer het opnieuw.');
  };

  const overstappen = el<HTMLFormElement>('wacht-overstap');
  const stapOver = el<HTMLButtonElement>('wacht-stap-over');
  stapOver.disabled = false;
  overstappen.onsubmit = async e => {
    e.preventDefault();
    stapOver.disabled = true;
    zetFout('');
    try {
      const doel = await zoekSessieCode(
        codeUitInvoer(el<HTMLInputElement>('wacht-andere-code').value),
      );
      const fout = overstapFout(code, doel, doel ? await haalLobbyStand(doel) : null);
      if (fout || !doel) return zetFout(fout ?? '');
      // Kwam de ander intussen hierheen, dan is dit scherm al verlaten of klaar om te starten.
      if (klaar || !el('wacht-klaar').hidden) return;
      await laatRolLos(code, rol);
      verlaat(() => naarRolkeuze({ code: doel, rol }));
    } catch (err) {
      console.error('Overstappen mislukt:', err);
      zetFout('Verbindingsfout. Controleer je internetverbinding.');
    } finally {
      stapOver.disabled = false;
    }
  };

  // ── Live: is de ander er, en is het spel gestart? ──
  stopRollen = luisterNaarRollen(code, spelers => {
    if (klaar) return;
    // De host gaf de rollen vrij (ander toestel): kies opnieuw. Tijdens het zelf
    // vrijgeven staat de knop uit en handelt die het af.
    if (spelers[rol] !== 'bezet') {
      if (!los.disabled && !stapOver.disabled) verlaat(() => naarRolkeuze());
      return;
    }
    const samen = spelers[ander] === 'bezet';
    if (samen === el('wacht-klaar').hidden) zetFout(''); // de situatie veranderde
    el('wacht-alleen').hidden = samen;
    el('wacht-klaar').hidden = !samen;
    el('wacht-status').textContent = samen
      ? 'Jullie zijn allebei binnen.'
      : `Wachten op ${NAAM[ander]}.`;
  });
  if (klaar) stopRollen();
  // Firebase meldt een eigen wijziging al voor de server ze bevestigt. Klikte dit toestel
  // zelf op start, dan wacht het op die bevestiging: een paginawissel zou ze afbreken.
  stopStart = luisterNaarStart(code, () => {
    if (!startBezig) verlaat(naarSpel);
  });
  if (klaar) stopStart();
}
