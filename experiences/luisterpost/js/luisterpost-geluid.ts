/**
 * luisterpost-geluid.ts: alles wat je hoort.
 *
 * Korte effecten (de klik, het kloppen, een stempel) maakt de browser zelf.
 * Sfeer en stemmen zijn opnames (ElevenLabs) in public/audio/luisterpost.
 * Regels: wat ertoe doet is altijd ook te zien, elke stem is ondertiteld en kan
 * je overslaan, en ontbreekt een bestand, dan speelt het spel gewoon verder.
 */
import { maak } from './luisterpost-dom.ts';

const PAD = '/audio/luisterpost';
const SLEUTEL = 'luisterpost-mute';

let context: AudioContext | null = null;
let gedempt = false;
try {
  gedempt = localStorage.getItem(SLEUTEL) === '1';
} catch {
  /* privémodus */
}

function haalContext(): AudioContext | null {
  try {
    context ??= new AudioContext();
    return context;
  } catch {
    return null;
  }
}

// ── Korte effecten ────────────────────────────────────────
function toon(freq: number, wacht: number, duur: number, volume: number, soort: OscillatorType) {
  const ctx = haalContext();
  if (gedempt || !ctx || ctx.state !== 'running') return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t = ctx.currentTime + wacht;
  osc.type = soort;
  osc.frequency.setValueAtTime(freq, t);
  if (soort === 'sine') osc.frequency.exponentialRampToValueAtTime(freq / 2, t + duur);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duur + 0.02);
}

/** De klik op de lijn: er luistert iemand mee. */
export function klik(): void {
  navigator.vibrate?.(40);
  toon(1400, 0, 0.04, 0.18, 'square');
  toon(700, 0.09, 0.04, 0.18, 'square');
}

/** Kloppen in het ritme van een reeks. Lang is een zware bons, kort een tik. */
export function klop(reeks: string): void {
  let t = 0;
  for (const c of reeks) {
    const lang = c === 'L';
    toon(lang ? 130 : 210, t, lang ? 0.22 : 0.08, lang ? 0.7 : 0.45, 'sine');
    t += lang ? 0.62 : 0.3;
  }
}

export function stempel(): void {
  toon(110, 0, 0.12, 0.5, 'sine');
}

export function goed(): void {
  toon(520, 0, 0.12, 0.08, 'triangle');
  toon(780, 0.13, 0.22, 0.08, 'triangle');
}

export function mis(): void {
  toon(150, 0, 0.25, 0.1, 'sawtooth');
}

// ── Opnames ───────────────────────────────────────────────
function speelAf(audio: HTMLAudioElement | null): Promise<boolean> {
  try {
    const p = audio?.play() as Promise<void> | undefined;
    if (!p || typeof p.then !== 'function') return Promise.resolve(false);
    return p.then(
      () => true,
      () => false,
    );
  } catch {
    return Promise.resolve(false);
  }
}

function laad(pad: string): HTMLAudioElement | null {
  try {
    return new Audio(`${PAD}/${pad}.mp3`);
  } catch {
    return null;
  }
}

export type Effect = 'trein' | 'laarzen' | 'deur';
const EFFECT_VOLUME: Record<Effect, number> = { trein: 0.4, laarzen: 0.55, deur: 0.4 };

export function effect(naam: Effect): void {
  if (gedempt) return;
  const a = laad(`sfeer/${naam}`);
  if (!a) return;
  a.volume = EFFECT_VOLUME[naam];
  void speelAf(a);
}

type Sfeer = 'nacht' | 'draad';
const SFEER_VOLUME = 0.16;
let sfeer: HTMLAudioElement | null = null;
let sfeerNaam: Sfeer | null = null;

/** De opname begint en eindigt niet gelijk. Rond de naad gaat ze even zachter, als een windvlaag. */
function dempNaad(a: HTMLAudioElement): void {
  if (a !== sfeer || stem || !a.duration) return;
  const totNaad = Math.min(a.currentTime, a.duration - a.currentTime);
  a.volume = SFEER_VOLUME * Math.min(1, Math.max(0.05, totNaad / 1.5));
}

export function zetSfeer(naam: Sfeer | null): void {
  if (naam === sfeerNaam) return;
  sfeer?.pause();
  sfeerNaam = naam;
  sfeer = naam ? laad(`sfeer/${naam}`) : null;
  if (!sfeer) return;
  sfeer.loop = true;
  sfeer.volume = SFEER_VOLUME;
  sfeer.addEventListener('timeupdate', e => dempNaad(e.target as HTMLAudioElement));
  if (!gedempt) void speelAf(sfeer);
}

// ── Stemmen ───────────────────────────────────────────────
const WIES = 'Tante Wies';

