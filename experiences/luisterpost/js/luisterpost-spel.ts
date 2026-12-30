/**
 * luisterpost-spel.ts: de stand van het spel op dit toestel.
 *
 * Alles komt live uit Firebase. Schermen lezen uit `spel` en tekenen zichzelf
 * opnieuw als er iets verandert of als de klok verder loopt.
 */
import { puzzelVoltooid } from '../../../shared/js/session.ts';
import { registreerOpgelost } from '../../../shared/js/speldata.ts';
import { serverNu } from '../../../shared/js/timer.ts';
import { deelKlopt } from './luisterpost-antwoord.ts';
import { VERDACHTEN, type Verdachte } from './luisterpost-inhoud.ts';
import {
  FASE,
  POST_NAMEN,
  VAL_MS,
  isPost,
  valBewijst,
  type Aantal,
  type Fase,
  type Post,
} from './luisterpost-regels.ts';
import { naarVolgendeFase, zetVeld } from './luisterpost-sessie.ts';
import type { Lamp, Tijden, Velden } from './luisterpost-stand.ts';

export interface Spel {
  code: string;
  aantal: Aantal;
  keten: Post[];
  /** De posten op dit toestel. Meestal één, met drie spelers of na overnemen meer. */
  mijn: Post[];
  /** De post waar je nu naar kijkt. */
  ik: Post;
  fase: Fase;
  velden: Velden;
  tijd: Tijden;
  lampen: Partial<Record<Post, Lamp>>;
  /** Wanneer de klok van 75 minuten begon te lopen. */
  klokStart: number | null;
}

export const spel: Spel = {
  code: '',
  aantal: 4,
  keten: [],
  mijn: [],
  ik: 'zolder',
  fase: { nr: FASE.LOBBY, start: 0, keten: 0 },
  velden: {},
  tijd: {},
  lampen: {},
  klokStart: null,
};

/** Een stuk scherm: ververs() tekent het opnieuw, ruimOp() stopt klokken en luisteraars. */
export interface Deel {
  el: HTMLElement;
  ververs?: () => void;
  ruimOp?: () => void;
  /** Een andere post seint: enkel het lampscherm doet daar iets mee. */
  ontvangLamp?: (post: Post, lamp: Lamp | null) => void;
}

export const veld = (naam: string): string => spel.velden[naam] ?? '';
export const zet = (naam: string, waarde: string | null): void =>
  void zetVeld(spel.code, naam, waarde);
export const isKlaar = (puzzel: string): boolean => veld(`ok-${puzzel}`) === '1';
export const verder = (): void => void naarVolgendeFase(spel.code, spel.fase.nr);

/** Naam van een post, met drie spelers inclusief het seinhuis. */
export function postNaam(p: Post): string {
  return p === 'pastorie' && spel.keten.length === 3 ? 'Seinhuis en pastorie' : POST_NAMEN[p];
}

/** Een puzzel is opgelost: voor de groep, het host-paneel en de speldata. */
export function losOp(puzzel: string): void {
  if (isKlaar(puzzel)) return;
  zet(`ok-${puzzel}`, '1');
  void puzzelVoltooid(spel.code, Number(puzzel.slice(1)));
  void registreerOpgelost(spel.code, puzzel);
}

/** De trein die de groep nu telt, 1 tot 4. */
export function treinNu(): number {
  return Math.min(4, 1 + [1, 2, 3, 4].filter(n => isKlaar(`p2-${n}`)).length);
}

export function kruiper(): Post | null {
  const k = veld('kruiper');
  return isPost(k) && spel.keten.includes(k) ? k : null;
}

// ── De val van P8 ──
const lek = (Object.keys(VERDACHTEN) as Verdachte[]).find(v => deelKlopt('p8', 'lek', v)) ?? 'fons';

export function lokaas(): Record<Verdachte, string | undefined> {
  return {
    godelieve: spel.velden['lokaas-godelieve'],
    juul: spel.velden['lokaas-juul'],
    fons: spel.velden['lokaas-fons'],
  };
}

export const naamKlopt = (): boolean => veld('lek') === lek;

export interface Val {
  /** Zijn er al soldaten te zien, en waar? */
  plaats: string | null;
  bewijst: boolean;
}

/**
 * Wat de val opleverde. Vanaf het vertrek blijft dat zo staan: wie P9 snel oploste, moet
 * het bewijs nog kunnen zien voor de groep het lek kiest.
 */
export function valStand(): Val {
  if (spel.fase.nr < FASE.KLOKKEN) return { plaats: null, bewijst: false };
  const alle = Object.values(lokaas()).every(Boolean);
  const sinds = Math.max(spel.fase.start, spel.tijd['val'] ?? 0);
  if (!alle || (spel.fase.nr === FASE.KLOKKEN && serverNu() - sinds < VAL_MS))
    return { plaats: null, bewijst: false };
  return { plaats: lokaas()[lek] ?? null, bewijst: valBewijst(lokaas(), lek) };
}
