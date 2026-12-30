/**
 * luisterpost-puzzels.ts: wat je in elke kamerscène moet invullen of kiezen.
 *
 * Alles is gedeeld: kiest iemand iets, dan ziet de hele groep het. Niemand
 * typt woorden. Een fout antwoord zegt waar het misgaat en kost even wachten.
 */
import { serverNu } from '../../../shared/js/timer.ts';
import { registreerPoging } from '../../../shared/js/speldata.ts';
import { fouteDelen } from './luisterpost-antwoord.ts';
import { klokTekst, knop, maak, maakReeks, svg, zetTekst } from './luisterpost-dom.ts';
import { effect, goed, klop, mis } from './luisterpost-geluid.ts';
import {
  KAMERS,
  REGELS,
  RIJEN,
  VERDACHTEN,
  VERSTOPPEN,
  gesprekken,
  kloppen,
  regelsVan,
  type Regel,
  type Rij,
  type Verdachte,
} from './luisterpost-inhoud.ts';
import { PLAATSEN, POST_NAMEN, WACHT_MS, verzamelpost, type Post } from './luisterpost-regels.ts';
import { zetTijd } from './luisterpost-sessie.ts';
import {
  isKlaar,
  kruiper,
  lokaas,
  losOp,
  spel,
  treinNu,
  valStand,
  veld,
  verder,
  zet,
  type Deel,
} from './luisterpost-spel.ts';

type Opties = readonly (readonly [waarde: string, tekst: string])[];

// ── Gedeelde velden ───────────────────────────────────────
function keuze(naam: string, label: string, opties: Opties): Deel {
  const id = `veld-${naam}`;
  const el = maak(
    'select',
    { id, 'data-veld': naam },
    maak('option', { value: '' }, 'kies'),
    ...opties.map(([w, t]) => maak('option', { value: w }, t)),
  );
  el.addEventListener('change', () => zet(naam, el.value || null));
  return {
    el: maak('div', { class: 'veld' }, maak('label', { for: id }, label), el),
    ververs: () => {
      if (el.value !== veld(naam)) el.value = veld(naam);
    },
  };
}

function getal(naam: string, label: string): Deel {
  const id = `veld-${naam}`;
  const el = maak('input', {
    id,
    'data-veld': naam,
    type: 'number',
    min: 1,
    max: 99,
    inputmode: 'numeric',
    placeholder: '0',
  });
  el.addEventListener('input', () => {
    const n = Math.floor(Number(el.value));
    zet(naam, n >= 1 && n <= 99 ? String(n) : null);
  });
  return {
    el: maak('div', { class: 'veld' }, maak('label', { for: id }, label), el),
    ververs: () => {
      if (document.activeElement !== el && el.value !== veld(naam)) el.value = veld(naam);
    },
  };
}

/** Knoppen waarvan er één gekozen is. */
function kiesrij(naam: string, label: string, opties: Opties): Deel {
  const knoppen = opties.map(([w, t]) => {
    const k = knop(t, () => zet(naam, w));
    k.dataset.kies = `${naam}:${w}`;
    return [w, k] as const;
  });
  return {
    el: maak(
      'div',
      { class: 'kiesrij', role: 'group', 'aria-label': label },
      ...knoppen.map(k => k[1]),
    ),
    ververs: () => {
      for (const [w, k] of knoppen) k.setAttribute('aria-pressed', String(veld(naam) === w));
    },
  };
}

interface ControleOpties {
  /** Naam in de database, bv. "p2-1". */
  id: string;
  /** Voor de speldata, bv. "p2". */
  puzzel: string;
  tekst?: string;
  delen: () => Record<string, string>;
  /** Wat er fout is, in woorden. */
  meld: (fout: string[]) => string;
  klaar: () => void;
}

