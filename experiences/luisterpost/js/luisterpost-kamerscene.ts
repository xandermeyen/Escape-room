/**
 * luisterpost-kamerscene.ts: de twee schermen die in meer dan één scène terugkomen:
 * je kamer met een werkvak ernaast, en afspreken voor een stilte.
 */
import { knop, maak, zetTekst } from './luisterpost-dom.ts';
import { KOPPEN } from './luisterpost-inhoud.ts';
import { bouwKamer } from './luisterpost-kamer.ts';
import { schakelVan, type Post } from './luisterpost-regels.ts';
import { spel, veld, verder, zet, type Deel } from './luisterpost-spel.ts';
import { seinkaart } from './luisterpost-stilte.ts';

/** Zo lang wacht je op de rest voor je alleen verder kan. */
const START_ZONDER_REST_MS = 20_000;

/** Kijkt dit toestel naar het bord of naar de kamer? Blijft staan als je van post wisselt. */
let toonBord = false;

const wiesZegt = (tekst: string | undefined) =>
  tekst && maak('p', { class: 'wies' }, maak('strong', {}, 'Tante Wies'), tekst);

export interface KamerOnderdelen {
  /** Wat de groep hier invult of kiest. */
  werk?: () => Deel;
  /** Het gedeelde bord, op een tabblad naast de kamer. */
  bord?: () => Deel;
}

/** Je kamer om te verkennen, met de opdracht en het werk van deze scène ernaast. */
export function bouwKamerScene(hints: Deel, onderdelen: KamerOnderdelen = {}): Deel {
  const kop = KOPPEN[spel.fase.nr];
  const kamer = bouwKamer();
  const werk = onderdelen.werk?.();
  const bord = onderdelen.bord?.();
  const knopKamer = knop('Kamer', () => kiesTab(false));
  const knopBord = knop('Bord', () => kiesTab(true));

  function kiesTab(naarBord: boolean): void {
    toonBord = naarBord;
    ververs();
  }

  function ververs(): void {
    kamer.ververs?.();
    werk?.ververs?.();
    hints.ververs?.();
    if (!bord) return;
    bord.ververs?.();
    kamer.el.hidden = toonBord;
    bord.el.hidden = !toonBord;
    knopKamer.setAttribute('aria-pressed', String(!toonBord));
    knopBord.setAttribute('aria-pressed', String(toonBord));
  }

  return {
    el: maak(
      'section',
      { class: 'speelveld' },
      maak(
        'div',
        { class: 'hoofd' },
        bord &&
          maak(
            'div',
            { class: 'tabs', role: 'group', 'aria-label': 'Wissel' },
            knopKamer,
            knopBord,
          ),
        kamer.el,
        bord?.el,
        wiesZegt(kop?.wies),
      ),
      maak(
        'aside',
        {},
        maak('h1', {}, kop?.titel ?? ''),
        maak('p', { class: 'uitleg' }, kop?.uitleg ?? ''),
        kamer.detail,
        maak('div', { class: 'werkvak' }, werk?.el),
        hints.el,
      ),
    ),
    ververs,
  };
}

/** Afspreken voor een stilte, met `blad` erbij. Pas verder als iedereen klaar is. */
export function bouwAfspraak(hints: Deel, blad: HTMLElement): Deel {
  const { nr } = spel.fase;
  const kop = KOPPEN[nr];
  const klaarVeld = (p: Post) => `klaar-${nr}-${p}`;
  const isKlaarMet = (p: Post) => veld(klaarVeld(p)) === '1';
  const ik = schakelVan(spel.keten, spel.ik);
  const status = maak('p', { role: 'status', class: 'zacht' });
  let klaarSinds = 0;
  const klaarKnop = knop(
    'Wij zijn klaar',
    () => {
      if (isKlaarMet(ik)) return verder();
      klaarSinds = Date.now();
      zet(klaarVeld(ik), '1');
    },
    'hoofd',
  );
  klaarKnop.id = 'btn-klaar';

  function knopTekst(magAlleen: boolean): string {
    if (magAlleen) return 'Start zonder de rest';
    return isKlaarMet(ik) ? 'Wachten op de rest' : 'Ik ben klaar';
  }

  return {
    el: maak(
      'section',
      { class: 'midden' },
      maak('h1', {}, kop?.titel ?? ''),
      maak('p', {}, kop?.uitleg ?? ''),
      blad,
      wiesZegt(kop?.wies),
      seinkaart(),
      maak('div', { class: 'knoppen' }, klaarKnop),
      status,
      hints.el,
    ),
    ververs: () => {
      hints.ververs?.();
      const aantalKlaar = spel.keten.filter(isKlaarMet).length;
      const magAlleen = isKlaarMet(ik) && Date.now() - klaarSinds > START_ZONDER_REST_MS;
      klaarKnop.disabled = isKlaarMet(ik) && !magAlleen;
      zetTekst(klaarKnop, knopTekst(magAlleen));
      zetTekst(
        status,
        `${aantalKlaar} van de ${spel.keten.length} zijn klaar. Daarna mag niemand nog praten.`,
      );
      if (aantalKlaar >= spel.keten.length) verder();
    },
  };
}
