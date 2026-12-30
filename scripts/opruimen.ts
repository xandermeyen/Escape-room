/**
 * opruimen.ts: verwijdert oude sessies, zoals de privacypagina belooft (maximaal 12 maanden).
 *
 * Telt standaard enkel. Pas met OPRUIMEN=echt verdwijnt er iets. Draait in de workflow na de
 * back-up. De logs zijn openbaar: toon enkel aantallen, nooit sessiecodes.
 */
import { openDatabase, vereis, type Database } from './firebase-beheer.ts';

const DAG_MS = 24 * 60 * 60 * 1000;

/**
 * Korter dan 12 maanden, want een verwijderde sessie zit nog in de back-ups:
 * 325 dagen + een week tot de volgende run + 30 dagen back-up = 362 dagen.
 */
export const BEWAAR_DAGEN = 325;

/** Zoveel in één keer is geen gewone week meer. Dan klopt er iets niet. */
const MAX_AANDEEL = 0.5;
const ALTIJD_GOED = 20;

/** Een tijdstip van voor Bureau X bestond, is geen echte datum. */
const EERSTE_DATUM = Date.UTC(2026, 0, 1);

export interface Telling {
  totaal: number;
  oud: string[];
  /** Zonder bruikbare datum: nooit automatisch verwijderen. */
  zonderDatum: number;
}

/** Het laatste moment waarop er in een sessie iets gebeurde, of null. */
function laatsteMoment(sessie: Record<string, unknown>): number | null {
  const rapport = sessie['rapport'] as Record<string, unknown> | undefined;
  const momenten = [
    sessie['aangemaakt'],
    sessie['geopendOp'],
    sessie['timerGestart'],
    rapport?.['tijdstip'],
  ].filter((m): m is number => typeof m === 'number' && m >= EERSTE_DATUM);
  return momenten.length > 0 ? Math.max(...momenten) : null;
}

export function telOudeSessies(sessies: unknown, nu: number): Telling {
  const alle = Object.entries((sessies ?? {}) as Record<string, unknown>);
  const telling: Telling = { totaal: alle.length, oud: [], zonderDatum: 0 };
  for (const [code, waarde] of alle) {
    const sessie = (typeof waarde === 'object' && waarde ? waarde : {}) as Record<string, unknown>;
    if (sessie['demo'] === true || code.startsWith('DEMO-')) continue;
    const laatst = laatsteMoment(sessie);
    if (laatst === null) telling.zonderDatum++;
    else if (nu - laatst > BEWAAR_DAGEN * DAG_MS) telling.oud.push(code);
  }
  return telling;
}

export async function ruimOp(db: Database, echt: boolean, nu: number): Promise<string> {
  const { totaal, oud, zonderDatum } = telOudeSessies(await db.lees('sessions'), nu);
  const over = zonderDatum > 0 ? ` ${zonderDatum} zonder datum, kijk die zelf na.` : '';
  const stand = `${oud.length} van ${totaal} sessies zijn ouder dan ${BEWAAR_DAGEN} dagen.${over}`;
  if (!echt) return `${stand} Enkel geteld, niets verwijderd.`;
  if (oud.length === 0) return `${stand} Niets te doen.`;
  if (oud.length > ALTIJD_GOED && oud.length > totaal * MAX_AANDEEL)
    throw new Error(`${stand} Dat is verdacht veel, dus niets verwijderd.`);
  await db.wijzig('sessions', Object.fromEntries(oud.map(code => [code, null])));
  return `${stand} ${oud.length} verwijderd.`;
}

async function main(): Promise<void> {
  const db = await openDatabase(
    vereis('FIREBASE_SERVICE_ACCOUNT'),
    vereis('VITE_FIREBASE_DATABASE_URL'),
  );
  console.log(await ruimOp(db, process.env['OPRUIMEN'] === 'echt', Date.now()));
}

if (process.argv[1]?.endsWith('opruimen.ts')) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
}
