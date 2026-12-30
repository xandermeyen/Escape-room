/** luisterpost-hintblok.ts: de hintknoppen onder een scène. De teksten staan in luisterpost-hints.ts. */
import { registreerHint } from '../../../shared/js/speldata.ts';
import { knop, maak, zetTekst } from './luisterpost-dom.ts';
import { hintsVan } from './luisterpost-hints.ts';
import { spel, veld, zet, type Deel } from './luisterpost-spel.ts';

export interface HintKnop {
  puzzel: string;
  /** Waar de hint over gaat, als een scène er meer dan een heeft: "voor het bord". */
  naam?: string;
}

/** De hintknoppen van een scène. Een geopende hint ziet de hele groep. */
export function bouwHints(knoppen: readonly HintKnop[]): Deel {
  const blokken = knoppen.map(({ puzzel, naam = '' }) => {
    const lijst = maak('ol', { class: 'hintlijst' });
    const k = knop('', () => {
      const stap = Math.min(3, Number(veld(`hint-${puzzel}`) || 0) + 1);
      zet(`hint-${puzzel}`, String(stap));
      void registreerHint(spel.code, puzzel, 'groep', stap);
    });
    k.dataset.hint = puzzel;
    return { puzzel, naam, lijst, k, el: maak('div', { class: 'hint' }, lijst, k) };
  });
  return {
    el: maak('div', { class: 'hints' }, ...blokken.map(b => b.el)),
    ververs: () => {
      for (const { puzzel, naam, lijst, k } of blokken) {
        const stap = Number(veld(`hint-${puzzel}`) || 0);
        while (lijst.children.length < stap)
          lijst.append(maak('li', {}, hintsVan(puzzel, spel.aantal)[lijst.children.length]));
        k.hidden = stap >= 3;
        zetTekst(
          k,
          `${stap === 2 ? 'Toon de oplossing' : 'Toon een hint'}${naam ? ` ${naam}` : ''} (${stap + 1} van 3)`,
        );
      }
    },
  };
}
