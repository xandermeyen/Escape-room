/**
 * luisterpost-regels.ts: de spelregels van De Luisterpost, zonder Firebase en
 * zonder DOM, zodat ze los te testen zijn.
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

export type Aantal = 3 | 4 | 5;

const KETENS: Record<number, Post[]> = {
  // Met drie neemt de laatste speler het seinhuis en de pastorie samen.
  3: ['zolder', 'wolwinkel', 'pastorie'],
  4: ['zolder', 'wolwinkel', 'seinhuis', 'pastorie'],
  5: ['molen', 'zolder', 'wolwinkel', 'seinhuis', 'pastorie'],
};

export function ketenVoor(aantal: number | null): Post[] {
  return KETENS[aantal ?? 4] ?? (KETENS[4] as Post[]);
}

export function isAantal(n: unknown): n is Aantal {
  return n === 3 || n === 4 || n === 5;
}

/** Welke posten één speler bemant. Met drie doet de pastorie ook het seinhuis. */
export function postenVan(keten: Post[], gekozen: Post): Post[] {
  return keten.length === 3 && gekozen === 'pastorie' ? ['seinhuis', 'pastorie'] : [gekozen];
}

/** Wie in de keten staat voor een post: met drie zendt het seinhuis via de pastorie. */
export function schakelVan(keten: Post[], post: Post): Post {
  return keten.includes(post) ? post : 'pastorie';
}

/** Speelt deze post mee? De molen enkel met vijf, het seinhuis altijd (met drie via de pastorie). */
export function speeltMee(keten: Post[], post: Post): boolean {
  return keten.includes(post) || post === 'seinhuis';
}

/** Alle posten die meespelen, ook het seinhuis als dat bij de pastorie zit. */
export function allePosten(keten: Post[]): Post[] {
  return keten.flatMap(p => postenVan(keten, p));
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
  LAMP: 1, // P0
  KLOPPEN: 2, // P1
  BEZOEK: 3, // praten tot de lijn klikt
  KLIK: 4, // de eerste stilte
  TREINEN: 5, // P2
  AFSPREKEN: 6,
  DEUR: 7, // P3, stilte
  CONTROLE: 8, // P4
  RAPPORTEN: 9, // P5 en P6 tegelijk
  TEKENS: 10, // afspreken voor P7
  STEMPELS: 11, // P7, stilte
  LOKAAS: 12, // P8
  KLOKKEN: 13, // P9, en de val van P8
  VERTREK: 14, // wie is het lek, en wie kruipt
  DRAAD: 15, // P10, stilte
  WAAROM: 16,
  STEMMING: 17,
  EINDE: 18,
} as const;

export type FaseNr = (typeof FASE)[keyof typeof FASE];

export interface Fase {
  nr: number;
  /** Servertijd waarop deze fase begon. */
  start: number;
  /** Hoeveel posten het teken al doorgaven (P0 en de eerste klik). */
  keten: number;
}

/** Fases waarin niemand mag praten. */
export function isStil(nr: number): boolean {
  return nr === FASE.KLIK || nr === FASE.DEUR || nr === FASE.STEMPELS || nr === FASE.DRAAD;
}

/** De klok: 75 minuten vanaf het einde van de oefenronde. */
export const SPEELTIJD_MS = 75 * 60_000;

export const KLIK_MS = 30_000;
/** Na een fout antwoord even wachten, zodat gokken iets kost. */
export const WACHT_MS = 15_000;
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

/**
 * De vrije deur volgt uit de sessiecode. Zo is ze elke keer anders, hoeft
 * niemand ze klaar te zetten, en staat er geen antwoord in de code.
 */
export function vrijeDeur(code: string): number {
  let som = 7;
  for (const teken of code) som = (som * 31 + teken.charCodeAt(0)) % 9973;
  return 1 + (som % 4);
}

