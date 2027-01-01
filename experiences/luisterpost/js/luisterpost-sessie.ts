/**
 * luisterpost-sessie.ts: alles wat het spel leest en schrijft onder
 * sessions/<code>/luisterpost. De rules staan in firebase/database.rules.json.
 *
 *   fase    { nr, start, keten }   waar de groep zit, met de servertijd
 *   lamp    per post de laatste reeks
 *   velden  gedeelde keuzes, korte tekst per naam (bv. "p2-1-uur": "...")
 *   tijd    servertijden: wanneer iets fout ging, wanneer een stap gezet werd
 *   meting  hoe snel het licht aankwam, per post
 *
 * De types en de controle bij het lezen staan in luisterpost-stand.ts.
 */
import { db } from '../../../shared/js/firebase-config.ts';
import {
  ref,
  get,
  set,
  update,
  onValue,
  runTransaction,
  serverTimestamp,
  type DataSnapshot,
} from 'firebase/database';
import { authReady } from '../../../shared/js/auth.ts';
import { isGeweigerd, meldSchrijffout } from '../../../shared/js/verbinding.ts';
import type { Fase, Meting, Post } from './luisterpost-regels.ts';
import {
  leesFase,
  leesLamp,
  leesStand,
  leesTijden,
  leesVelden,
  type Lamp,
  type Stand,
  type Tijden,
  type Velden,
} from './luisterpost-stand.ts';

const pad = (code: string, rest = '') => ref(db, `sessions/${code}/luisterpost${rest}`);

/**
 * Zorgt dat de beginstand bestaat. Het eerste toestel dat de link opent zet ze,
 * dus Make en het host-paneel hoeven er niets voor te doen.
 */
export async function haalStand(code: string): Promise<Stand | null> {
  await authReady;
  const fase = await get(pad(code, '/fase'));
  if (!fase.exists()) {
    await set(pad(code, '/fase'), { nr: 0, start: serverTimestamp(), keten: 0 }).catch(
      (err: unknown) => {
        // Twee toestellen tegelijk: het tweede wordt geweigerd, en dat is goed.
        if (!isGeweigerd(err)) throw err;
      },
    );
  }
  const stand = leesStand((await get(pad(code))).val());
  return stand?.fase ? { ...stand, fase: stand.fase } : null;
}

function luister<T>(
  code: string,
  rest: string,
  lees: (waarde: unknown) => T | null,
  cb: (waarde: T | null) => void,
): () => void {
  return onValue(pad(code, rest), (s: DataSnapshot) => cb(lees(s.val())));
}

export const luisterNaarFase = (code: string, cb: (f: Fase | null) => void) =>
  luister(code, '/fase', leesFase, cb);
export const luisterNaarLamp = (code: string, post: Post, cb: (l: Lamp | null) => void) =>
  luister(code, `/lamp/${post}`, leesLamp, cb);
export const luisterNaarVelden = (code: string, cb: (v: Velden | null) => void) =>
  luister(code, '/velden', leesVelden, cb);
export const luisterNaarTijden = (code: string, cb: (t: Tijden | null) => void) =>
  luister(code, '/tijd', leesTijden, cb);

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
    if (isGeweigerd(err)) return;
    // Viel het internet weg, dan vervalt de transactie. `maak` kijkt zelf of ze nog nodig is,
    // dus opnieuw proberen kan geen scène overslaan. Firebase wacht tot de verbinding terug is.
    if (isWeggevallen(err)) return pasFaseAan(code, maak);
    meldSchrijffout('luisterpost-fase', err);
  }
}

const isWeggevallen = (err: unknown): boolean =>
  err instanceof Error && err.message === 'disconnect';

export const naarVolgendeFase = (code: string, van: number) =>
  pasFaseAan(code, f =>
    f.nr === van ? { nr: van + 1, start: serverTimestamp(), keten: 0 } : undefined,
  );

export const ketenVerder = (code: string, fase: number, van: number) =>
  pasFaseAan(code, f => (f.nr === fase && f.keten === van ? { ...f, keten: van + 1 } : undefined));

/**
 * De server zet zelf de tijd. Een toestel dat even in de achtergrond stond, kan de servertijd
 * verkeerd schatten, en dan weigeren de rules elke flits.
 */
export async function zendLamp(code: string, post: Post, lamp: Lamp): Promise<void> {
  await set(pad(code, `/lamp/${post}`), { ...lamp, t: serverTimestamp() }).catch((err: unknown) =>
    meldSchrijffout('luisterpost-lamp', err),
  );
}

/** Een gedeelde keuze zetten, of wissen met null. */
export async function zetVeld(code: string, naam: string, waarde: string | null): Promise<void> {
  await set(pad(code, `/velden/${naam}`), waarde).catch((err: unknown) =>
    meldSchrijffout('luisterpost-veld', err),
  );
}

/** Een moment vastleggen volgens de server, zodat elk toestel dezelfde klok volgt. */
export async function zetTijd(code: string, naam: string): Promise<void> {
  await set(pad(code, `/tijd/${naam}`), serverTimestamp()).catch((err: unknown) =>
    meldSchrijffout('luisterpost-tijd', err),
  );
}

export async function bewaarMeting(code: string, post: Post, meting: Meting): Promise<void> {
  // Meten mag het spel nooit storen.
  await set(pad(code, `/meting/${post}`), meting).catch(() => undefined);
}

/** Geeft een post vrij die dit toestel had. De rules laten dat enkel toe in de lobby. */
export async function geefPostVrij(code: string, post: Post): Promise<void> {
  // Mislukt dit (het spel begon net), dan blijft de post bezet en is er niets kapot.
  await set(ref(db, `sessions/${code}/spelers/${post}`), null).catch(() => undefined);
}

/** Het spel is uit: het gekozen einde telt als rapport, zoals bij de andere spellen. */
export async function rondAf(code: string, einde: string): Promise<void> {
  await update(ref(db, `sessions/${code}/rapport`), {
    ingediend: true,
    inhoud: { conclusie: einde },
    tijdstip: serverTimestamp(),
  }).catch((err: unknown) => {
    // Een ander toestel was eerst.
    if (!isGeweigerd(err)) meldSchrijffout('luisterpost-einde', err);
  });
}
