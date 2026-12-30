/**
 * kamer14-rapport.ts: het gezamenlijke eindrapport van Kamer 14 in Firebase
 * (sessions/<code>/rapport).
 */
import { get, increment, onValue, ref, serverTimestamp, set, update } from 'firebase/database';
import { authReady } from '../../../shared/js/auth.ts';
import { db } from '../../../shared/js/firebase-config.ts';
import { isGeweigerd, schrijf } from '../../../shared/js/verbinding.ts';
import { leesVorm, type Vorm } from '../../../shared/js/vorm.ts';

export interface RapportInhoud {
  bestemming: string;
  wie: string;
  vervoer: string;
  tijdstip: string;
  /** Vrije conclusie of keuze van de spelers (alles, morgen, niets). */
  conclusie?: string;
}

interface RapportData {
  ingediend?: boolean;
  inhoud?: Partial<RapportInhoud>;
  tijdstip?: number;
  /** Aantal foute rapporten in deze sessie (alle spelers samen). */
  fouten?: number;
  /** Per poging (1, 2) welke vragen fout waren, bv. "tijdstip,wie". */
  foutVelden?: Record<string, string>;
  /** Het gezamenlijke rapport terwijl de spelers het invullen. */
  concept?: Partial<Record<keyof RapportInhoud, string>>;
}

const RAPPORT: Vorm = {
  velden: {
    ingediend: 'boolean',
    inhoud: { elk: 'string' },
    tijdstip: 'number',
    fouten: 'number',
    foutVelden: { elk: 'string' },
    concept: { elk: 'string' },
  },
};

// Rapport indienen
export async function diendRapportIn(sessieCode: string, inhoud: RapportInhoud): Promise<void> {
  await authReady;
  const rapportRef = ref(db, `sessions/${sessieCode}/rapport`);
  await schrijf(
    'diendRapportIn',
    update(rapportRef, {
      ingediend: true,
      inhoud: inhoud,
      tijdstip: serverTimestamp(),
    }),
  );
}

/**
 * registreerFoutRapport: telt een fout rapport voor de hele sessie
 * (rapport/fouten, +1 op de server) en geeft het nieuwe totaal terug. Zo delen
 * beide spelers dezelfde pogingen en hetzelfde einde. Staat de teller al op
 * het maximum, dan weigeren de rules de +1; we lezen dan gewoon de stand.
 * Gooit bij een verbindingsfout, zodat einde.ts kan terugvallen op de lokale
 * teller.
 */
export async function registreerFoutRapport(sessieCode: string): Promise<number> {
  await authReady;
  const foutenRef = ref(db, `sessions/${sessieCode}/rapport/fouten`);
  try {
    await set(foutenRef, increment(1));
  } catch (err) {
    if (!isGeweigerd(err)) throw err;
  }
  const snap = await get(foutenRef);
  const waarde: unknown = snap.val();
  return typeof waarde === 'number' ? waarde : 0;
}

/**
 * bewaarFoutVelden: welke vragen fout waren bij poging `poging`
 * (1 of 2). Enkel veldnamen, nooit wat er ingevuld werd. Zo ziet de andere
 * speler welke vragen An aanduidde, en het host-paneel waar groepen
 * vastlopen. Mislukt dit, dan loopt het spel gewoon verder.
 */
export async function bewaarFoutVelden(
  sessieCode: string,
  poging: number,
  velden: string[],
): Promise<void> {
  if (poging < 1 || poging > 2 || velden.length === 0) return;
  await authReady;
  const veldRef = ref(db, `sessions/${sessieCode}/rapport/foutVelden/${poging}`);
  await set(veldRef, velden.join(',')).catch((err: unknown) => {
    if (!isGeweigerd(err)) throw err;
  });
}

/**
 * zetConcept: één veld van het gezamenlijke rapport, live gedeeld
 * met de andere speler. Na indienen of na "Vermist" weigeren de rules dat;
 * dat negeren we, want dan is het rapport toch voorbij.
 */
export async function zetConcept(
  sessieCode: string,
  veld: keyof RapportInhoud,
  waarde: string,
): Promise<void> {
  await authReady;
  const veldRef = ref(db, `sessions/${sessieCode}/rapport/concept/${veld}`);
  await set(veldRef, waarde.slice(0, 60)).catch((err: unknown) => {
    if (!isGeweigerd(err)) throw err;
  });
}

/** Aantal foute rapporten van deze sessie, 0 als er nog geen zijn. */
export async function haalFoutRapporten(sessieCode: string): Promise<number> {
  const snap = await get(ref(db, `sessions/${sessieCode}/rapport/fouten`));
  const waarde: unknown = snap.val();
  return typeof waarde === 'number' ? waarde : 0;
}

// Luisteren naar rapport (voor briefkaart reveal)
// Geeft de unsubscribe-functie terug
export function luisterNaarRapport(
  sessieCode: string,
  callback: (rapport: RapportData) => void,
): () => void {
  const rapportRef = ref(db, `sessions/${sessieCode}/rapport`);
  return onValue(rapportRef, snapshot => {
    callback(leesVorm<RapportData>(snapshot.val(), RAPPORT) ?? {});
  });
}
