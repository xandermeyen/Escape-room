/**
 * backup-kluis.ts: versleutelt een back-up met een wachtwoord (AES-256-GCM, sleutel via
 * scrypt). GCM merkt ook of het bestand beschadigd of aangepast is.
 *
 * Bestand: "BXB1" | zout (16) | iv (12) | controle (16) | versleutelde gzip
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';

const MERK = Buffer.from('BXB1');
const ZOUT = 16;
const IV = 12;
const CONTROLE = 16;
export const MIN_WACHTWOORD = 16;

const maakSleutel = (wachtwoord: string, zout: Buffer): Buffer =>
  scryptSync(wachtwoord, zout, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });

export function versleutel(tekst: string, wachtwoord: string): Buffer {
  if (wachtwoord.length < MIN_WACHTWOORD)
    throw new Error(`Kies een wachtwoord van minstens ${MIN_WACHTWOORD} tekens.`);
  const zout = randomBytes(ZOUT);
  const iv = randomBytes(IV);
  const cijfer = createCipheriv('aes-256-gcm', maakSleutel(wachtwoord, zout), iv);
  const inhoud = Buffer.concat([cijfer.update(gzipSync(tekst)), cijfer.final()]);
  return Buffer.concat([MERK, zout, iv, cijfer.getAuthTag(), inhoud]);
}

export function ontsleutel(bestand: Buffer, wachtwoord: string): string {
  if (!bestand.subarray(0, MERK.length).equals(MERK))
    throw new Error('Dit is geen back-up van Bureau X.');
  let plek = MERK.length;
  const neem = (lengte: number): Buffer => bestand.subarray(plek, (plek += lengte));
  const zout = neem(ZOUT);
  const iv = neem(IV);
  const controle = neem(CONTROLE);
  const cijfer = createDecipheriv('aes-256-gcm', maakSleutel(wachtwoord, zout), iv, {
    authTagLength: CONTROLE,
  });
  cijfer.setAuthTag(controle);
  try {
    const gzip = Buffer.concat([cijfer.update(bestand.subarray(plek)), cijfer.final()]);
    return gunzipSync(gzip).toString('utf8');
  } catch {
    throw new Error('Verkeerd wachtwoord, of het bestand is beschadigd.');
  }
}
