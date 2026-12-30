/**
 * game.ts: beschermt de spelerpagina's van Kamer 14 tegen per ongeluk weggaan.
 */

// Voorkomt dat spelers per ongeluk de game verlaten via
// terugknop, muisknop of meerdere stappen terug.
// Geeft een functie terug die de bescherming uitschakelt
// (aanroepen zodra de speler bewust naar einde.html gaat).
export function installeerNavigatieGuard(): () => void {
  let beschermd = true;

  history.pushState({ scherm: 'game' }, '');
  window.addEventListener('popstate', () => {
    if (beschermd) history.pushState({ scherm: 'game' }, '');
  });
  window.addEventListener('beforeunload', (e: BeforeUnloadEvent) => {
    if (beschermd) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  return () => {
    beschermd = false;
  };
}

// De puzzel-antwoordhashes van Kamer 14 verhuisden naar
// experiences/kamer-14/js/kamer14-config.ts — dit bestand bevat alleen
// nog logica die voor elke experience geldt.
