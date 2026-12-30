/**
 * backup.ts: een versleutelde kopie van de hele database.
 *
 *   maken  (GitHub Actions)  node --experimental-strip-types scripts/backup.ts maak
 *   openen (eigen computer)  pnpm backup:open pad/naar/bureau-x.bxb
 *
 * De repo is openbaar, dus een back-up mag nooit onversleuteld naar GitHub. Ook de logs zijn
 * openbaar: toon enkel aantallen, nooit codes of inhoud. Zie docs/beveiliging.md.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { ontsleutel, versleutel } from './backup-kluis.ts';
import { openDatabase, vereis, type Database } from './firebase-beheer.ts';

const MAP = 'backup';

const aantal = (knoop: unknown): number =>
  typeof knoop === 'object' && knoop !== null ? Object.keys(knoop).length : 0;

/** Haalt alles op, versleutelt het en bewijst meteen dat het weer open kan. */
export async function maakBackup(
  db: Pick<Database, 'lees'>,
  wachtwoord: string,
): Promise<{ bestand: Buffer; sessies: number; reviews: number }> {
  const data = ((await db.lees('')) ?? {}) as Record<string, unknown>;
  const sessies = aantal(data['sessions']);
  // Een lege database is hier altijd een fout: er staan minstens demo-sessies in.
  if (sessies === 0) throw new Error('Geen sessies gevonden, dus geen back-up gemaakt.');

  const tekst = JSON.stringify(data);
  const bestand = versleutel(tekst, wachtwoord);
  if (ontsleutel(bestand, wachtwoord) !== tekst)
    throw new Error('De back-up gaat niet meer correct open.');
  return { bestand, sessies, reviews: aantal(data['reviews']) };
}

async function maak(): Promise<void> {
  const wachtwoord = vereis('BACKUP_WACHTWOORD').trim();
  const db = await openDatabase(
    vereis('FIREBASE_SERVICE_ACCOUNT'),
    vereis('VITE_FIREBASE_DATABASE_URL'),
  );
  const { bestand, sessies, reviews } = await maakBackup(db, wachtwoord);
  mkdirSync(MAP, { recursive: true });
  writeFileSync(join(MAP, 'bureau-x.bxb'), bestand);
  console.log(`Back-up klaar: ${sessies} sessies, ${reviews} reviews.`);
}

async function open(pad: string | undefined): Promise<void> {
  if (!pad) throw new Error('Geef het bestand mee: pnpm backup:open pad/naar/bureau-x.bxb');
  const bestand = readFileSync(pad);
  const vraag = createInterface({ input: process.stdin, output: process.stdout });
  const wachtwoord = await vraag.question('Wachtwoord van de back-up: ');
  vraag.close();
  const tekst = ontsleutel(bestand, wachtwoord.trim());
  mkdirSync(MAP, { recursive: true });
  const uit = join(MAP, 'bureau-x.json');
  writeFileSync(uit, JSON.stringify(JSON.parse(tekst), null, 2));
  console.log(`Geopend: ${uit}. Verwijder dit bestand als je klaar bent.`);
}

if (process.argv[1]?.endsWith('backup.ts')) {
  const [, , actie, pad] = process.argv;
  const taak = actie === 'maak' ? maak() : open(pad);
  taak.catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });
}
