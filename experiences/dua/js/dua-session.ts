/**
 * dua-session.ts — Firebase-laag voor experience "D.U.A."
 * ──────────────────────────────────────────────────────────
 * Kernidee: team 1934 schrijft state, team 2034 leest die live.
 * Alles leeft onder sessions/${code}/dua naast de bestaande
 * puzzels/rapport/spelers-structuur van session.ts.
 *
 * sessions/${code}/dua:
 *   p0zegel:      boolean                 — handdruk gezet (1934)
 *   brief:        { letters: string, verstuurd: boolean }   — csv van indexen
 *   kluisNummer:  string | null           — door 1934 gekozen (2 cijfers)
 *   verstopPlek:  string | null           — werkkamer Wetteren
 *   pin1934:      string | null           — bergplaats op het stadsplan
 *   brief14:      { tekst: string, klaar: boolean }
 *   hamers:       string                  — volgorde van de 6 letterhamers (gedeeld per tijdperk)
 *   letterKeuze:  string                  — csv van de gekozen brief-indexen, nog niet verstuurd
 *   kamerEinde:   number | null           — servertijd (ms) waarop de politie in de werkkamer staat
 *   meta:         { verdenking: number, strafMs: number, hints: number }
 *   badges:       { [naam]: true }
 */
import { db } from '../../../shared/js/firebase-config.ts';
import { ref, get, set, update, onValue, runTransaction, serverTimestamp } from 'firebase/database';
import { authReady } from '../../../shared/js/auth.ts';
import { schrijf } from '../../../shared/js/verbinding.ts';
import { TIJDSLIMIET_MS } from '../../../shared/js/timer.ts';
import { spelAfOp } from '../../../shared/js/verdeling.ts';
import { DUA_P1 } from './dua-config.ts';
import { leesSessieData, type SessieData } from '../../../shared/js/sessiedata.ts';
import { leesVorm, type Vorm } from '../../../shared/js/vorm.ts';

// De Nederlandse brief die de Schrijver typt. Per taal: DUA_P1 in dua-config.ts.
export const BRIEFTEKST = DUA_P1.nl.brief;

// Plekken die de politie in december 1934 doorzocht (huiszoekingsverslag).
export const DOORZOCHT = ['bureau', 'kast', 'boekenrek'];

export interface DuaMeta {
  verdenking: number;
  strafMs: number;
  hints: number;
}

// Letterhamers: begin- en eindvolgorde. 1934 ziet alleen vaknummers; de juiste
// volgorde staat in het restauratieverslag van 2034 (speler-2034.html). Bewust in platte
// tekst: het team leest ze daar gewoon af (uitzondering in AGENTS.md, harde regel 1).
export const HAMERS_START = 'RUKTSN';
export const HAMERS_GOED = 'TKSUNR';

export interface DuaState {
  p0zegel?: boolean;
  brief?: { letters?: string; verstuurd?: boolean };
  hamers?: string;
  letterKeuze?: string;
  kamerEinde?: number | null;
  kluisNummer?: string | null;
  verstopPlek?: string | null;
  pin1934?: string | null;
  brief14?: { tekst?: string; klaar?: boolean };
  meta?: DuaMeta;
  badges?: Record<string, boolean>;
}

export interface DuaSessie extends SessieData {
  dua?: DuaState;
}

/** De meters als er nog niets gebeurde. */
export const LEGE_META: Readonly<DuaMeta> = { verdenking: 0, strafMs: 0, hints: 0 };

const META: Vorm = {
  alles: true,
  velden: { verdenking: 'number', strafMs: 'number', hints: 'number' },
};
const STATE: Vorm = {
  velden: {
    p0zegel: 'boolean',
    brief: { velden: { letters: 'string', verstuurd: 'boolean' } },
    hamers: 'string',
    letterKeuze: 'string',
    kamerEinde: 'number',
    kluisNummer: 'string',
    verstopPlek: 'string',
    pin1934: 'string',
    brief14: { velden: { tekst: 'string', klaar: 'boolean' } },
    meta: META,
    badges: { elk: 'boolean' },
  },
};

export const leesDuaState = (waarde: unknown): DuaState => leesVorm<DuaState>(waarde, STATE) ?? {};
export const leesDuaMeta = (waarde: unknown): DuaMeta =>
  leesVorm<DuaMeta>(waarde, META) ?? { ...LEGE_META };

