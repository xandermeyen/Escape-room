/**
 * luisterpost-draad.ts: P10. Eén speler kruipt onder de draad, de rest waakt.
 * Licht betekent hier niet meer praten, maar "veilig".
 */
import { registreerPoging } from '../../../shared/js/speldata.ts';
import { serverNu } from '../../../shared/js/timer.ts';
import { knop, maak, svg, zetTekst } from './luisterpost-dom.ts';
import { soldaat } from './luisterpost-figuren.ts';
import { goed, mis } from './luisterpost-geluid.ts';
import {
  GEVAREN,
  PLAT_MS,
  STAPPEN,
  STAP_WACHT_MS,
  isGevaar,
  nabijheid,
  rondeStand,
  schakelVan,
  type Post,
} from './luisterpost-regels.ts';
import { zetTijd } from './luisterpost-sessie.ts';
import { kruiper, losOp, postNaam, spel, veld, zet, type Deel } from './luisterpost-spel.ts';

/** Speling voor wie net op de grens drukt, in seconden van de ronde. */
const SPELING = 0.4;

const stap = (): number => Number(veld('stap') || 0);
const wachters = (): Post[] => spel.keten.filter(p => p !== kruiper());
const brandt = (p: Post): boolean => veld(`waak-${p}`) === '1';
const nu = (): number => rondeStand(serverNu() - spel.fase.start, veld('rustig') === '1');

function draadTekening(): { el: SVGElement; zetStap: (n: number) => void } {
  const palen = [60, 220, 380, 540, 700];
  const mens = svg(
    'g',
    { class: 'mens' },
    svg('path', {
      d: 'M0 52 C6 32 40 24 74 30 L104 24 C116 18 130 24 130 34 C130 44 118 48 108 44 L84 50 L116 60 H60 L10 62Z',
      fill: '#6b7a98',
    }),
    svg('circle', { cx: 122, cy: 30, r: 11, fill: '#d3a384' }),
    svg('path', { d: 'M110 28 C110 14 134 14 134 26 L140 28Z', fill: '#3a4a68' }),
  );
  const el = svg(
    'svg',
    {
      viewBox: '0 0 760 260',
      role: 'img',
      'aria-label': 'Een elektrische draad in de nacht, met iemand die eronderdoor kruipt',
      class: 'draad',
    },
    svg('rect', { width: 760, height: 260, fill: '#04070d' }),
    svg('path', {
      d: 'M0 120 C160 96 320 118 480 104 C600 96 680 112 760 104 V260 H0Z',
      fill: '#0a111d',
    }),
    svg('rect', { y: 206, width: 760, height: 54, fill: '#0d1522' }),
    ...palen.flatMap(x => [
      svg('rect', { x, y: 34, width: 10, height: 176, fill: '#1b2740' }),
      ...[56, 100, 144].map(y =>
        svg('rect', { x: x - 5, y, width: 20, height: 5, fill: '#ece4d3' }),
      ),
    ]),
    ...[58, 102, 146].map(y =>
      svg('path', { d: `M0 ${y} H760`, stroke: '#8d9ab2', 'stroke-width': 2 }),
    ),
    svg('rect', { x: 566, y: 70, width: 132, height: 28, fill: '#e7d9bb' }),
    svg(
      'text',
      {
        x: 632,
        y: 90,
        'text-anchor': 'middle',
        'font-size': 15,
        fill: '#1d1a14',
        'font-family': 'Special Elite, monospace',
      },
      'HOOGSPANNING',
    ),
    mens,
  );
  return {
    el,
    zetStap: n => mens.setAttribute('style', `transform:translate(${20 + n * 96}px,184px)`),
  };
}

function kruipScherm(): Deel {
  const { el, zetStap } = draadTekening();
  const lampen = wachters().map(p => {
    const raam = maak('div', { class: 'raam', 'aria-hidden': 'true' });
    const status = maak('span', { class: 'zacht' });
    return {
      p,
      raam,
      status,
      el: maak(
        'div',
        { class: 'buur', 'data-wacht': p },
        raam,
        maak('strong', {}, postNaam(p)),
        status,
      ),
    };
  });
  const melding = maak(
    'p',
    { id: 'melding', role: 'status' },
    'Plat op de grond is altijd veilig.',
  );
  const teller = maak('p', { class: 'stapteller' });
  const k = knop(
    'Kruip één stap',
    () => {
      const stand = nu();
      const n = wachters().length;
      const gevaar = wachters().some(
        (_, i) => isGevaar(n, i, stand) && isGevaar(n, i, (stand - SPELING + 12) % 12),
      );
      if (gevaar) {
        mis();
        void zetTijd(spel.code, 'plat');
        zet('stap', String(Math.max(0, stap() - 1)));
        zet('betrapt', String(Number(veld('betrapt') || 0) + 1));
        void registreerPoging(spel.code, 'p10', 'fout', `stap ${stap() + 1}`);
        return;
      }
      goed();
      const volgende = Math.min(STAPPEN, stap() + 1);
      // Eerst de tijd: de volgende scène wacht tot iedereen de laatste stap zag.
      void zetTijd(spel.code, 'stap');
      zet('stap', String(volgende));
      if (volgende === STAPPEN) losOp('p10');
    },
    'hoofd',
  );
  k.id = 'btn-kruip';
  return {
    el: maak(
      'section',
      { class: 'draadscherm', id: 'scherm-draad' },
      maak('h1', {}, 'Onder de draad door'),
      maak('p', {}, 'Jij kruipt. Beweeg alleen als alle lampen branden.'),
      maak('div', { class: 'buren' }, ...lampen.map(l => l.el)),
      el as unknown as HTMLElement,
      maak('div', { class: 'draadvoet' }, melding, k, teller),
    ),
    ververs: () => {
      for (const l of lampen) {
        const aan = brandt(l.p);
        l.raam.classList.toggle('aan', aan);
        zetTekst(l.status, aan ? 'veilig' : 'gevaar');
      }
      zetStap(stap());
      zetTekst(teller, `Stap ${stap()} van ${STAPPEN}`);
      const plat = PLAT_MS - (serverNu() - (spel.tijd['plat'] ?? 0));
      const pas = STAP_WACHT_MS - (serverNu() - (spel.tijd['stap'] ?? 0));
      k.disabled = stap() >= STAPPEN || plat > 0 || pas > 0;
      zetTekst(
        melding,
        stap() >= STAPPEN
          ? 'Je bent erdoor. Frieda neemt je hand.'
          : plat > 0
            ? 'Licht! Je drukt je plat en schuift een stuk terug.'
            : 'Plat op de grond is altijd veilig.',
      );
    },
  };
}

