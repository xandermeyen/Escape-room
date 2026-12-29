/**
 * luisterpost-figuren.ts: de kleine tekeningen in het spel, opgebouwd als SVG.
 * Elke tekening heeft een beschrijving voor wie ze niet ziet.
 */
import { svg } from './luisterpost-dom.ts';
import type { Teken } from './luisterpost-inhoud.ts';

export type FiguurId =
  | 'richting-west'
  | 'richting-oost'
  | 'wagon-gesloten'
  | 'wagon-zeil'
  | 'wagon-rijtuig'
  | `lantaarns-${number}-${number}`
  | 'wagenblad'
  | 'sjaal'
  | 'kleuren';

const INKT = '#1d1a14';
const NACHT = '#0d1626';
const LICHT = '#f6b73c';

const r = (x: number, y: number, w: number, h: number, fill: string, extra = {}) =>
  svg('rect', { x, y, width: w, height: h, fill, ...extra });
const c = (cx: number, cy: number, straal: number, fill: string) =>
  svg('circle', { cx, cy, r: straal, fill });
const p = (d: string, fill: string, extra = {}) => svg('path', { d, fill, ...extra });
const t = (x: number, y: number, tekst: string, extra = {}) =>
  svg(
    'text',
    {
      x,
      y,
      'font-size': 15,
      fill: INKT,
      'font-family': 'Atkinson Hyperlegible, sans-serif',
      ...extra,
    },
    tekst,
  );
const groep = (x: number, y: number, ...k: SVGElement[]) =>
  svg('g', { transform: `translate(${x} ${y})` }, ...k);
const beeld = (b: number, h: number, label: string, ...k: SVGElement[]) =>
  svg('svg', { viewBox: `0 0 ${b} ${h}`, role: 'img', 'aria-label': label, class: 'figuur' }, ...k);

type Vorm = 'gesloten' | 'plat' | 'zeil' | 'rijtuig';

/** Eén wagon van 84 breed, wielen op y = 50. */
function wagon(vorm: Vorm, kleur: string, detail: string): SVGElement {
  const wielen = [c(18, 50, 7, kleur), c(66, 50, 7, kleur)];
  if (vorm === 'gesloten')
    return svg('g', {}, ...wielen, r(2, 4, 80, 40, kleur), r(32, 9, 20, 31, detail));
  if (vorm === 'rijtuig')
    return svg(
      'g',
      {},
      ...wielen,
      p('M2 44 V14 Q42 2 82 14 V44Z', kleur),
      ...[10, 26, 50, 66].map(x => r(x, 20, 9, 11, detail)),
      r(39, -4, 6, 18, detail),
      r(33, 2, 18, 6, detail),
    );
  return svg(
    'g',
    {},
    ...wielen,
    r(0, 36, 84, 8, kleur),
    ...(vorm === 'zeil'
      ? [p('M10 36 C14 12 28 8 42 14 L74 2 L78 9 L56 22 C66 25 72 30 74 36Z', detail)]
      : []),
  );
}

const VORM_LABEL: Record<Vorm, string> = {
  gesloten: 'hoge, dichte wagons zonder ramen',
  plat: 'lage, platte wagons zonder iets erop',
  zeil: 'lage, platte wagons met iets onder een zeil, een bult en een lange buis',
  rijtuig: 'rijtuigen met ramen en een kruis op het dak',
};

function wagonsInDeVerte(vorm: Vorm): SVGElement {
  return beeld(
    320,
    110,
    `In de verte: ${VORM_LABEL[vorm]}`,
    r(0, 0, 320, 110, NACHT),
    p('M0 70 C90 52 200 66 320 54 V110 H0Z', '#16233a'),
    ...[-20, 72, 164, 256].map(x =>
      groep(x, 34, wagon(vorm, '#7485a3', vorm === 'zeil' ? '#a3b2cc' : NACHT)),
    ),
    r(0, 92, 320, 3, '#7f8fae'),
  );
}

function lantaarns(aantal: number, rest: number): SVGElement {
  // Elke lantaarn staat op de tiende wagon; wat ertussen rijdt, zie je niet.
  const breed = 320;
  const per = 5;
  const rijen = Math.ceil(rest / per);
  const hoogte = 96 + rijen * 52;
  const stap = breed / (aantal + 1);
  return beeld(
    breed,
    hoogte,
    `${aantal === 1 ? 'Eén wagon' : `${aantal} wagons`} met een lantaarn. Na de laatste lantaarn ${rest ? `nog ${rest} wagons` : 'komt er niets meer'}.`,
    r(0, 0, breed, hoogte, '#04070d'),
    ...Array.from({ length: aantal }, (_, i) => {
      const x = stap * (i + 1);
      return svg(
        'g',
        { class: 'lantaarn', style: `animation-delay:${i * 0.7}s` },
        svg('circle', { cx: x, cy: 44, r: 30, fill: LICHT, opacity: 0.22 }),
        c(x, 44, 9, LICHT),
        r(x - 24, 60, 48, 5, '#5b6882'),
      );
    }),
    ...(rest
      ? [t(breed / 2, 90, 'na de laatste lantaarn', { fill: '#b4bdcc', 'text-anchor': 'middle' })]
      : [t(breed / 2, 90, 'daarna niets meer', { fill: '#b4bdcc', 'text-anchor': 'middle' })]),
    ...Array.from({ length: rest }, (_, i) =>
      svg(
        'g',
        {
          transform: `translate(${10 + (i % per) * 62} ${102 + Math.floor(i / per) * 52}) scale(0.62)`,
        },
        r(2, 4, 80, 40, '#7485a3'),
        c(18, 50, 7, '#7485a3'),
        c(66, 50, 7, '#7485a3'),
      ),
    ),
  );
}

