/**
 * luisterpost-regels.ts: de spelregels van het prototype van De Luisterpost,
 * zonder Firebase en zonder DOM, zodat ze los te testen zijn.
 *
 * Het prototype beantwoordt twee vragen: is stil zijn spannend, en komt een
 * lichtsein op elk toestel op tijd aan? Meer zit er bewust niet in.
 */

/** Alle posten, in de volgorde van de lichtketen. */
export const POST_NAMEN = {
  molen: 'De molen',
  zolder: 'De zolder',
  wolwinkel: 'De wolwinkel',
  seinhuis: 'Het seinhuis',
  pastorie: 'De pastorie',
} as const;

export type Post = keyof typeof POST_NAMEN;

const KETENS: Record<number, Post[]> = {
  // Met drie neemt de laatste speler het seinhuis en de pastorie samen.
  3: ['zolder', 'wolwinkel', 'pastorie'],
  4: ['zolder', 'wolwinkel', 'seinhuis', 'pastorie'],
  5: ['molen', 'zolder', 'wolwinkel', 'seinhuis', 'pastorie'],
};

export function ketenVoor(aantal: number | null): Post[] {
  return KETENS[aantal ?? 4] ?? (KETENS[4] as Post[]);
}

export function isPost(waarde: string | null): waarde is Post {
  return waarde !== null && Object.hasOwn(POST_NAMEN, waarde);
}

export function burenVan(keten: Post[], post: Post): { links: Post | null; rechts: Post | null } {
  const i = keten.indexOf(post);
  return { links: keten[i - 1] ?? null, rechts: keten[i + 1] ?? null };
}

// ── Fases ─────────────────────────────────────────────────
export const FASE = {
  LOBBY: 0,
  LAMP: 1,
  PRATEN: 2,
  KLIK: 3,
  AFSPREKEN: 4,
  DEUR: 5,
  KLAAR: 6,
} as const;

export interface Fase {
  nr: number;
  /** Servertijd waarop deze fase begon. */
  start: number;
  /** Hoeveel posten het teken al doorgaven (P0 en de eerste klik). */
  keten: number;
}

export const KLIK_MS = 30_000;
export const AFSPREKEN_MS = 60_000;
/** Tijdens de stilte: 60 seconden zwijgen, dan 15 seconden praten, en opnieuw. */
export const ZWIJG_MS = 60_000;
export const PRAAT_MS = 15_000;
/** Na een foute deur blijft de keuze even dicht, zodat gokken iets kost. */
export const FOUT_WACHT_MS = 10_000;

/**
 * Hoe lang het gesprek duurt voor de lijn klikt. Niet altijd even lang, anders
 * tellen spelers af. Volgt uit de starttijd, dus elk toestel berekent hetzelfde.
 */
export function praatDuur(start: number): number {
  return 25_000 + (Math.floor(start / 1000) % 16) * 1000;
}

/** Mag de groep nu even praten, en hoelang nog tot dat verandert? */
export function stilteStand(verstreken: number): { praten: boolean; nogMs: number } {
  const inRonde = Math.max(0, verstreken) % (ZWIJG_MS + PRAAT_MS);
  return inRonde < ZWIJG_MS
    ? { praten: false, nogMs: ZWIJG_MS - inRonde }
    : { praten: true, nogMs: ZWIJG_MS + PRAAT_MS - inRonde };
}

// ── De keten ──────────────────────────────────────────────
/**
 * Wie achtereenvolgens "lang kort lang" zendt. In P0 gaat het teken heen en
 * terug (de eerste post ziet het aan het einde terugkomen), bij de eerste klik
 * alleen heen.
 */
export function zendVolgorde(keten: Post[], fase: number): Post[] {
  if (fase === FASE.LAMP) return [...keten, ...keten.slice(1, -1).reverse()];
  if (fase === FASE.KLIK) return [...keten];
  return [];
}

// ── De seinkaart ──────────────────────────────────────────
export type Sein = 'roep' | 'begrepen' | 'opnieuw' | 'onleesbaar' | number;

/** Een flits korter dan dit is kort, anders lang. */
export const LANG_VANAF_MS = 350;
/** Zolang na de laatste flits sluit een reeks vanzelf. */
export const SLUIT_NA_MS = 1300;
export const MAX_FLITSEN = 6;

/** Vertaalt een gesloten reeks volgens de seinkaart. */
export function leesReeks(reeks: string): Sein {
  if (reeks === 'LKL') return 'roep';
  if (reeks === 'L') return 'begrepen';
  if (reeks === 'LL') return 'opnieuw';
  if (/^K{1,6}$/.test(reeks)) return reeks.length;
  return 'onleesbaar';
}

/** "LKL" wordt "lang kort lang", voor schermlezers en onder het raam. */
export function reeksInWoorden(reeks: string): string {
  return [...reeks].map(c => (c === 'L' ? 'lang' : 'kort')).join(' ');
}

/** Wat er bij kwam sinds de vorige update. Een nieuwe reeks begint opnieuw. */
export function nieuweFlitsen(
  gezien: { n: number; aantal: number },
  lamp: { n: number; r: string },
): string {
  return lamp.r.slice(lamp.n === gezien.n ? gezien.aantal : 0);
}

// ── P3: de vrije deur ─────────────────────────────────────
export const DEUREN = ['voordeur', 'keuken', 'tuinpoort', 'kelderluik'] as const;

/** Waar soldaten staan: overal, behalve bij de vrije deur van deze sessie. */
export function soldatenBij(vrij: number): number[] {
  return [1, 2, 3, 4].filter(nr => nr !== vrij);
}

// ── Meten ─────────────────────────────────────────────────
export interface Meting {
  n: number;
  mediaan: number;
  max: number;
}

export function vatSamen(vertragingen: number[]): Meting | null {
  if (vertragingen.length === 0) return null;
  const op = vertragingen.map(v => Math.max(0, Math.round(v))).sort((a, b) => a - b);
  const midden = Math.floor(op.length / 2);
  const hoog = op[midden] ?? 0;
  const mediaan = op.length % 2 ? hoog : Math.round(((op[midden - 1] ?? hoog) + hoog) / 2);
  return { n: op.length, mediaan, max: op.at(-1) ?? 0 };
}
