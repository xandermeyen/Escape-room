/**
 * kamer14-puzzels.ts: de sloten en de bladzijde nakijken, en het resultaat bewaren.
 * De antwoorden staan enkel als hash in kamer14-config.ts.
 */
import type { Hulp } from '../../../shared/js/hulp.ts';
import { puzzelVoltooid } from '../../../shared/js/session.ts';
import { registreerOpgelost, registreerPoging } from '../../../shared/js/speldata.ts';
import { controleerAntwoordHash } from '../../../shared/js/utils.ts';
import { speelFout, speelKlik } from './audio.ts';
import { initBladzijde } from './bladzijde.ts';
import {
  KAMER14_ANTWOORD_HASHES,
  KAMER14_ANTWOORD_REGELS,
  KAMER14_SLOT_PUZZELS,
} from './kamer14-config.ts';
import type { Kamer14Rol } from './kamer14-hulp.ts';
import { initSloten } from './sloten.ts';

export interface PuzzelContext {
  sessie: string;
  rol: Kamer14Rol;
  /** Hoe de andere speler heet, bv. "Speler B". */
  naamAnder: string;
  hulp: Hulp;
}

/** Zo lang schudt een slot na een fout antwoord (zie .schud in kamer14.css). */
const SCHUD_MS = 500;

const knopVan = (puzzel: string) =>
  document.getElementById(`btn-${puzzel}`) as HTMLButtonElement | null;

/** Bewaart een opgeloste puzzel. Lukt dat niet, dan mag de speler het opnieuw proberen. */
async function bewaarOplossing(
  sessie: string,
  puzzel: string,
  knop: HTMLButtonElement,
): Promise<void> {
  if (await puzzelVoltooid(sessie, Number(puzzel.slice(1)))) {
    void registreerOpgelost(sessie, puzzel);
    return;
  }
  knop.disabled = false;
  const feedback = document.getElementById(`feedback-${puzzel}`);
  if (!feedback) return;
  feedback.className = 'puzzel-feedback fout';
  feedback.textContent = 'Juist, maar opslaan mislukte. Probeer het opnieuw.';
}

function schud(knop: HTMLElement): void {
  const paneel = knop.closest('.slot-paneel');
  paneel?.classList.add('schud');
  setTimeout(() => paneel?.classList.remove('schud'), SCHUD_MS);
}

function koppelSlot(puzzel: string, { sessie, naamAnder, hulp }: PuzzelContext): void {
  const knop = knopVan(puzzel);
  if (!knop) return; // dit slot staat bij de andere speler
  const invoer = document.getElementById(`input-${puzzel}`) as HTMLInputElement | null;
  knop.addEventListener('click', () => {
    void controleerAntwoordHash({
      puzzelNr: puzzel,
      inputId: `input-${puzzel}`,
      feedbackId: `feedback-${puzzel}`,
      btnId: `btn-${puzzel}`,
      hashes: KAMER14_ANTWOORD_HASHES,
      regels: KAMER14_ANTWOORD_REGELS,
      foutTekst: `Dat klopt niet. Overleg met ${naamAnder}.`,
      onJuist: () => void bewaarOplossing(sessie, puzzel, knop),
      opOordeel: oordeel => {
        hulp.poging(puzzel, oordeel);
        if (oordeel === 'juist') return;
        speelFout();
        void registreerPoging(sessie, puzzel, oordeel, invoer?.value);
        schud(knop);
      },
    });
  });
  invoer?.addEventListener('keydown', e => {
    if (e.key === 'Enter') knop.click();
  });
}

/** P6: de uitgescheurde bladzijde. */
function koppelBladzijde({ sessie, rol, hulp }: PuzzelContext): void {
  const lijst = document.getElementById('stroken-lijst');
  const knop = knopVan('p6');
  const feedback = document.getElementById('feedback-p6');
  if (!lijst || !knop || !feedback) return;
  initBladzijde({
    rol,
    lijst,
    knop,
    feedback,
    bijJuist: () => void bewaarOplossing(sessie, 'p6', knop),
    bijFout: () => {
      speelFout();
      hulp.poging('p6', 'fout');
      void registreerPoging(sessie, 'p6', 'fout');
    },
  });
}

export function koppelPuzzels(context: PuzzelContext): void {
  initSloten(speelKlik);
  KAMER14_SLOT_PUZZELS.forEach(puzzel => koppelSlot(puzzel, context));
  koppelBladzijde(context);
}