/** De knop onderaan elke puzzel. Een fout ziet iedereen, met dezelfde wachttijd. */
function controle(o: ControleOpties): Deel {
  const melding = maak('p', { class: 'uitslag', role: 'status' });
  const k = knop(
    o.tekst ?? 'Controleer',
    () => {
      const delen = o.delen();
      const leeg = Object.values(delen).some(w => !w);
      if (leeg) {
        zetTekst(melding, 'Er is nog iets niet ingevuld.');
        return;
      }
      const fout = fouteDelen(o.puzzel, delen);
      if (fout.length === 0) {
        goed();
        zet(`uit-${o.id}`, null);
        o.klaar();
        return;
      }
      mis();
      void zetTijd(spel.code, `fout-${o.id}`);
      zet(`uit-${o.id}`, fout.join('.'));
      void registreerPoging(spel.code, o.puzzel, 'fout', fout.join(' '));
    },
    'hoofd',
  );
  k.id = `controle-${o.id}`;
  return {
    el: maak('div', { class: 'controle' }, melding, k),
    ververs: () => {
      const fout = veld(`uit-${o.id}`);
      const wacht = WACHT_MS - (serverNu() - (spel.tijd[`fout-${o.id}`] ?? 0));
      k.disabled = fout !== '' && wacht > 0;
      if (fout)
        zetTekst(
          melding,
          `${o.meld(fout.split('.'))}${wacht > 0 ? ` Opnieuw over ${klokTekst(wacht)}.` : ''}`,
        );
    },
  };
}

function samen(klasse: string, ...delen: (Deel | HTMLElement)[]): Deel {
  const isDeel = (d: Deel | HTMLElement): d is Deel => 'el' in d;
  return {
    el: maak('div', { class: klasse }, ...delen.map(d => (isDeel(d) ? d.el : d))),
    ververs: () => delen.forEach(d => isDeel(d) && d.ververs?.()),
  };
}

const opsomming = (lijst: string[]): string =>
  lijst.length < 2 ? (lijst[0] ?? '') : `${lijst.slice(0, -1).join(', ')} en ${lijst.at(-1)}`;

// ── P1: kloppen ───────────────────────────────────────────
export function deuren(): Deel {
  const deurenNu = kloppen(spel.aantal);
  const ritme = deurenNu[spel.ik];
  const posten = spel.keten.filter(p => deurenNu[p]);
  const stand = maak('ul', { class: 'stand' });
  return samen(
    'werk',
    ritme
      ? samen(
          '',
          maak('h2', {}, 'Er wordt geklopt'),
          maak(
            'div',
            { class: 'klop' },
            maakReeks(ritme),
            knop('Luister', () => klop(ritme)),
          ),
          kiesrij(`p1-${spel.ik}`, 'Jouw deur', [
            ['open', 'Doe open'],
            ['dicht', 'Hou dicht'],
          ]),
        )
      : maak('p', {}, 'Bij jou klopt er niemand. Wat ligt er wel?'),
    {
      el: stand,
      ververs: () =>
        stand.replaceChildren(
          ...posten.map(p =>
            maak(
              'li',
              {},
              maak('span', {}, POST_NAMEN[p]),
              maak(
                'span',
                {},
                { open: 'doet open', dicht: 'houdt dicht' }[veld(`p1-${p}`)] ?? 'nog niet gekozen',
              ),
            ),
          ),
        ),
    },
    controle({
      id: 'p1',
      puzzel: 'p1',
      tekst: 'Zo doen we het',
      delen: () => Object.fromEntries(posten.map(p => [p, veld(`p1-${p}`)])),
      meld: fout =>
        fout.length === 1
          ? 'Eén deur is verkeerd. Tante Wies houdt jullie net op tijd tegen.'
          : `${fout.length} deuren zijn verkeerd. Tante Wies houdt jullie net op tijd tegen.`,
      klaar: () => losOp('p1'),
    }),
  );
}

// ── P2: het telboek ───────────────────────────────────────
const P2_NAMEN: Record<string, string> = {
  uur: 'het uur',
  richting: 'de richting',
  soort: 'de lading',
  aantal: 'het aantal wagons',
};

