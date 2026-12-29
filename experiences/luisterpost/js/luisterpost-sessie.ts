/**
 * luisterpost-sessie.ts: alles wat het prototype leest en schrijft onder
 * sessions/<code>/luisterpost. De rules staan in firebase/database.rules.json.
 */
import { db } from '../../../shared/js/firebase-config.ts';
import {
  ref,
  get,
  set,
  onValue,
  runTransaction,
  serverTimestamp,
  type DataSnapshot,
} from 'firebase/database';
import { authReady } from '../../../shared/js/auth.ts';
import { meldSchrijffout } from '../../../shared/js/verbinding.ts';
import { serverNu } from '../../../shared/js/timer.ts';
import type { Fase, Meting, Post } from './luisterpost-regels.ts';

export interface Lamp {
  /** De flitsen van de huidige reeks, bv. "LKL". */
  r: string;
  /** Volgnummer van de reeks. */
  n: number;
  dicht: boolean;
  /** Servertijd van de laatste flits, volgens de zender. Voor de vertraging. */
  t: number;
  /** Laatste cijfer dat deze post zond (0 = nog geen). Voor de terugblik. */
  cijfer: number;
  onleesbaar: number;
}

export interface Keuze {
  deur: number;
  poging: number;
  t: number;
}

export interface Stand {
  vrij: number;
  fase: Fase;
  lamp?: Partial<Record<Post, Lamp>>;
  keuze?: Keuze;
  meting?: Partial<Record<Post, Meting>>;
  mening?: Partial<Record<Post, number>>;
}

const pad = (code: string, rest = '') => ref(db, `sessions/${code}/luisterpost${rest}`);

function isGeweigerd(err: unknown): boolean {
  return /permission[_ ]denied/i.test(String((err as Error | null)?.message ?? err));
}

/** Beginstand, gezet door de host na maakSessie(). De vrije deur is toeval. */
export async function zetBeginstand(code: string): Promise<void> {
  await authReady;
  await set(pad(code), {
    vrij: 1 + Math.floor(Math.random() * 4),
    fase: { nr: 0, start: serverTimestamp(), keten: 0 },
  });
}

export async function haalStand(code: string): Promise<Stand | null> {
  return ((await get(pad(code))).val() as Stand | null) ?? null;
}

function luister<T>(code: string, rest: string, cb: (waarde: T | null) => void): () => void {
  return onValue(pad(code, rest), (s: DataSnapshot) => cb((s.val() as T | null) ?? null));
}

export const luisterNaarFase = (code: string, cb: (f: Fase | null) => void) =>
  luister(code, '/fase', cb);
export const luisterNaarLamp = (code: string, post: Post, cb: (l: Lamp | null) => void) =>
  luister(code, `/lamp/${post}`, cb);
export const luisterNaarKeuze = (code: string, cb: (k: Keuze | null) => void) =>
  luister(code, '/keuze', cb);
export const luisterNaarStand = (code: string, cb: (s: Stand | null) => void) =>
  luister(code, '', cb);

/**
 * Past de fase aan. Alle toestellen proberen dit tegelijk (niemand is de baas),
 * de transactie en de rules laten er één door. Een weigering is dus geen fout.
 */
async function pasFaseAan(code: string, maak: (f: Fase) => object | undefined): Promise<void> {
  await authReady;
  try {
    await runTransaction(pad(code, '/fase'), huidig =>
      huidig === null ? huidig : maak(huidig as Fase),
    );
  } catch (err) {
    if (!isGeweigerd(err)) meldSchrijffout('luisterpost-fase', err);
  }
}

export const naarVolgendeFase = (code: string, van: number) =>
  pasFaseAan(code, f =>
    f.nr === van ? { nr: van + 1, start: serverTimestamp(), keten: 0 } : undefined,
  );

export const ketenVerder = (code: string, fase: number, van: number) =>
  pasFaseAan(code, f => (f.nr === fase && f.keten === van ? { ...f, keten: van + 1 } : undefined));

export async function zendLamp(code: string, post: Post, lamp: Lamp): Promise<void> {
  await set(pad(code, `/lamp/${post}`), lamp).catch((err: unknown) =>
    meldSchrijffout('luisterpost-lamp', err),
  );
}

export async function kiesDeur(code: string, deur: number, poging: number): Promise<void> {
  await set(pad(code, '/keuze'), { deur, poging, t: serverNu() }).catch((err: unknown) =>
    meldSchrijffout('luisterpost-keuze', err),
  );
}

export async function bewaarMeting(code: string, post: Post, meting: Meting): Promise<void> {
  // Meten mag het spel nooit storen.
  await set(pad(code, `/meting/${post}`), meting).catch(() => undefined);
}

export async function bewaarMening(code: string, post: Post, mening: number): Promise<void> {
  await set(pad(code, `/mening/${post}`), mening).catch((err: unknown) =>
    meldSchrijffout('luisterpost-mening', err),
  );
}