const duaRef = (code: string) => ref(db, `sessions/${code}/dua`);
const metaRef = (code: string) => ref(db, `sessions/${code}/dua/meta`);

// ── Init: zorgt dat de dua-node en p0 bestaan (idempotent) ──
export async function initDua(code: string): Promise<void> {
  await authReady;
  const snap = await get(duaRef(code));
  if (!snap.exists()) {
    await schrijf(
      'initDua',
      set(duaRef(code), {
        p0zegel: false,
        brief: { letters: '', verstuurd: false },
        kluisNummer: null,
        verstopPlek: null,
        pin1934: null,
        brief14: { tekst: '', klaar: false },
        hamers: HAMERS_START,
        letterKeuze: '',
        meta: LEGE_META,
      }),
    );
  }
  const p0 = await get(ref(db, `sessions/${code}/puzzels/p0`));
  if (!p0.exists()) {
    await schrijf('initDua p0', set(ref(db, `sessions/${code}/puzzels/p0`), false));
  }
}

// ── Live luisteren naar de volledige dua-state ──
export function luisterDua(code: string, callback: (dua: DuaState) => void): () => void {
  return onValue(duaRef(code), snapshot => {
    callback(leesDuaState(snapshot.val()));
  });
}

// ── Acties 1934 ──
export async function zetZegel(code: string): Promise<void> {
  await authReady;
  await schrijf('zetZegel', update(duaRef(code), { p0zegel: true }));
}

export async function zetBrief(code: string, letters: number[]): Promise<void> {
  await authReady;
  await schrijf(
    'zetBrief',
    update(duaRef(code), {
      brief: { letters: letters.join(','), verstuurd: true },
    }),
  );
}

// Nieuw vel: alleen zolang P1 nog niet opgelost is. Een opgeloste puzzel
// gaat nooit terug naar false (database.rules.json dwingt dat ook af).
export async function gomBrief(code: string): Promise<void> {
  await authReady;
  await schrijf(
    'gomBrief',
    update(duaRef(code), { brief: { letters: '', verstuurd: false }, letterKeuze: '' }),
  );
}

// Hamers en gekozen letters zijn gedeeld, zodat een tweede speler in hetzelfde
// tijdperk meekijkt en een herlaad niets kwijtraakt.
export async function zetHamers(code: string, volgorde: string): Promise<void> {
  await authReady;
  await schrijf('zetHamers', update(duaRef(code), { hamers: volgorde }));
}

export async function zetLetterKeuze(code: string, letters: number[]): Promise<void> {
  await authReady;
  await schrijf('zetLetterKeuze', update(duaRef(code), { letterKeuze: letters.join(',') }));
}

export async function zetKluisNummer(code: string, nummer: string): Promise<void> {
  await authReady;
  await schrijf('zetKluisNummer', update(duaRef(code), { kluisNummer: nummer }));
}

export async function zetPin1934(code: string, plek: string | null): Promise<void> {
  await authReady;
  await schrijf('zetPin1934', update(duaRef(code), { pin1934: plek }));
}

// Wist een keuze alleen als ze nog dezelfde is. Zo overschrijft de reset na een
// foute klik van 2034 geen nieuwe keuze die 1934 ondertussen maakte.
export async function wisVerstopPlekAls(code: string, plek: string): Promise<void> {
  await authReady;
  await schrijf(
    'wisVerstopPlekAls',
    runTransaction(ref(db, `sessions/${code}/dua/verstopPlek`), (huidig: string | null) =>
      huidig === plek ? null : undefined,
    ),
  );
}

export async function wisPin1934Als(code: string, plek: string): Promise<void> {
  await authReady;
  await schrijf(
    'wisPin1934Als',
    runTransaction(ref(db, `sessions/${code}/dua/pin1934`), (huidig: string | null) =>
      huidig === plek ? null : undefined,
    ),
  );
}

// ── Werkkamer: één gedeelde klok voor alle 1934-spelers ──
export async function startKamer(code: string, einde: number): Promise<void> {
  await authReady;
  await schrijf('startKamer', update(duaRef(code), { kamerEinde: einde }));
}

/** Het mapje is verstopt: de kamerklok stopt in dezelfde schrijfactie. */
export async function verstopMapje(code: string, plek: string): Promise<void> {
  await authReady;
  await schrijf('verstopMapje', update(duaRef(code), { verstopPlek: plek, kamerEinde: null }));
}

