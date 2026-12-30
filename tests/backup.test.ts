// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ontsleutel, versleutel } from '../scripts/backup-kluis.ts';
import { maakBackup } from '../scripts/backup.ts';
import { maakAanvraag, openDatabase, type Database } from '../scripts/firebase-beheer.ts';
import { BEWAAR_DAGEN, ruimOp, telOudeSessies } from '../scripts/opruimen.ts';

const WACHTWOORD = 'een-lang-test-wachtwoord';
const DAG = 24 * 60 * 60 * 1000;
const NU = Date.UTC(2027, 11, 1);
const OUD = NU - (BEWAAR_DAGEN + 1) * DAG;
const JONG = NU - (BEWAAR_DAGEN - 1) * DAG;

const nepDb = (data: unknown) => ({
  lees: vi.fn(() => Promise.resolve(data)),
  wijzig: vi.fn<Database['wijzig']>(() => Promise.resolve()),
});

describe('backup-kluis', () => {
  it('versleutelt en opent weer, met accenten en emoji', () => {
    const bestand = versleutel('scène é 🔑', WACHTWOORD);
    expect(bestand.toString('latin1')).not.toContain('sc');
    expect(ontsleutel(bestand, WACHTWOORD)).toBe('scène é 🔑');
  });

  it('weigert een kort wachtwoord, een fout wachtwoord en een aangepast bestand', () => {
    expect(() => versleutel('x', 'kort')).toThrow('minstens 16');
    const bestand = versleutel('x', WACHTWOORD);
    expect(() => ontsleutel(bestand, 'een-ander-wachtwoord')).toThrow('Verkeerd wachtwoord');
    bestand[bestand.length - 1]! ^= 1;
    expect(() => ontsleutel(bestand, WACHTWOORD)).toThrow('beschadigd');
    expect(() => ontsleutel(Buffer.from('{"a":1}'), WACHTWOORD)).toThrow('geen back-up');
  });
});

describe('maakBackup', () => {
  it('bewaart de hele database', async () => {
    const data = { sessions: { 'AAA-111': { actief: true } }, reviews: { r1: {}, r2: {} } };
    const r = await maakBackup(nepDb(data), WACHTWOORD);
    expect(r).toMatchObject({ sessies: 1, reviews: 2 });
    expect(JSON.parse(ontsleutel(r.bestand, WACHTWOORD))).toEqual(data);
  });

  it('maakt geen lege back-up', async () => {
    await expect(maakBackup(nepDb(null), WACHTWOORD)).rejects.toThrow('Geen sessies');
  });
});

describe('opruimen', () => {
  const sessies = {
    'OUD-111': { aangemaakt: OUD },
    'LAAT-22': { aangemaakt: OUD, geopendOp: JONG },
    'RAP-333': { aangemaakt: OUD, rapport: { tijdstip: JONG } },
    'NEW-444': { aangemaakt: JONG },
    'DEMO-K14': { aangemaakt: OUD, demo: true },
    'DEMO-DUA': { aangemaakt: OUD },
    'GEEN-55': { actief: false },
    // Seconden in plaats van milliseconden lijkt op 1970, maar is niet oud.
    'SEC-666': { aangemaakt: Math.floor(JONG / 1000) },
  };

  it('kiest enkel sessies waar lang niets gebeurde, en nooit een demo of een twijfelgeval', () => {
    expect(telOudeSessies(sessies, NU)).toEqual({ totaal: 8, oud: ['OUD-111'], zonderDatum: 2 });
    expect(telOudeSessies(null, NU)).toEqual({ totaal: 0, oud: [], zonderDatum: 0 });
  });

  it('telt enkel, tenzij het echt moet, en toont nooit een sessiecode', async () => {
    const db = nepDb(sessies);
    const tekst = await ruimOp(db, false, NU);
    expect(tekst).toContain('niets verwijderd');
    expect(db.wijzig).not.toHaveBeenCalled();

    const echt = await ruimOp(db, true, NU);
    expect(db.wijzig).toHaveBeenCalledExactlyOnceWith('sessions', { 'OUD-111': null });
    expect(tekst + echt).not.toContain('OUD-111');
  });

  it('stopt als er verdacht veel oude sessies zijn', async () => {
    const veel = Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [`S-${i}`, { aangemaakt: OUD }]),
    );
    const db = nepDb(veel);
    await expect(ruimOp(db, true, NU)).rejects.toThrow('verdacht veel');
    expect(db.wijzig).not.toHaveBeenCalled();
  });

  it('blijft met de back-ups erbij onder de beloofde 12 maanden', () => {
    const yml = readFileSync(resolve(__dirname, '../.github/workflows/backup.yml'), 'utf8');
    const backupDagen = Number(/retention-days: (\d+)/.exec(yml)?.[1]);
    expect(BEWAAR_DAGEN + 7 + backupDagen).toBeLessThanOrEqual(365);
  });
});

describe('firebase-beheer', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const sleutel = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const account = JSON.stringify({ client_email: 'a@b.c', private_key: sleutel });

  it('tekent de aanvraag met de sleutel van het service-account', () => {
    const [kop, inhoud, teken] = maakAanvraag('a@b.c', sleutel, NU).split('.');
    const klopt = createVerify('RSA-SHA256')
      .update(`${kop}.${inhoud}`)
      .verify(publicKey, teken!, 'base64url');
    expect(klopt).toBe(true);
    const claims = JSON.parse(Buffer.from(inhoud!, 'base64url').toString()) as { exp: number };
    expect(claims.exp).toBe(NU / 1000 + 3600);
  });

  it('leest en wijzigt met het token', async () => {
    const haal = vi.fn<typeof fetch>(url =>
      Promise.resolve(
        Response.json(url === 'https://oauth2.googleapis.com/token' ? { access_token: 'T' } : {}),
      ),
    );
    const db = await openDatabase(account, 'https://db.test/', haal);
    await db.lees('');
    await db.wijzig('sessions', { A: null });
    expect(haal.mock.calls[1]?.[0]).toBe('https://db.test/.json');
    expect(haal.mock.calls[2]).toEqual([
      'https://db.test/sessions.json',
      { method: 'PATCH', body: '{"A":null}', headers: { Authorization: 'Bearer T' } },
    ]);
  });

  it('lekt de sleutel niet in een foutmelding', async () => {
    await expect(openDatabase('GEHEIM{', 'https://db.test')).rejects.toThrow(/^(?!.*GEHEIM)/);
    const weiger = () => Promise.resolve(new Response('', { status: 401 }));
    await expect(openDatabase(account, 'https://db.test', weiger)).rejects.toThrow('(401)');
  });
});