function telboek(trein: number): Deel {
  const n = (deel: string) => `p2-${trein}-${deel}`;
  return samen(
    'werk',
    maak('h2', {}, `Telboek, trein ${trein} van 4`),
    samen(
      'velden',
      keuze(
        n('uur'),
        'Uur, in Duitse tijd',
        ['18u05', '19u05', '19u50', '20u40', '21u25', '22u05'].map(u => [u, u] as const),
      ),
      keuze(n('richting'), 'Richting', [
        ['west', 'west'],
        ['oost', 'oost'],
      ]),
      keuze(n('soort'), 'Lading', [
        ['gesloten', 'gesloten wagons'],
        ['leeg', 'plat, leeg'],
        ['kanonnen', 'plat, kanonnen'],
        ['gewonden', 'gewonden'],
      ]),
      getal(n('aantal'), 'Wagons'),
    ),
    controle({
      id: `p2-${trein}`,
      puzzel: 'p2',
      delen: () =>
        Object.fromEntries(Object.keys(P2_NAMEN).map(d => [`${trein}-${d}`, veld(n(d))])),
      meld: fout => `Dit klopt nog niet: ${opsomming(fout.map(f => P2_NAMEN[f.slice(2)]))}.`,
      klaar: () => {
        zet(`ok-p2-${trein}`, '1');
        if (trein === 4) losOp('p2');
      },
    }),
  );
}

/** Het telboek van de trein die nu voorbijkomt. Is die geteld, dan volgt de volgende. */
export function telboeken(): Deel {
  let trein = treinNu();
  let boek = telboek(trein);
  const el = maak('div', {}, boek.el);
  return {
    el,
    ververs: () => {
      if (treinNu() !== trein) {
        trein = treinNu();
        boek = telboek(trein);
        el.replaceChildren(boek.el);
        effect('trein');
      }
      boek.ververs?.();
    },
  };
}

// ── P4: de controle ───────────────────────────────────────
export function verstoppen(): Deel {
  const posten = spel.keten;
  const naam = (p: Post, id: string) => KAMERS[p].dingen.find(d => d.id === id)?.naam ?? id;
  const klokUren = ['20u10', '21u10', '22u10', '23u10'];
  const opties: Opties = VERSTOPPEN[spel.ik].flatMap(id =>
    spel.ik === 'wolwinkel' && id === 'klok' ? [] : [[id, naam(spel.ik, id)] as const],
  );
  const eigen = `p4-${spel.ik}`;
  const stand = maak('ul', { class: 'stand' });
  const klokKeuze =
    spel.ik === 'wolwinkel'
      ? kiesrij(
          eigen,
          'De klok',
          klokUren.map(u => [`klok-${u}`, u] as const),
        )
      : null;
  return samen(
    'werk',
    maak('h2', {}, 'Wat moet hier weg?'),
    maak('p', { class: 'zacht' }, 'Er is plaats voor één ding achter de losse plank.'),
    kiesrij(eigen, 'Verbergen', opties),
    ...(klokKeuze ? [maak('p', { class: 'zacht' }, 'Of zet de klok op'), klokKeuze] : []),
    {
      el: stand,
      ververs: () =>
        stand.replaceChildren(
          ...posten.map(p => {
            const w = veld(`p4-${p}`);
            const tekst = w.startsWith('klok-')
              ? `zet de klok op ${w.slice(5)}`
              : w
                ? `verbergt: ${naam(p, w).toLowerCase()}`
                : 'nog niet gekozen';
            return maak('li', {}, maak('span', {}, POST_NAMEN[p]), maak('span', {}, tekst));
          }),
        ),
    },
    controle({
      id: 'p4',
      puzzel: 'p4',
      tekst: 'Laat ze maar komen',
      delen: () => Object.fromEntries(posten.map(p => [p, veld(`p4-${p}`)])),
      meld: fout =>
        `Zo loopt het mis: ${opsomming(fout.map(p => POST_NAMEN[p as Post].toLowerCase()))}.`,
      klaar: () => losOp('p4'),
    }),
  );
}

// ── P5: het bord ──────────────────────────────────────────
let inHand: string | null = null;

const cel = (rij: Rij, trein: number) => `p5-${rij}-${trein}`;
const regel = (id: string): Regel | undefined => REGELS.find(r => r.id === id);
const regelTekst = (r: Regel) => (r.uur ? `${r.uur}\n${r.tekst}` : r.tekst);

