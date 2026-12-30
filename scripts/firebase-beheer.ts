/**
 * firebase-beheer.ts: leest en wijzigt de live database met het service-account, buiten de
 * rules om. Enkel voor GitHub Actions (backup.ts en opruimen.ts), nooit voor de site.
 *
 * Zonder packages: de workflow heeft zo geen installatie nodig, en geen enkele dependency
 * komt in de buurt van de sleutel.
 */
import { createSign } from 'node:crypto';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const RECHTEN =
  'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.database';

export interface Database {
  lees: (pad: string) => Promise<unknown>;
  /** Wijzigt enkel de genoemde kinderen van `pad`. Een kind met null verdwijnt. */
  wijzig: (pad: string, kinderen: Record<string, unknown>) => Promise<void>;
}

const base64url = (waarde: object): string =>
  Buffer.from(JSON.stringify(waarde)).toString('base64url');

/** Een ondertekende aanvraag, die Google inruilt voor een token dat een uur geldt. */
export function maakAanvraag(email: string, sleutel: string, nuMs: number): string {
  const nu = Math.floor(nuMs / 1000);
  const kop = base64url({ alg: 'RS256', typ: 'JWT' });
  const inhoud = base64url({ iss: email, scope: RECHTEN, aud: TOKEN_URL, iat: nu, exp: nu + 3600 });
  const teken = createSign('RSA-SHA256').update(`${kop}.${inhoud}`).sign(sleutel, 'base64url');
  return `${kop}.${inhoud}.${teken}`;
}

function leesServiceAccount(json: string): { email: string; sleutel: string } {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    // De fout van JSON.parse toont een stuk van de tekst, en dat is hier de sleutel.
    throw new Error('FIREBASE_SERVICE_ACCOUNT is geen geldige JSON.');
  }
  const { client_email: email, private_key: sleutel } = (data ?? {}) as Record<string, unknown>;
  if (typeof email !== 'string' || typeof sleutel !== 'string')
    throw new Error('FIREBASE_SERVICE_ACCOUNT mist client_email of private_key.');
  return { email, sleutel };
}

export async function openDatabase(
  serviceAccount: string,
  databaseUrl: string,
  haal: typeof fetch = fetch,
): Promise<Database> {
  const { email, sleutel } = leesServiceAccount(serviceAccount);
  const antwoord = await haal(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: maakAanvraag(email, sleutel, Date.now()),
    }),
  });
  if (!antwoord.ok) throw new Error(`Inloggen bij Google mislukt (${antwoord.status}).`);
  const { access_token: token } = (await antwoord.json()) as { access_token?: string };
  if (!token) throw new Error('Google gaf geen token terug.');

  const basis = databaseUrl.replace(/\/+$/, '');
  const vraag = async (pad: string, opties: RequestInit = {}): Promise<Response> => {
    const r = await haal(`${basis}/${pad}.json`, {
      ...opties,
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) throw new Error(`Firebase weigerde "${pad || '/'}" (${r.status}).`);
    return r;
  };

  return {
    lees: async pad => (await vraag(pad)).json(),
    wijzig: async (pad, kinderen) => {
      await vraag(pad, { method: 'PATCH', body: JSON.stringify(kinderen) });
    },
  };
}

/** Een verplichte omgevingsvariabele, met een duidelijke fout als ze ontbreekt. */
export function vereis(naam: string): string {
  const waarde = process.env[naam];
  if (!waarde) throw new Error(`${naam} ontbreekt. Staat het als secret in GitHub?`);
  return waarde;
}