// ── P3: de vrije deur ─────────────────────────────────────
export const DEUREN = ['voordeur', 'keuken', 'tuinpoort', 'kelderluik'] as const;

/** Waar soldaten staan: overal, behalve bij de vrije deur van deze sessie. */
export function soldatenBij(vrij: number): number[] {
  return [1, 2, 3, 4].filter(nr => nr !== vrij);
}

// ── P7: de vijfde trein ──
/** Na zoveel foute pogingen valt de afluisteraar een volle minuut weg. */
export const STEMPEL_POGINGEN = 2;
export const EXTRA_PRAAT_MS = 60_000;

// ── P8: het lokaas ──
export const PLAATSEN = {
  watertoren: 'de watertoren',
  brug: 'de brug',
  steenbakkerij: 'de steenbakkerij',
  hoeve: 'de hoeve',
} as const;
export type Plaats = keyof typeof PLAATSEN;

/** Zo lang duurt het voor de soldaten ergens opduiken. */
export const VAL_MS = 45_000;

/** Bewijst de val iets? Enkel als niemand anders dezelfde plaats kreeg. */
export function valBewijst(lokaas: Record<string, string | undefined>, wie: string): boolean {
  const plaats = lokaas[wie];
  return !!plaats && Object.values(lokaas).filter(p => p === plaats).length === 1;
}

// ── P10: de draad ──
export const STAPPEN = 6;
/** Eén ronde van de patrouilles en het zoeklicht. */
export const RONDE_MS = 12_000;
export const STAP_WACHT_MS = 1500;
export const PLAT_MS = 6000;

/** Per aantal wachters: in welke seconden van de ronde het bij wie gevaarlijk is. */
const GEVAAR: Record<number, [van: number, tot: number][]> = {
  2: [
    [5, 8],
    [8, 12],
  ],
  3: [
    [5, 7],
    [7, 10],
    [9, 12],
  ],
  4: [
    [4, 7],
    [6, 8],
    [8, 11],
    [10, 12],
  ],
};

export const GEVAREN = [
  'de patrouille links',
  'de patrouille rechts',
  'het zoeklicht',
  'de honden',
] as const;

/** Waar de ronde nu staat, van 0 tot 12. In de rustige stand loopt ze half zo snel. */
export function rondeStand(verstreken: number, rustig: boolean): number {
  const duur = RONDE_MS * (rustig ? 2 : 1);
  return ((Math.max(0, verstreken) % duur) / duur) * 12;
}

export function isGevaar(wachters: number, i: number, stand: number): boolean {
  const zone = GEVAAR[wachters]?.[i];
  return !!zone && stand >= zone[0] && stand < zone[1];
}

/** Hoe dicht het gevaar is: 0 is ver weg, 1 is bij de draad. */
export function nabijheid(wachters: number, i: number, stand: number): number {
  const zone = GEVAAR[wachters]?.[i];
  if (!zone) return 0;
  if (isGevaar(wachters, i, stand)) return 1;
  const tot = (zone[0] - stand + 12) % 12;
  const sinds = (stand - zone[1] + 12) % 12;
  return Math.max(0, 1 - Math.min(tot, sinds) / 4);
}

// ── De stemming ──
export const KEUZES = ['aangeven', 'zwijgen', 'dubbelspel'] as const;
export type Stemkeuze = (typeof KEUZES)[number];

/** De meerderheid beslist. Bij gelijke stand telt de stem van wie onder de draad kroop. */
export function telStemmen(
  stemmen: Partial<Record<Post, string>>,
  kruiper: Post | null,
): Stemkeuze {
  const aantal = (k: Stemkeuze) => Object.values(stemmen).filter(s => s === k).length;
  const hoogste = Math.max(...KEUZES.map(aantal));
  const kop = KEUZES.filter(k => aantal(k) === hoogste);
  const van = kruiper ? stemmen[kruiper] : undefined;
  return kop.find(k => k === van) ?? kop[0] ?? 'zwijgen';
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