/** Het gedeelde bord, over de volle breedte. */
export function bord(): Deel {
  const cellen = RIJEN.flatMap(({ id }) =>
    [1, 2, 3, 4].map(trein => {
      const naam = cel(id, trein);
      const k = maak('button', { type: 'button', class: 'cel', 'data-cel': `${id}-${trein}` });
      k.addEventListener('click', () => {
        if (isKlaar('p5')) return;
        const hangt = regel(veld(naam));
        const hand = inHand ? regel(inHand) : null;
        if (hand && hand.rij === id) {
          zet(naam, hand.id);
          inHand = null;
        } else if (hangt) {
          zet(naam, null);
          // Van jou? Dan heb je hem meteen weer vast.
          inHand = mijnRegels().some(r => r.id === hangt.id) ? hangt.id : null;
        }
        ververs();
      });
      return { rij: id, trein, naam, k };
    }),
  );
  const bak = maak('div', { class: 'bak' });
  const mijnRegels = () => spel.mijn.flatMap(p => regelsVan(p, spel.aantal));

  function ververs(): void {
    const hand = inHand ? regel(inHand) : null;
    const opgehangen = new Set(cellen.map(x => veld(x.naam)));
    for (const { rij, trein, naam, k } of cellen) {
      const r = regel(veld(naam));
      const kan = !r && hand?.rij === rij;
      zetTekst(k, r ? regelTekst(r) : kan ? 'Hier hangen' : '');
      k.classList.toggle('vol', !!r);
      k.classList.toggle('kan', kan);
      k.setAttribute('aria-label', `${rij}, trein ${trein}: ${r ? regelTekst(r) : 'leeg'}`);
    }
    const over = mijnRegels().filter(r => !opgehangen.has(r.id));
    const nieuw = `${over.map(r => r.id).join()}/${inHand}`;
    if (bak.dataset.stand === nieuw) return;
    bak.dataset.stand = nieuw;
    bak.replaceChildren(
      maak(
        'p',
        {},
        over.length
          ? 'Van jou. Kies een regel en dan een vak op het bord:'
          : 'Alles van jou hangt op.',
      ),
      ...over.map(r =>
        maak(
          'button',
          {
            type: 'button',
            class: 'regel',
            'data-regel': r.id,
            'aria-pressed': String(inHand === r.id),
            onclick: () => {
              inHand = inHand === r.id ? null : r.id;
              ververs();
            },
          },
          `${RIJEN.find(x => x.id === r.rij)?.naam}\n${regelTekst(r)}`,
        ),
      ),
    );
  }

  const check = controle({
    id: 'p5',
    puzzel: 'p5',
    delen: () =>
      Object.fromEntries(
        RIJEN.map(({ id }) => {
          const rij = [1, 2, 3, 4].map(n => veld(cel(id, n)));
          return [id, rij.every(Boolean) ? rij.join(',') : ''];
        }),
      ),
    meld: fout =>
      `${fout.length === 1 ? 'Deze rij klopt' : 'Deze rijen kloppen'} nog niet: ${opsomming(fout.map(f => RIJEN.find(r => r.id === f)?.naam ?? f))}.`,
    klaar: () => losOp('p5'),
  });

  return {
    el: maak(
      'div',
      { class: 'bordvlak' },
      maak(
        'div',
        { class: 'bord' },
        maak('span'),
        ...[1, 2, 3, 4].map(n => maak('strong', { class: 'kolom' }, `Trein ${n}`)),
        ...RIJEN.flatMap(({ id, naam, wie }) => [
          maak('span', { class: 'rijkop' }, maak('strong', {}, naam), maak('small', {}, wie)),
          ...cellen.filter(x => x.rij === id).map(x => x.k),
        ]),
      ),
      bak,
      check.el,
    ),
    ververs: () => {
      ververs();
      check.ververs?.();
    },
  };
}