/** Wie een tekst aanpast, laat die opname opnieuw maken (docs/luisterpost.md). */
export const STEMMEN = {
  begin: {
    wie: WIES,
    tekst:
      'Goed dat jullie er zijn. Jullie zitten elk in een ander huis, en wat je zelf ziet, klopt altijd. Vertel het dus aan elkaar. Maar hoor je een klik op de lijn, dan luistert er iemand mee. Dan zwijg je, en praat je met je lamp.',
  },
  bezoek: {
    wie: 'Godelieve',
    tekst:
      'Goeienavond. Doe de deur maar vlug dicht, het is bitter koud. Ik kan niet lang blijven, want straks moet ik terug op post zijn in Muizen.',
  },
  fons: {
    wie: WIES,
    tekst:
      'Fons zit nog altijd in de pastorie, en er staan soldaten rond het huis. Eén uitgang is vrij. Straks luistert er weer iemand mee, dus spreek nu af hoe jullie het nummer doorgeven.',
  },
  controle: {
    wie: WIES,
    tekst:
      'Ze zijn in de straat, en ze doorzoeken elk huis. Jullie telboek zit al achter een losse plank. De rest is aan jullie, en wat verboden is, weet misschien iemand anders.',
  },
  lokaas: {
    wie: WIES,
    tekst:
      'Er is een lek. Drie mensen hebben een sleutel van de offerblok, en één van hen praat met de Duitsers. Vandaag spreken jullie ze alle drie. Vertel elk iets anders, en hou daarna jullie ramen in het oog.',
  },
  niets: {
    wie: WIES,
    tekst:
      'Nu weten we dat er een lek is. Maar dat wisten we al. Twee mensen kregen hetzelfde te horen, dus dit bewijst niets. Begin opnieuw.',
  },
  bel: {
    wie: WIES,
    tekst:
      'Laarzen op de trap. Gooi het telboek in de kachel, en doe alsof jullie sliepen. We proberen het later opnieuw.',
  },
} as const;

let stem: HTMLAudioElement | null = null;
let sluiter: ReturnType<typeof setTimeout> | undefined;

/** Leestijd zonder geluid: ongeveer 15 tekens per seconde. */
export function leesDuurMs(tekst: string): number {
  return Math.max(4000, Math.round((tekst.length / 15) * 1000));
}

export function stopStem(): void {
  clearTimeout(sluiter);
  stem?.pause();
  stem = null;
  if (sfeer) sfeer.volume = SFEER_VOLUME;
  document.getElementById('ondertitel')?.remove();
}

/** Speelt een fragment met ondertitel, behalve als de tekst al op het scherm staat. */
export function spreek(id: string, wie: string, tekst: string, metOndertitel = true): void {
  stopStem();
  if (metOndertitel)
    document.body.append(
      maak(
        'div',
        { id: 'ondertitel', class: 'ondertitel', role: 'status' },
        maak('strong', {}, wie),
        maak('p', {}, tekst),
        maak('button', { type: 'button', class: 'knop', onclick: stopStem }, 'Overslaan'),
      ),
    );
  const zonderGeluid = () => {
    clearTimeout(sluiter);
    sluiter = setTimeout(stopStem, leesDuurMs(tekst));
  };
  const a = gedempt ? null : laad(`stemmen/nl/${id}`);
  if (!a) return zonderGeluid();
  stem = a;
  a.addEventListener('ended', () => stem === a && stopStem());
  a.addEventListener('error', () => stem === a && zonderGeluid());
  if (sfeer) sfeer.volume = 0.05;
  void speelAf(a).then(gelukt => {
    if (!gelukt && stem === a) zonderGeluid();
  });
}

/** Eén keer per sessie, ook na herladen. */
export function spreekEens(id: keyof typeof STEMMEN, code: string): void {
  const sleutel = `luisterpost-stem:${code}:${id}`;
  try {
    if (sessionStorage.getItem(sleutel)) return;
    sessionStorage.setItem(sleutel, '1');
  } catch {
    /* privémodus: dan hoor je het na herladen nog eens */
  }
  spreek(id, STEMMEN[id].wie, STEMMEN[id].tekst);
}

// ── Aan en uit ────────────────────────────────────────────
export const isGedempt = (): boolean => gedempt;

export function wisselGeluid(): boolean {
  gedempt = !gedempt;
  try {
    localStorage.setItem(SLEUTEL, gedempt ? '1' : '0');
  } catch {
    /* privémodus */
  }
  if (gedempt) {
    sfeer?.pause();
    stem?.pause();
  } else {
    void speelAf(sfeer);
    if (stem) void speelAf(stem);
  }
  return gedempt;
}

// Browsers laten pas geluid toe na een tik. Dan start ook wat klaarstond.
if (typeof document !== 'undefined') {
  const wek = () => {
    void haalContext()?.resume();
    if (gedempt) return;
    if (sfeer?.paused) void speelAf(sfeer);
  };
  document.addEventListener('pointerdown', wek);
  document.addEventListener('keydown', wek);
}
