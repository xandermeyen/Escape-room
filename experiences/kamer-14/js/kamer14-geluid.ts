/**
 * kamer14-geluid.ts: wanneer er geluid speelt op de spelerpagina. Browsers laten geluid pas
 * toe na een klik, dus de sfeer start bij de eerste gelegenheid. De klanken zelf staan in
 * audio.ts, de teksten in berichten.ts.
 */
import {
  hervatAudio,
  speelFragment,
  speelUnlock,
  startAchtergrond,
  type FragmentId,
} from './audio.ts';
import { FRAGMENT_TEKST, SPREKER, toonGeluidsmelding, toonOndertitel } from './berichten.ts';
import type { Kamer14Rol } from './kamer14-hulp.ts';

const BRIEFING_SLEUTEL = 'kamer14-briefing-gehoord';
/** Even wachten na de klik op "Geluid aan", zodat de sfeer er al is. */
const VOOR_BRIEFING_MS = 900;

/** Speelde de briefing al in deze sessie? Onthoudt meteen dat ze nu gespeeld is. */
function hoordeBriefing(sessie: string): boolean {
  try {
    const gehoord = sessionStorage.getItem(BRIEFING_SLEUTEL) === sessie;
    sessionStorage.setItem(BRIEFING_SLEUTEL, sessie);
    return gehoord;
  } catch {
    return false; // geen opslag: de briefing speelt gewoon
  }
}

export interface SpelerGeluid {
  /** Start de sfeer als dat nog niet gebeurde. Roep aan bij elke klik die geluid mag geven. */
  zorgVoorAudio: () => void;
  speelMetOndertitel: (id: FragmentId, wacht?: number) => void;
  /** De knop "Geluid aan": de sfeer en, één keer per toestel, de briefing van An. */
  zetGeluidAan: () => void;
}

export function maakSpelerGeluid(rol: Kamer14Rol, sessie: string): SpelerGeluid {
  let isGestart = false;

  function zorgVoorAudio(): void {
    hervatAudio();
    if (isGestart) return;
    isGestart = true;
    startAchtergrond(rol);
  }

  function speelMetOndertitel(id: FragmentId, wacht?: number): void {
    zorgVoorAudio();
    speelFragment(id, {
      wacht,
      bijStart: audio => toonOndertitel(SPREKER[id], FRAGMENT_TEKST[id], audio),
      bijFout: () => toonGeluidsmelding(zetGeluidAan),
    });
  }

  function zetGeluidAan(): void {
    zorgVoorAudio();
    speelUnlock();
    if (!hoordeBriefing(sessie)) speelMetOndertitel('briefing', VOOR_BRIEFING_MS);
  }

  return { zorgVoorAudio, speelMetOndertitel, zetGeluidAan };
}
