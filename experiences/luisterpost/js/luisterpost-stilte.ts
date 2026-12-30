/**
 * luisterpost-stilte.ts: wat er tijdens een stilte op tafel ligt: de seinkaart, de uitgangen
 * (P3) en de tekens (P7). Het scherm met de lamp zelf staat in luisterpost-lampscherm.ts.
 */
import { registreerPoging } from '../../../shared/js/speldata.ts';
import { serverNu } from '../../../shared/js/timer.ts';
import { fouteDelen } from './luisterpost-antwoord.ts';
import { knop, maak, maakReeks, svg, zetTekst } from './luisterpost-dom.ts';
import { soldaat, teken } from './luisterpost-figuren.ts';
import { stempel } from './luisterpost-geluid.ts';
import { BLADEN, GEZIEN, TEKENS } from './luisterpost-inhoud.ts';
import {
  DEUREN,
  EXTRA_PRAAT_MS,
  FASE,
  POST_NAMEN,
  STEMPEL_POGINGEN,
  allePosten,
  schakelVan,
  soldatenBij,
  stilteStand,
  vrijeDeur,
  type Post,
} from './luisterpost-regels.ts';
import { zetTijd } from './luisterpost-sessie.ts';
import { losOp, spel, veld, zet, type Deel } from './luisterpost-spel.ts';

const SEINEN: [string, string][] = [
  ['LKL', 'Ben je daar? Ja, zend maar.'],
  ['KKK', 'Een cijfer: 3 keer kort is 3'],
  ['L', 'Begrepen'],
  ['LL', 'Opnieuw, ik ben niet mee'],
];

export function seinkaart(): HTMLElement {
  return maak(
    'div',
    { class: 'kaart' },
    maak('h2', {}, 'Seinkaart'),
    maak('ul', {}, ...SEINEN.map(([r, uitleg]) => maak('li', {}, maakReeks(r), uitleg))),
  );
}

/** Mag de groep even praten? In P7 ook een volle minuut na te veel fouten. */
export function praatStand(): { praten: boolean; nogMs: number } {
  if (spel.fase.nr === FASE.STEMPELS) {
    const extra = EXTRA_PRAAT_MS - (serverNu() - (spel.tijd['praat'] ?? 0));
    if (extra > 0) return { praten: true, nogMs: extra };
  }
  return stilteStand(serverNu() - spel.fase.start);
}

/** De vier uitgangen van de pastorie. */
export function uitgangen(stilte: boolean): HTMLElement {
  const eerste = spel.keten[0] === spel.ik;
  const laatste = spel.keten.at(-1) === schakelVan(spel.keten, spel.ik);
  const bewaakt = stilte && eerste ? soldatenBij(vrijeDeur(spel.code)) : [];
  return maak(
    'ol',
    { class: 'uitgangen', 'aria-label': 'Uitgangen van de pastorie' },
    ...DEUREN.map((naam, i) => {
      const nr = i + 1;
      const cijfer = maak('b', {}, String(nr));
      if (stilte && laatste) {
        const k = knop('', () => {
          void zetTijd(spel.code, 'deur');
          zet('deur', String(nr));
          zet('deur-poging', String(Number(veld('deur-poging') || 0) + 1));
          if (nr !== vrijeDeur(spel.code))
            void registreerPoging(spel.code, 'p3', 'fout', `uitgang ${nr}`);
        });
        k.dataset.deur = String(nr);
        k.append(cijfer, naam);
        return maak('li', {}, k);
      }
      return maak(
        'li',
        {},
        cijfer,
        naam,
        bewaakt.includes(nr) &&
          maak(
            'span',
            { class: 'soldaten' },
            svg('svg', { viewBox: '-20 -62 40 80', 'aria-hidden': 'true' }, soldaat(0, 0)),
            'soldaten',
          ),
      );
    }),
  );
}

/** Het blad met de zes tekens, genummerd zoals het er bij deze post op staat. */
export function tekenblad(post: Post): HTMLElement {
  return maak(
    'ol',
    { class: 'tekenblad', 'aria-label': `Blad van ${POST_NAMEN[post].toLowerCase()}` },
    ...BLADEN[post].map((t, i) => maak('li', {}, maak('b', {}, String(i + 1)), teken(t), t)),
  );
}

function stempelbord(): Deel {
  const posten = allePosten(spel.keten);
  const rijen = posten.map(p => {
    const el = maak(
      'select',
      { id: `stempel-${p}`, 'data-stempel': p },
      maak('option', { value: '' }, 'kies'),
      ...[...TEKENS].sort().map(t => maak('option', { value: t }, t)),
    );
    el.addEventListener('change', () => zet(`p7-${p}`, el.value || null));
    return { p, el };
  });
  const uitslag = maak('p', { class: 'uitslag', role: 'status' });
  const k = knop(
    'Stempel',
    () => {
      const delen = Object.fromEntries(posten.map(p => [p, veld(`p7-${p}`)]));
      if (Object.values(delen).some(w => !w)) {
        zetTekst(uitslag, 'Elke post heeft een teken nodig.');
        return;
      }
      stempel();
      const fout = fouteDelen('p7', delen);
      if (fout.length === 0) return losOp('p7');
      const pogingen = Number(veld('p7-poging') || 0) + 1;
      zet('p7-poging', String(pogingen));
      zet('p7-juist', String(posten.length - fout.length));
      void registreerPoging(spel.code, 'p7', 'fout', `${posten.length - fout.length} juist`);
      if (pogingen % STEMPEL_POGINGEN === 0) void zetTijd(spel.code, 'praat');
    },
    'hoofd',
  );
  k.id = 'btn-stempel';
  return {
    el: maak(
      'div',
      { class: 'stempels' },
      maak('h2', {}, 'Welke post zag welk teken?'),
      ...rijen.map(({ p, el }) =>
        maak('div', { class: 'veld' }, maak('label', { for: el.id }, POST_NAMEN[p]), el),
      ),
      uitslag,
      k,
    ),
    ververs: () => {
      for (const { p, el } of rijen) if (el.value !== veld(`p7-${p}`)) el.value = veld(`p7-${p}`);
      if (veld('p7-juist'))
        zetTekst(uitslag, `${veld('p7-juist')} van de ${posten.length} stempels staan juist.`);
    },
  };
}

/** P7: het teken dat jij zag, en in het seinhuis het bord om alles te stempelen. */
export function p7Vak(): Deel {
  const mijn = spel.mijn.filter(p => schakelVan(spel.keten, p) === schakelVan(spel.keten, spel.ik));
  const bordDeel = mijn.includes('seinhuis') ? stempelbord() : null;
  return {
    el: maak(
      'div',
      { class: 'gezien' },
      ...mijn.map(p =>
        maak(
          'div',
          { class: 'gezien-teken' },
          teken(GEZIEN[p]),
          maak(
            'span',
            {},
            `${mijn.length > 1 ? POST_NAMEN[p] : 'Jij'} ${mijn.length > 1 ? 'ziet' : 'zag'}: `,
            maak('strong', {}, GEZIEN[p]),
          ),
        ),
      ),
      ...(bordDeel ? [bordDeel.el] : []),
      ...mijn.map(p => tekenblad(p)),
    ),
    ververs: () => bordDeel?.ververs?.(),
  };
}
