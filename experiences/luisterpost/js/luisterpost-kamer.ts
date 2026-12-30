/** luisterpost-kamer.ts: de getekende kamer, met de voorwerpen die je kan bekijken. */
import { maak, svg, zetTekst } from './luisterpost-dom.ts';
import { bezoeker, figuur, soldaat, wijzers } from './luisterpost-figuren.ts';
import { klop } from './luisterpost-geluid.ts';
import { KAMERS, dingenVoor, kloppen, uurVan, winkelUur, type Ding } from './luisterpost-inhoud.ts';
import { FASE, PLAATSEN, type Plaats } from './luisterpost-regels.ts';
import { spel, treinNu, valStand, type Deel } from './luisterpost-spel.ts';

/** Wat je het laatst bekeek, per scène en post. */
const gekozen = new Map<string, string>();

/** Ziet deze post de plaats waar de soldaten opduiken? Met vijf kijken er twee. */
export function zietPlaats(plaats: string): boolean {
  if (spel.ik === 'zolder') {
    return spel.aantal < 5 || plaats === 'steenbakkerij' || plaats === 'hoeve';
  }
  return spel.ik === 'molen' && (plaats === 'watertoren' || plaats === 'brug');
}

/** De soldaten blijven voor het raam staan tot de groep het lek koos. */
const isValTeZien = (fase: number): boolean => fase === FASE.KLOKKEN || fase === FASE.VERTREK;

export interface KamerDeel extends Deel {
  /** Het blad met de tekst van het gekozen voorwerp. */
  detail: HTMLElement;
}

export function bouwKamer(): KamerDeel {
  const post = spel.ik;
  const fase = spel.fase.nr;
  const kamer = KAMERS[post];
  const laag = svg('svg', { viewBox: '0 0 884 510', class: 'laag', 'aria-hidden': 'true' });
  const plekken = maak('div', { class: 'plekken', 'aria-hidden': 'true' });
  const lijst = maak('div', {
    class: 'dingen',
    role: 'group',
    'aria-label': 'Voorwerpen in de kamer',
  });
  const naam = maak('strong');
  const tekst = maak('p');
  const plaatje = maak('div', { class: 'plaatje' });
  const detail = maak('div', { class: 'blad', 'aria-live': 'polite' }, naam, tekst, plaatje);
  const beeld = maak(
    'div',
    { class: 'tekening' },
    maak('img', {
      src: `/experiences/luisterpost/kamers/${post}.svg`,
      alt: kamer.alt,
      width: 884,
      height: 510,
    }),
    laag,
    plekken,
  );
  let getekend = '';

  function plekVan(ding: Ding, dingen: Ding[]): [number, number, number, number] {
    if (ding.plek) return ding.plek;
    // Bijgelegde papieren liggen naast elkaar op de tafel van deze kamer.
    const i = dingen.filter(d => !d.plek).indexOf(ding);
    return [kamer.tafel[0] + i * 74, kamer.tafel[1], 34, 26];
  }

  function teken(): void {
    const trein = treinNu();
    const soldaten = valStand().plaats;
    const staat = `${trein}/${soldaten ?? ''}`;
    if (staat === getekend) return;
    getekend = staat;
    const sleutel = `${fase}/${trein}/${post}`;
    const dingen = dingenVoor(post, fase, spel.aantal, trein);
    if (soldaten && isValTeZien(fase) && zietPlaats(soldaten)) {
      const raam = dingen.find(d => d.id === 'raam');
      if (raam) {
        raam.tekst = `Soldaten bij ${PLAATSEN[soldaten as Plaats]}. Ze zoeken iets.`;
        raam.nieuw = true;
      }
    }
    const eerste = dingen.find(d => d.nieuw) ?? dingen[0];
    const nu = dingen.find(d => d.id === gekozen.get(sleutel)) ?? eerste;

    const kies = (ding: Ding) => {
      gekozen.set(sleutel, ding.id);
      getekend = '';
      const had = document.activeElement as HTMLElement | null;
      const terug = had?.dataset?.ding;
      teken();
      if (terug) lijst.querySelector<HTMLElement>(`[data-ding="${terug}"]`)?.focus();
      if (ding.id === 'deur' && fase === FASE.KLOPPEN) klop(kloppen(spel.aantal)[post] ?? '');
    };

    const ring = plekVan(nu, dingen);
    laag.replaceChildren(
      ...(post === 'seinhuis' ? [wijzers(uurVan(fase, trein), 442, 150, 50)] : []),
      ...(post === 'wolwinkel' ? [wijzers(winkelUur(fase, trein), 365, 104, 25)] : []),
      ...(post === 'wolwinkel' && fase === FASE.KLOPPEN ? [bezoeker()] : []),
      ...dingen
        .filter(d => !d.plek)
        .map(d => {
          const [x, y] = plekVan(d, dingen);
          return svg(
            'g',
            { transform: `translate(${x} ${y}) rotate(-4)` },
            svg('rect', { x: -28, y: -19, width: 56, height: 38, fill: '#f2e8d0' }),
            ...[-9, -1, 7].map((dy, i) =>
              svg('rect', { x: -20, y: dy, width: i === 2 ? 24 : 40, height: 3, fill: '#7d6f55' }),
            ),
          );
        }),
      ...(soldaten && isValTeZien(fase) && zietPlaats(soldaten) ? soldatenBijRaam() : []),
      svg('ellipse', {
        cx: ring[0],
        cy: ring[1],
        rx: ring[2],
        ry: ring[3],
        class: 'ring',
      }),
    );
    plekken.replaceChildren(
      ...dingen.map(d => {
        const [x, y, rx, ry] = plekVan(d, dingen);
        return maak('button', {
          type: 'button',
          tabindex: -1,
          title: d.naam,
          style: `left:${((x - rx) / 884) * 100}%;top:${((y - ry) / 510) * 100}%;width:${((2 * rx) / 884) * 100}%;height:${((2 * ry) / 510) * 100}%`,
          onclick: () => kies(d),
        });
      }),
    );
    lijst.replaceChildren(
      ...dingen.map(d =>
        maak(
          'button',
          {
            type: 'button',
            class: d.nieuw ? 'knop nieuw' : 'knop',
            'data-ding': d.id,
            'aria-pressed': String(d === nu),
            onclick: () => kies(d),
          },
          d.naam,
        ),
      ),
    );
    zetTekst(naam, nu.naam);
    zetTekst(tekst, nu.tekst);
    plaatje.replaceChildren(...(nu.figuur ? [figuur(nu.figuur)] : []));
  }

  function soldatenBijRaam(): SVGElement[] {
    const [x, y] = post === 'molen' ? [150, 268] : [400, 250];
    return [0, 34, 62].map((dx, i) => soldaat(x + dx, y + (i % 2) * 5, 0.8));
  }

  teken();
  return { el: maak('div', { class: 'kamer' }, beeld, lijst), detail, ververs: teken };
}