function wachtScherm(ik: Post): Deel {
  const i = wachters().indexOf(ik);
  const n = wachters().length;
  const naam = GEVAREN[i];
  const { el, zetStap } = draadTekening();
  const isLicht = naam === 'het zoeklicht';
  const figuurEl = svg(
    'g',
    {},
    isLicht
      ? svg('path', { d: 'M0 -120 L-46 40 H46Z', fill: '#f6e7c4', opacity: 0.55 })
      : svg('g', {}, soldaat(-14, 0, 1.1), soldaat(18, 4, 1.1)),
  );
  const zone = svg('rect', {
    x: 330,
    y: 0,
    width: 100,
    height: 130,
    fill: '#a8443a',
    opacity: 0.45,
  });
  const baan = svg(
    'svg',
    { viewBox: '0 0 760 130', class: 'draad', role: 'img', 'aria-label': `Jij ziet ${naam}` },
    svg('rect', { width: 760, height: 130, fill: '#3a4f73' }),
    zone,
    svg('rect', { y: 104, width: 760, height: 26, fill: '#0d1522' }),
    svg(
      'text',
      { x: 380, y: 124, 'text-anchor': 'middle', 'font-size': 15, fill: '#ece4d3' },
      'bij de draad',
    ),
    figuurEl,
  );
  const status = maak('p', { id: 'gevaar', role: 'status' });
  const teller = maak('p', { class: 'stapteller' });
  const lampStand = maak('p', { id: 'lampstand', role: 'status' });
  const lamp = maak(
    'button',
    {
      type: 'button',
      class: 'lamp',
      id: 'waaklamp',
      onclick: () => zet(`waak-${ik}`, brandt(ik) ? '0' : '1'),
    },
    'Doe aan',
  );
  const uit = () => zet(`waak-${ik}`, '0');
  const bijWegval = () => document.visibilityState === 'hidden' && uit();
  // Een weggeklapt toestel ziet niets, dus zijn lamp moet uit.
  document.addEventListener('visibilitychange', bijWegval);
  window.addEventListener('pagehide', uit);
  return {
    el: maak(
      'section',
      { class: 'draadscherm', id: 'scherm-draad' },
      maak('h1', {}, 'Hou de wacht'),
      maak(
        'p',
        {},
        `${postNaam(kruiper() as Post)} kruipt en ziet enkel jullie lampen. Jij ziet ${naam}. Brandt je lamp, dan is het veilig. Is ze uit, dan is er gevaar.`,
      ),
      baan as unknown as HTMLElement,
      maak('div', { class: 'zenden' }, status, lampStand, lamp, teller),
      el as unknown as HTMLElement,
    ),
    ververs: () => {
      const stand = nu();
      const dicht = nabijheid(n, i, stand);
      // Van links naderen, door de zone, en rechts weer weg.
      const voorbij = !isGevaar(n, i, stand) && nabijheid(n, i, (stand + 0.2) % 12) < dicht;
      const x = dicht === 1 ? 380 : voorbij ? 760 - dicht * 330 : dicht * 330;
      figuurEl.setAttribute('style', `transform:translate(${x.toFixed(0)}px,84px)`);
      figuurEl.setAttribute('opacity', String(Math.max(0.35, dicht)));
      zetTekst(
        status,
        dicht === 1
          ? `Bij de draad: ${naam}.`
          : dicht > 0.45 && !voorbij
            ? 'Het komt dichterbij.'
            : 'Niets te zien.',
      );
      const aan = brandt(ik);
      lamp.classList.toggle('uit', !aan);
      // De stand staat boven de knop, en de knop zegt wat een klik doet.
      zetTekst(lampStand, aan ? 'Je lamp brandt: veilig.' : 'Je lamp is uit: gevaar.');
      zetTekst(lamp, aan ? 'Doe uit' : 'Doe aan');
      zetStap(stap());
      zetTekst(teller, `Stap ${stap()} van ${STAPPEN}`);
    },
    ruimOp: () => {
      document.removeEventListener('visibilitychange', bijWegval);
      window.removeEventListener('pagehide', uit);
    },
  };
}

export function bouwDraad(): Deel {
  const ik = schakelVan(spel.keten, spel.ik);
  return ik === kruiper() ? kruipScherm() : wachtScherm(ik);
}