// ── P6: de sjaal ──────────────────────────────────────────
function sjaalWerk(): Deel {
  return samen(
    'werk',
    maak('h2', {}, 'Wat zegt de sjaal?'),
    maak('p', { class: 'zacht' }, 'Elke band is een trein. Hoeveel wagons telde Irma echt?'),
    samen('velden', ...[1, 2, 3, 4].map(n => getal(`p6-${n}`, `Trein ${n}`))),
    keuze('p6-plaats', 'Waar is haar papier veranderd?', [
      ['thuis', 'bij Irma thuis'],
      ['offerblok', 'in de offerblok'],
      ['onderweg', 'onderweg, na het ophalen'],
      ['pastorie', 'in de pastorie'],
    ]),
    controle({
      id: 'p6',
      puzzel: 'p6',
      delen: () =>
        Object.fromEntries(['1', '2', '3', '4', 'plaats'].map(d => [d, veld(`p6-${d}`)])),
      meld: fout =>
        `Dit klopt nog niet: ${opsomming(fout.map(f => (f === 'plaats' ? 'de plaats' : `trein ${f}`)))}.`,
      klaar: () => losOp('p6'),
    }),
  );
}

export function rapporten(): Deel {
  const status = maak('p', { class: 'zacht' });
  const sjaalDeel = sjaalWerk();
  const klaar = maak('p', { class: 'uitslag' }, 'De sjaal is gelezen. Irma kende de waarheid.');
  return {
    el: maak('div', {}, status, sjaalDeel.el, klaar),
    ververs: () => {
      zetTekst(
        status,
        isKlaar('p5')
          ? 'Het bord klopt. Nu nog de sjaal.'
          : 'Het bord staat bovenaan, naast je kamer.',
      );
      sjaalDeel.el.hidden = isKlaar('p6');
      klaar.hidden = !isKlaar('p6');
      sjaalDeel.ververs?.();
    },
  };
}

// ── P8: het lokaas ────────────────────────────────────────
const PLAATS_OPTIES: Opties = Object.entries(PLAATSEN).map(([id, naam]) => [id, `Bij ${naam}`]);

export function gesprek(): Deel {
  const wie = gesprekken(spel.aantal)[spel.ik];
  const status = maak('p', { class: 'uitslag', role: 'status' });
  if (!wie) {
    return {
      el: maak(
        'div',
        { class: 'werk' },
        maak('h2', {}, 'Jij spreekt niemand'),
        maak(
          'p',
          {},
          'Jij ziet straks waar er iets gebeurt. Kijk intussen wat de anderen van plan zijn.',
        ),
        status,
      ),
      ververs: () => zetTekst(status, stand()),
    };
  }
  const v = VERDACHTEN[wie];
  // De keuze blijft op dit toestel tot je ze uitspreekt. De rest ziet ze niet.
  let plaats = '';
  const knoppen = PLAATS_OPTIES.map(([id, tekst]) => {
    const k = knop(tekst, () => {
      plaats = id;
      ververs();
    });
    k.dataset.plaats = id;
    return [id, k] as const;
  });
  const zeg = knop('Zeg het', () => plaats && zet(`lokaas-${wie}`, plaats), 'hoofd');
  zeg.id = 'zeg-lokaas';
  const gezegd = maak('p');
  const kiezen = maak('div', { class: 'kiesrij' }, ...knoppen.map(k => k[1]), zeg);

  function ververs(): void {
    const al = lokaas()[wie as Verdachte];
    for (const [id, k] of knoppen) k.setAttribute('aria-pressed', String(id === plaats));
    zeg.disabled = !plaats;
    kiezen.hidden = !!al;
    gezegd.hidden = !al;
    zetTekst(gezegd, al ? `Je zei: bij ${PLAATSEN[al as keyof typeof PLAATSEN]}.` : '');
    zetTekst(status, stand());
  }
  return {
    el: maak(
      'div',
      { class: 'werk' },
      maak('h2', {}, `${v.naam} zit bij jou`),
      maak('p', { class: 'zacht' }, v.wie),
      maak('p', {}, v.weet),
      maak('p', {}, maak('strong', {}, `Waar ligt het bericht, volgens ${v.naam}?`)),
      kiezen,
      gezegd,
      status,
    ),
    ververs,
  };

  function stand(): string {
    const n = Object.values(lokaas()).filter(Boolean).length;
    return n === 3 ? 'Alle drie weten ze iets.' : `${n} van de 3 gesprekken zijn klaar.`;
  }
}