function richting(west: boolean): SVGElement {
  // De locomotief is getekend naar links; naar het oosten spiegelen we hem.
  const trein = svg(
    'g',
    west ? {} : { transform: 'translate(320 0) scale(-1 1)' },
    p('M30 78 V50 H60 V32 H76 V50 H128 V24 H172 V78Z', '#a3b2cc'),
    p('M18 80 L30 64 V80Z', '#a3b2cc'),
    r(138, 32, 22, 16, LICHT),
    ...[46, 74, 102].map(x => c(x, 82, 9, '#a3b2cc')),
    c(152, 80, 11, '#a3b2cc'),
    r(184, 50, 56, 26, '#7485a3'),
    r(250, 50, 56, 26, '#7485a3'),
    ...[196, 228, 262, 294].map(x => c(x, 82, 6, '#7485a3')),
    c(66, 20, 9, '#5a6a86'),
    c(84, 12, 11, '#5a6a86'),
  );
  return beeld(
    320,
    130,
    `De locomotief rijdt naar ${west ? 'links, het westen' : 'rechts, het oosten'}.`,
    r(0, 0, 320, 130, NACHT),
    trein,
    r(0, 92, 320, 3, '#7f8fae'),
    t(12, 118, 'west', { fill: '#ece4d3' }),
    t(308, 118, 'oost', { fill: '#ece4d3', 'text-anchor': 'end' }),
  );
}

function wagenblad(): SVGElement {
  const rijen: [Vorm, string][] = [
    ['gesloten', 'gesloten wagon'],
    ['plat', 'platte wagon, leeg'],
    ['zeil', 'platte wagon, kanonnen'],
    ['rijtuig', 'gewonden'],
  ];
  return beeld(
    320,
    280,
    `Blad met wagons. ${rijen.map(([v, naam]) => `${naam}: ${VORM_LABEL[v]}`).join('. ')}.`,
    ...rijen.flatMap(([v, naam], i) => [
      groep(8, 8 + i * 68, wagon(v, INKT, '#cdbb95')),
      t(112, 40 + i * 68, naam, { 'font-size': 17 }),
    ]),
  );
}

/** De sjaal: vier banden met ribbels (strepen) en gaatjes. */
const BANDEN: [kleur: string, naam: string, ribbels: number, gaatjes: number][] = [
  ['#8d8f94', 'grijs', 3, 0],
  ['#26231f', 'zwart', 1, 2],
  ['#a8443a', 'rood', 1, 0],
  ['#8d8f94', 'grijs', 2, 8],
];

function sjaal(): SVGElement {
  return beeld(
    320,
    300,
    `Een sjaal met vier banden. ${BANDEN.map(([, naam, rib, gat], i) => `Band ${i + 1}, ${naam}: ${rib} ribbels en ${gat} gaatjes`).join('. ')}.`,
    ...BANDEN.flatMap(([kleur, , ribbels, gaatjes], i) => {
      const y = 4 + i * 70;
      return [
        r(20, y, 280, 68, kleur),
        ...Array.from({ length: ribbels }, (_, n) =>
          r(20, y + 8 + n * 11, 280, 5, i === 1 ? '#8d8f94' : '#f2e8d0'),
        ),
        ...Array.from({ length: gaatjes }, (_, n) => c(48 + n * 32, y + 54, 7, '#e7d9bb')),
      ];
    }),
    ...Array.from({ length: 14 }, (_, i) => r(24 + i * 20.5, 284, 4, 14, '#8d8f94')),
  );
}

function kleuren(): SVGElement {
  const rijen: [string, string][] = [
    ['#8d8f94', 'grijs: gesloten'],
    ['#26231f', 'zwart: geladen'],
    ['#fbf7ec', 'wit: leeg'],
    ['#a8443a', 'rood: gewonden'],
  ];
  return beeld(
    320,
    184,
    rijen.map(([, naam]) => naam).join(', '),
    ...rijen.flatMap(([kleur, naam], i) => [
      c(30, 26 + i * 44, 17, kleur),
      svg('circle', {
        cx: 30,
        cy: 26 + i * 44,
        r: 17,
        fill: 'none',
        stroke: INKT,
        'stroke-width': 1.5,
      }),
      t(62, 32 + i * 44, naam, { 'font-size': 18 }),
    ]),
  );
}

