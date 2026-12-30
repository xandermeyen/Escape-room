/**
 * tijd-voorbij.ts (gedeeld) — sluit de sessie zodra de tijd om is.
 * De logica was identiek voor kamer-14 en D.U.A.; nu staat ze hier één keer.
 *
 * Een ?sessie= in de URL is geen bewijs dat de tijd om is: wie de code kent
 * mag daarmee geen oplossingen zien of andermans sessie sluiten. We controleren
 * daarom eerst of de klok echt verlopen is (of de sessie al gesloten werd).
 */
import './sentry.ts';
import { db } from './firebase-config.ts';
import { ref, get } from 'firebase/database';
import { authReady } from './auth.ts';
import { sluitSessie } from './session.ts';
import { meetSpel } from './meet.ts';
import { TIJDSLIMIET_MS, koppelServerTijd, serverNu } from './timer.ts';
import { leesSessieData, type SessieData } from './sessiedata.ts';

export type SessieEinde = 'verlopen' | 'gesloten' | 'bezig' | 'onbekend';

/** Speling voor klokverschillen tussen het moment van redirecten en nu. */
const TOLERANTIE_MS = 5000;

/** D.U.A. kort de speeltijd in met een tijdstraf. */
interface SessieMetStraf extends SessieData {
  dua?: { meta?: { strafMs?: number } };
}

/**
 * Bepaalt of een sessie echt afgelopen is:
 *  - 'gesloten': al inactief (host, of de spelers rondden af);
 *  - 'verlopen': 60 min min de opgebouwde tijdstraf is voorbij (zoals de klok in het spel);
 *  - 'bezig': de klok loopt nog;
 *  - 'onbekend': de sessie bestaat niet.
 */
export async function beoordeelSessieEinde(sessie: string): Promise<SessieEinde> {
  await authReady;
  await koppelServerTijd();
  const snap = await get(ref(db, `sessions/${sessie}`));
  const data = leesSessieData<SessieMetStraf>(snap.val());
  if (!data) return 'onbekend';
  if (data.actief === false) return 'gesloten';
  if (data.timerGestart === undefined) return 'bezig';
  const straf = data.dua?.meta?.strafMs ?? 0;
  // Een tijdstraf maakt de speeltijd korter, net als op de klok (dua-ui.ts) en het eindscherm.
  const einde = data.timerGestart + TIJDSLIMIET_MS - straf;
  return serverNu() >= einde - TOLERANTIE_MS ? 'verlopen' : 'bezig';
}

/**
 * Leest ?sessie= uit de URL en deactiveert die sessie, maar alleen als de tijd
 * echt om is. Geeft true als de oplossing getoond mag worden (verlopen of al
 * gesloten). Faalt stil met log.
 */
export async function sluitSessieUitUrl(): Promise<boolean> {
  const sessie = new URLSearchParams(window.location.search).get('sessie');
  if (!sessie) return false;
  try {
    const einde = await beoordeelSessieEinde(sessie);
    if (einde === 'verlopen') {
      meetSpel('game_fail', sessie, { reden: 'tijd' });
      await sluitSessie(sessie).catch((err: unknown) => {
        console.error('Sessie sluiten mislukt:', err);
      });
    }
    return einde === 'verlopen' || einde === 'gesloten';
  } catch (err) {
    console.error('Sessie controleren mislukt:', err);
    return false;
  }
}
