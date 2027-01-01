/**
 * luisterpost-stand.ts: hoe sessions/<code>/luisterpost eruitziet, en hoe je het veilig leest.
 * Zonder Firebase, zodat ook het host-paneel het kan gebruiken. Lezen en schrijven gebeurt in
 * luisterpost-sessie.ts.
 */
import { leesVorm, type Vorm } from '../../../shared/js/vorm.ts';
import type { SessieData } from '../../../shared/js/sessiedata.ts';
import type { Fase, Meting, Post } from './luisterpost-regels.ts';

export interface Lamp {
  /** De flitsen van de huidige reeks, bv. "LKL". */
  r: string;
  /** Volgnummer van de reeks. */
  n: number;
  dicht: boolean;
  /** Servertijd waarop de laatste flits aankwam. Voor de vertraging en de fasewissel. */
  t: number;
  /** Laatste cijfer dat deze post zond (0 = nog geen). Voor de terugblik. */
  cijfer: number;
  onleesbaar: number;
}

/** Gedeelde keuzes. Welke namen er zijn, staat bij de puzzel die ze gebruikt. */
export type Velden = Record<string, string>;
export type Tijden = Record<string, number>;

export interface Stand {
  fase: Fase;
  lamp?: Partial<Record<Post, Lamp>>;
  velden?: Velden;
  tijd?: Tijden;
  meting?: Partial<Record<Post, Meting>>;
}

/** Een sessie van De Luisterpost. Zolang niemand de link opende, is er nog geen stand. */
export interface LuisterpostSessie extends SessieData {
  luisterpost?: Partial<Stand>;
}

const FASE: Vorm = { alles: true, velden: { nr: 'number', start: 'number', keten: 'number' } };
const LAMP: Vorm = {
  alles: true,
  velden: {
    r: 'string',
    n: 'number',
    dicht: 'boolean',
    t: 'number',
    cijfer: 'number',
    onleesbaar: 'number',
  },
};
const VELDEN: Vorm = { elk: 'string' };
const TIJDEN: Vorm = { elk: 'number' };
const METING: Vorm = { alles: true, velden: { n: 'number', mediaan: 'number', max: 'number' } };
const STAND: Vorm = {
  velden: {
    fase: FASE,
    lamp: { elk: LAMP },
    velden: VELDEN,
    tijd: TIJDEN,
    meting: { elk: METING },
  },
};

export const leesFase = (waarde: unknown) => leesVorm<Fase>(waarde, FASE);
export const leesLamp = (waarde: unknown) => leesVorm<Lamp>(waarde, LAMP);
export const leesVelden = (waarde: unknown) => leesVorm<Velden>(waarde, VELDEN);
export const leesTijden = (waarde: unknown) => leesVorm<Tijden>(waarde, TIJDEN);
export const leesStand = (waarde: unknown) => leesVorm<Partial<Stand>>(waarde, STAND);