// ── P9: de kaart ──────────────────────────────────────────
function kaart(): Deel {
  const steden: [string, string, number, number][] = [
    ['essen', 'Essen', 90, 150],
    ['weelde', 'Weelde', 350, 190],
    ['ravels', 'Ravels', 556, 186],
  ];
  const grens =
    'M0 96 C30 92 50 110 86 116 C130 124 146 100 196 100 C250 100 262 134 310 142 C360 150 372 122 420 124 C466 128 468 160 510 162 C548 164 548 134 580 126 C606 118 624 142 640 130';
  const tekening = svg(
    'svg',
    {
      viewBox: '0 0 640 300',
      role: 'img',
      'aria-label': 'Kaart van de grens met Essen, Weelde en Ravels',
    },
    svg('rect', { width: 640, height: 300, fill: '#d9c79c' }),
    svg('path', { d: `${grens} V0 H0Z`, fill: '#c5b78f' }),
    svg('path', {
      d: 'M120 300 C140 230 200 210 210 150 C216 116 190 90 190 0',
      fill: 'none',
      stroke: '#8fa3a8',
      'stroke-width': 6,
    }),
    svg('path', {
      d: 'M640 230 C560 210 510 240 420 230 C340 222 290 256 230 300',
      fill: 'none',
      stroke: '#8fa3a8',
      'stroke-width': 4,
    }),
    svg('path', { d: grens, fill: 'none', stroke: '#7a2f2a', 'stroke-width': 4 }),
    svg('path', {
      d: grens,
      fill: 'none',
      stroke: '#7a2f2a',
      'stroke-width': 12,
      'stroke-dasharray': '2 14',
    }),
    svg(
      'text',
      {
        x: 320,
        y: 50,
        'text-anchor': 'middle',
        'font-size': 22,
        'letter-spacing': 5,
        fill: '#5a5040',
        'font-family': 'Special Elite, monospace',
      },
      'NEDERLAND',
    ),
    svg(
      'text',
      {
        x: 440,
        y: 276,
        'text-anchor': 'middle',
        'font-size': 22,
        'letter-spacing': 5,
        fill: '#5a5040',
        'font-family': 'Special Elite, monospace',
      },
      'BEZET BELGIË',
    ),
  );
  const knoppen = steden.map(([id, naam, x, y]) => {
    const k = knop(naam, () => zet('p9-plaats', id));
    k.style.left = `${(x / 640) * 100}%`;
    k.style.top = `${(y / 300) * 100}%`;
    k.dataset.stad = id;
    return [id, k] as const;
  });
  return {
    el: maak('div', { class: 'landkaart' }, tekening, ...knoppen.map(k => k[1])),
    ververs: () => {
      for (const [id, k] of knoppen)
        k.setAttribute('aria-pressed', String(veld('p9-plaats') === id));
    },
  };
}

const VAL_RAAK = 'De val is dichtgeklapt. Wie ziet er soldaten, en waar?';