/**
 * De politie staat voor de deur. Meerdere 1934-tabs kunnen dit tegelijk
 * merken, maar de transactie slaagt maar één keer: alleen dan geldt de straf.
 */
export async function kamerVerlopen(code: string, einde: number): Promise<boolean> {
  await authReady;
  const resultaat = await schrijf(
    'kamerVerlopen',
    runTransaction(ref(db, `sessions/${code}/dua/kamerEinde`), (huidig: number | null) =>
      huidig === einde ? null : undefined,
    ),
  );
  return resultaat.committed;
}

export async function zetBrief14(code: string, tekst: string): Promise<void> {
  await authReady;
  await schrijf('zetBrief14', update(duaRef(code), { brief14: { tekst, klaar: true } }));
}

// ── Verdenking (transactie: 100% → 5 min tijdstraf, terug naar 60%) ──
export const STRAF_BIJ_HONDERD_MS = 5 * 60 * 1000;

export async function verhoogVerdenking(code: string, plus: number): Promise<void> {
  await authReady;
  await schrijf(
    'verhoogVerdenking',
    runTransaction(metaRef(code), (meta: DuaMeta | null) => {
      const m: DuaMeta = meta ?? { ...LEGE_META };
      m.verdenking = Math.min(100, (m.verdenking || 0) + plus);
      if (m.verdenking >= 100) {
        m.verdenking = 60;
        m.strafMs = (m.strafMs || 0) + STRAF_BIJ_HONDERD_MS;
      }
      return m;
    }),
  );
}

// ── Hints tellen (voor de eindstatistieken) ──
export async function telHint(code: string): Promise<void> {
  await authReady;
  await schrijf(
    'telHint',
    runTransaction(metaRef(code), (meta: DuaMeta | null) => {
      const m: DuaMeta = meta ?? { ...LEGE_META };
      m.hints = (m.hints || 0) + 1;
      return m;
    }),
  );
}

// ── Insignes (easter eggs, teambreed) ──
/** Gooit nooit: een insigne is een extraatje. Mislukt het, dan toont schrijf() de balk. */
export async function zetBadge(code: string, naam: string): Promise<void> {
  await authReady;
  await schrijf('zetBadge', set(ref(db, `sessions/${code}/dua/badges/${naam}`), true)).catch(
    () => undefined,
  );
}

// ── Rapport 2034 (vrije conclusie, los van het kamer-14 formaat) ──
export async function dienDuaRapportIn(code: string, conclusie: string): Promise<void> {
  await authReady;
  await schrijf(
    'dienDuaRapportIn',
    update(ref(db, `sessions/${code}/rapport`), {
      ingediend: true,
      inhoud: { conclusie },
      tijdstip: serverTimestamp(),
    }),
  );
}

// ── Is het rapport al ingediend? (stuurt de tweede 2034-speler door) ──
export function luisterRapportIngediend(code: string, callback: () => void): () => void {
  return onValue(ref(db, `sessions/${code}/rapport/ingediend`), snapshot => {
    if (snapshot.val() === true) callback();
  });
}

/** Resttijd op het moment dat het spel af was, na aftrek van de tijdstraf. */
export function resttijd(start: number, einde: number, straf = 0): number {
  return Math.max(0, TIJDSLIMIET_MS - straf - Math.max(0, einde - start));
}

// ── Alles voor het eindscherm in één keer ──
export interface DuaEinde {
  timerGestart: number | null;
  meta: DuaMeta;
  badges: number;
  /** Wanneer P5 opgelost werd (oudere sessies en de demo: het rapport). */
  spelAfOp: number | null;
  brief14Tekst: string;
  brief14Klaar: boolean;
  rapportTekst: string;
  rapportIngediend: boolean;
}

export async function haalEinde(code: string): Promise<DuaEinde> {
  const snap = await get(ref(db, `sessions/${code}`));
  const data = leesSessieData<DuaSessie>(snap.val()) ?? {};
  const dua = leesDuaState(data.dua);
  return {
    timerGestart: data.timerGestart ?? null,
    spelAfOp: spelAfOp(data),
    meta: dua.meta ?? { ...LEGE_META },
    badges: Object.keys(dua.badges ?? {}).length,
    brief14Tekst: dua.brief14?.tekst ?? '',
    brief14Klaar: !!dua.brief14?.klaar,
    rapportTekst: data.rapport?.inhoud?.conclusie ?? '',
    rapportIngediend: !!data.rapport?.ingediend,
  };
}