export function figuur(id: FiguurId): SVGElement {
  if (id.startsWith('lantaarns-')) {
    const [, aantal, rest] = id.split('-').map(Number);
    return lantaarns(aantal, rest);
  }
  switch (id) {
    case 'richting-west':
      return richting(true);
    case 'richting-oost':
      return richting(false);
    case 'wagon-gesloten':
      return wagonsInDeVerte('gesloten');
    case 'wagon-zeil':
      return wagonsInDeVerte('zeil');
    case 'wagon-rijtuig':
      return wagonsInDeVerte('rijtuig');
    case 'sjaal':
      return sjaal();
    case 'kleuren':
      return kleuren();
    default:
      return wagenblad();
  }
}

// ── De tekens van P7 ──
const TEKENING: Record<Teken, () => SVGElement[]> = {
  ster: () => [
    p('M30 4 L38 22 L57 24 L43 37 L47 56 L30 46 L13 56 L17 37 L3 24 L22 22Z', 'currentColor'),
  ],
  wiel: () => [
    svg('circle', {
      cx: 30,
      cy: 30,
      r: 24,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 6,
    }),
    svg('path', {
      d: 'M30 8 V52 M8 30 H52 M14 14 L46 46 M46 14 L14 46',
      stroke: 'currentColor',
      'stroke-width': 3.5,
    }),
  ],
  sleutel: () => [
    svg('circle', {
      cx: 17,
      cy: 30,
      r: 11,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 6,
    }),
    p('M28 27 H57 V41 H51 V33 H46 V39 H40 V33 H28Z', 'currentColor'),
  ],
  gans: () => [
    p(
      'M18 10 C10 8 8 16 2 18 L14 20 C16 28 10 34 14 44 C18 54 40 56 50 46 C54 42 57 34 57 26 C46 36 34 30 26 34 C22 28 28 14 18 10Z',
      'currentColor',
    ),
    p('M26 52 V59 M36 53 V59', 'none', { stroke: 'currentColor', 'stroke-width': 4 }),
  ],
  toren: () => [
    p(
      'M14 58 V24 H9 V8 H17 V14 H26 V8 H34 V14 H43 V8 H51 V24 H46 V58 H36 V44 C36 36 24 36 24 44 V58Z',
      'currentColor',
    ),
  ],
  maan: () => [
    p(
      'M40 5 C20 7 12 24 18 39 C24 53 41 58 53 48 C36 48 26 36 28 23 C29 15 33 9 40 5Z',
      'currentColor',
    ),
  ],
};

export function teken(naam: Teken): SVGElement {
  return svg(
    'svg',
    { viewBox: '0 0 60 60', class: 'teken', 'aria-hidden': 'true' },
    ...TEKENING[naam](),
  );
}

// ── Klok met wijzers, over de kamertekening ──
export function wijzers(uur: string, x: number, y: number, straal: number): SVGElement {
  const [u, m] = uur.split('u').map(Number);
  const wijzer = (graden: number, lengte: number, dikte: number) => {
    const a = (graden * Math.PI) / 180;
    return svg('path', {
      d: `M${x} ${y} L${(x + Math.sin(a) * lengte).toFixed(1)} ${(y - Math.cos(a) * lengte).toFixed(1)}`,
      stroke: INKT,
      'stroke-width': dikte,
      'stroke-linecap': 'round',
    });
  };
  return svg(
    'g',
    {},
    wijzer(((u % 12) + m / 60) * 30, straal * 0.55, straal / 9),
    wijzer(m * 6, straal * 0.82, straal / 14),
    c(x, y, straal / 11, '#a8443a'),
  );
}

/** Wie er in P1 achter het ruitje van de wolwinkel staat. */
export function bezoeker(): SVGElement {
  return svg(
    'g',
    {},
    p('M664 214 C664 170 676 158 690 158 C700 158 706 166 706 176 V214Z', '#04070d'),
    c(688, 146, 15, '#04070d'),
    ...['M606 190 C596 210 596 230 606 250', 'M806 190 C816 210 816 230 806 250'].map(d =>
      svg('path', { d, fill: 'none', stroke: LICHT, 'stroke-width': 4, 'stroke-linecap': 'round' }),
    ),
  );
}

/** Een soldaat als silhouet, voor een raam of aan een uitgang. */
export function soldaat(x: number, y: number, schaal = 1): SVGElement {
  return svg(
    'g',
    { transform: `translate(${x} ${y}) scale(${schaal})`, class: 'soldaat' },
    p('M-9 -46 C-9 -58 9 -58 9 -46 L12 -43 H-12Z', '#04070d'),
    c(0, -42, 6, '#04070d'),
    p('M-10 -36 H10 L13 -8 H8 L7 14 H1 L0 -4 L-1 14 H-7 L-8 -8 H-13Z', '#04070d'),
    svg('path', { d: 'M14 -58 L9 6', stroke: '#04070d', 'stroke-width': 3 }),
  );
}