export function oversteek(): Deel {
  const uren: Opties = Array.from({ length: 16 }, (_, i) => {
    const m = 30 + i * 10;
    const u = `${Math.floor(m / 60)}u${String(m % 60).padStart(2, '0')}`;
    return [u, u] as const;
  });
  const wie = gesprekken(spel.aantal)[spel.ik];
  const kaartpost = verzamelpost(spel.aantal);
  const status = maak('p', { class: 'zacht' });
  const nieuws = maak('div', { class: 'val', role: 'status' });
  const opnieuw = wie ? gesprek() : null;
  let nieuwsStand = '';

  const invul: Deel =
    spel.ik === kaartpost
      ? samen(
          'werk',
          kaart(),
          keuze('p9-uur', 'Uur van de oversteek, in Duitse tijd', uren),
          controle({
            id: 'p9',
            puzzel: 'p9',
            tekst: 'Zet vast',
            delen: () => ({ plaats: veld('p9-plaats'), uur: veld('p9-uur') }),
            meld: fout =>
              fout.length === 2
                ? 'Daar en dan loopt het mis. Plaats en uur kloppen niet.'
                : `Bijna: ${fout[0] === 'uur' ? 'het uur klopt' : 'de plaats klopt'} nog niet.`,
            klaar: () => losOp('p9'),
          }),
        )
      : { el: maak('div', { class: 'werk' }, status) };

  return {
    el: maak('div', {}, nieuws, invul.el, ...(opnieuw ? [opnieuw.el] : [])),
    ververs: () => {
      invul.ververs?.();
      const p = veld('p9-plaats');
      zetTekst(
        status,
        isKlaar('p9')
          ? 'Plaats en uur staan vast.'
          : `Op de kaart in ${POST_NAMEN[kaartpost].toLowerCase()}: ${p ? p[0].toUpperCase() + p.slice(1) : 'nog geen plaats'}, ${veld('p9-uur') || 'nog geen uur'}.`,
      );
      const v = valStand();
      // Een nieuw gesprek is pas nodig als de val niets bewees.
      const wissen = !Object.values(lokaas()).every(Boolean);
      if (opnieuw) {
        opnieuw.el.hidden = !wissen;
        opnieuw.ververs?.();
      }
      const nu = wissen
        ? 'wissen'
        : v.plaats
          ? v.bewijst
            ? 'raak'
            : 'niets'
          : isKlaar('p9')
            ? 'wacht'
            : '';
      if (nu === nieuwsStand) return;
      nieuwsStand = nu;
      nieuws.replaceChildren(
        ...{
          '': [],
          wacht: [
            maak(
              'p',
              {},
              'Plaats en uur staan vast. Nu nog weten wie het lek is. Hou de ramen in het oog.',
            ),
          ],
          wissen: [
            maak(
              'p',
              {},
              wie
                ? 'Vertel opnieuw waar het bericht ligt. Spreek deze keer eerst af.'
                : 'De drie gesprekken gebeuren opnieuw. Spreek deze keer eerst af.',
            ),
          ],
          raak: [maak('p', {}, VAL_RAAK)],
          niets: [
            maak(
              'p',
              {},
              'Er staan soldaten, maar twee mensen kregen dezelfde plaats. Dit bewijst niets.',
            ),
            knop('Nieuwe berichten', () => {
              void zetTijd(spel.code, 'val');
              for (const x of Object.keys(VERDACHTEN)) zet(`lokaas-${x}`, null);
            }),
          ],
        }[nu as '' | 'wacht' | 'wissen' | 'raak' | 'niets'],
      );
    },
  };
}

// ── Het vertrek ───────────────────────────────────────────
export function vertrek(): Deel {
  const start = knop('Naar de draad', verder, 'hoofd');
  start.id = 'btn-vertrek';
  const rustig = maak('input', { type: 'checkbox', id: 'rustig' });
  rustig.addEventListener('change', () => zet('rustig', rustig.checked ? '1' : null));
  return samen(
    'werk',
    maak('div', { class: 'val' }, maak('p', {}, VAL_RAAK)),
    maak('h2', {}, 'Wie is het lek?'),
    kiesrij(
      'lek',
      'Het lek',
      (Object.keys(VERDACHTEN) as Verdachte[]).map(v => [v, VERDACHTEN[v].naam] as const),
    ),
    maak('h2', {}, 'Wie kruipt?'),
    maak('p', { class: 'zacht' }, 'De rest houdt de wacht met zijn lamp.'),
    kiesrij(
      'kruiper',
      'Wie kruipt',
      spel.keten.map(p => [p, POST_NAMEN[p]] as const),
    ),
    {
      el: maak(
        'label',
        { class: 'vink' },
        rustig,
        maak('span', {}, 'Rustige stand: alles gaat half zo snel'),
      ),
      ververs: () => (rustig.checked = veld('rustig') === '1'),
    },
    {
      el: maak('div', { class: 'controle' }, start),
      ververs: () => (start.disabled = !veld('lek') || !kruiper()),
    },
  );
}
