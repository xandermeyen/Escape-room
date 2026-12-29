/**
 * luisterpost-stilte.ts: het scherm met de lamp. Voor P0, de eerste klik, de
 * vrije deur (P3) en de vijfde trein (P7).
 */
import { registreerPoging } from '../../../shared/js/speldata.ts';
import { serverNu } from '../../../shared/js/timer.ts';
import { fouteDelen } from './luisterpost-antwoord.ts';
import { klokTekst, knop, maak, maakReeks, schrijfReeks, zetTekst } from './luisterpost-dom.ts';
import { soldaat, teken } from './luisterpost-figuren.ts';
import { stempel } from './luisterpost-geluid.ts';
import { BLADEN, GEZIEN, TEKENS } from './luisterpost-inhoud.ts';
import { koppelZender, maakOntvanger } from './luisterpost-lamp.ts';
import {
  DEUREN,
  EXTRA_PRAAT_MS,
  FASE,
  FOUT_WACHT_MS,
  KLIK_MS,
  POST_NAMEN,
  STEMPEL_POGINGEN,
  allePosten,
  burenVan,
  leesReeks,
  schakelVan,
  soldatenBij,
  stilteStand,
  vrijeDeur,
  zendVolgorde,
  type Post,
  type Sein,
} from './luisterpost-regels.ts';
import { ketenVerder, zendLamp, zetTijd, type Lamp } from './luisterpost-sessie.ts';
import { losOp, postNaam, spel, veld, zet, type Deel } from './luisterpost-spel.ts';
import { svg } from './luisterpost-dom.ts';

/** Vertragingen op dit toestel, voor de meting aan het einde. */
export const vertragingen: number[] = [];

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
    bij: () => {
      for (const { p, el } of rijen) if (el.value !== veld(`p7-${p}`)) el.value = veld(`p7-${p}`);
      if (veld('p7-juist'))
        zetTekst(uitslag, `${veld('p7-juist')} van de ${posten.length} stempels staan juist.`);
    },
  };
}

function p7Vak(): Deel {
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
    bij: () => bordDeel?.bij?.(),
  };
}

export function bouwLamp(): Deel & { ontvang: (post: Post, lamp: Lamp | null) => void } {
  const ik = schakelVan(spel.keten, spel.ik);
  const { nr, start } = spel.fase;
  const keten = spel.keten;
  const buren = burenVan(keten, ik);
  const eerste = keten[0] === ik;
  const laatste = keten.at(-1) === ik;
  const volgorde = zendVolgorde(keten, nr);
  const zonderFlits = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let melding = '';
  let vorigeKeten = spel.fase.keten;

  const titel = maak('h1', { id: 'lamp-titel' });
  const klok = maak('p', { id: 'lamp-klok', class: 'zacht' });
  const opdrachtEl = maak('p', { id: 'opdracht', class: 'opdracht' }, opdracht());
  const meldEl = maak('p', { id: 'melding', role: 'status' });
  const verderop = maak('p', { class: 'zacht verderop' });
  const eigen = maak('span', {
    id: 'eigen-reeks',
    class: 'reeks',
    role: 'img',
    'aria-label': 'Nog niets gezonden',
  });
  const lampKnop = maak('button', { type: 'button', id: 'lamp', class: 'lamp' }, 'Lamp');

  // ── Buren ──
  const ontvangers = new Map<Post, ReturnType<typeof maakOntvanger>>();
  const ramen = (['links', 'rechts'] as const).map(kant => {
    const buur = buren[kant];
    const raam = maak('div', { class: 'raam', 'aria-hidden': 'true' });
    const balk = maak('span', { class: 'reeks', role: 'img' });
    const leeg = maak('span', { class: 'leeg zacht' });
    const el = maak(
      'div',
      { class: 'buur', id: `buur-${kant}` },
      raam,
      maak('strong', { class: 'naam' }, buur ? postNaam(buur) : ''),
      balk,
      leeg,
    );
    if (!buur) {
      el.style.visibility = 'hidden';
      return el;
    }
    const o = maakOntvanger({
      nu: serverNu,
      zonderFlits,
      licht: aan => raam.classList.toggle('aan', aan),
      reeks: (r, dicht) => {
        schrijfReeks(balk, r);
        zetTekst(leeg, r && dicht && leesReeks(r) === 'onleesbaar' ? 'onleesbaar' : '');
      },
      vertraging: ms => vertragingen.push(ms),
    });
    o.nieuweFase(start);
    o.ontvang(spel.lampen[buur] ?? null);
    ontvangers.set(buur, o);
    return el;
  });

  // ── Eigen lamp ──
  const zender = koppelZender({
    knop: lampKnop,
    begin: spel.lampen[ik] ?? null,
    nu: serverNu,
    zend: lamp => void zendLamp(spel.code, ik, lamp),
    toon: r => {
      schrijfReeks(eigen, r);
      if (r) melding = '';
    },
    gesloten: sein => {
      verwerkEigen(sein);
      bij();
    },
  });
  zender.wis();

  function verwerkEigen(sein: Sein): void {
    if (sein === 'onleesbaar') {
      melding = 'Dat staat niet op de kaart. Wacht even en begin opnieuw.';
      return;
    }
    if (volgorde.length === 0) return;
    const { keten: stap } = spel.fase;
    if (sein !== 'roep') melding = 'Nu is er maar één teken nodig: lang kort lang.';
    else if (volgorde[stap] === ik) void ketenVerder(spel.code, nr, stap);
    else if (volgorde.slice(stap).includes(ik))
      melding = 'Nog niet. Wacht tot het teken bij jou is.';
  }

  function opdracht(): string {
    if (nr === FASE.LAMP)
      return 'Geef lang kort lang door tot aan het einde, en weer terug. Je lamp is langs beide kanten te zien. Praten mag nog.';
    if (nr === FASE.KLIK)
      return 'Er luistert iemand mee. Zeg niets. Laat zien dat je er nog bent en geef het teken door.';
    if (nr === FASE.STEMPELS)
      return spel.mijn.includes('seinhuis')
        ? 'Bij jou moeten alle tekens samenkomen. Zeg per post welk teken ze zag.'
        : 'Zorg dat het seinhuis weet welk teken jij zag, met de code die jullie afspraken.';
    if (eerste) return 'Jij ziet de soldaten staan. Zend het nummer van de uitgang die vrij is.';
    if (laatste) return 'Fons staat bij jou. Kies zijn uitgang als je zeker bent.';
    return 'Wat links binnenkomt, moet rechts verder.';
  }

  function standaardMelding(): string {
    const stap = spel.fase.keten;
    const rond = volgorde.length > 0 && stap >= volgorde.length;
    const aanZet = volgorde[stap];
    if (nr === FASE.LAMP) {
      if (rond) return 'Het teken ging heen en terug.';
      return aanZet === ik
        ? 'Jij bent aan zet: lang kort lang.'
        : `${aanZet ? postNaam(aanZet) : ''} is aan zet.`;
    }
    if (nr === FASE.KLIK) {
      if (rond) return 'Iedereen is er nog.';
      if (!volgorde.slice(stap).includes(ik)) return 'Doorgegeven. Blijf stil.';
      return eerste ? 'Begin jij maar.' : 'Kijk naar je buren.';
    }
    if (nr === FASE.STEMPELS) {
      if (veld('ok-p7')) return 'Alles staat juist.';
      return veld('p7-juist')
        ? `Het seinhuis heeft ${veld('p7-juist')} van de ${allePosten(keten).length} juist.`
        : '';
    }
    const deur = Number(veld('deur'));
    if (!deur) return '';
    if (deur === vrijeDeur(spel.code)) return 'Fons is buiten.';
    return deurWacht() > 0
      ? `Soldaten bij uitgang ${deur}. Fons kan net terug naar binnen.`
      : 'Fons wacht. Probeer het opnieuw.';
  }

  const deurWacht = () => FOUT_WACHT_MS - (serverNu() - (spel.tijd['deur'] ?? 0));
  const deurLijst = nr === FASE.DEUR ? uitgangen(true) : null;
  const p7 = nr === FASE.STEMPELS ? p7Vak() : null;

  function bij(): void {
    // Iemand gaf het teken door: een oude opmerking klopt dan niet meer.
    if (spel.fase.keten !== vorigeKeten) melding = '';
    vorigeKeten = spel.fase.keten;
    if (nr === FASE.LAMP) {
      zetTekst(titel, 'De lamp');
      zetTekst(
        klok,
        `Stap ${Math.min(spel.fase.keten + 1, volgorde.length)} van ${volgorde.length}`,
      );
    } else if (nr === FASE.KLIK) {
      zetTekst(titel, 'Klik.');
      zetTekst(
        klok,
        `De lijn is weer vrij over ${klokTekst(KLIK_MS - (serverNu() - spel.fase.start))}`,
      );
    } else {
      const { praten, nogMs } = praatStand();
      zetTekst(titel, praten ? 'Praten mag even.' : 'Niet praten.');
      zetTekst(
        klok,
        praten ? `Nog ${klokTekst(nogMs)}` : `Even praten mag weer over ${klokTekst(nogMs)}`,
      );
      document.body.classList.toggle('praten', praten);
    }
    if (deurLijst) {
      const goed = Number(veld('deur')) === vrijeDeur(spel.code);
      const dicht = goed || (!!veld('deur') && deurWacht() > 0);
      deurLijst.querySelectorAll('button').forEach(k => (k.disabled = dicht));
    }
    zetTekst(meldEl, melding || standaardMelding());
    // Posten die ver weg zitten, zien zo dat er iets gebeurt.
    const bezig = keten.filter(
      p =>
        p !== ik &&
        p !== buren.links &&
        p !== buren.rechts &&
        serverNu() - (spel.lampen[p]?.t ?? 0) < 4000,
    );
    zetTekst(
      verderop,
      bezig.length
        ? `Verderop: ${bezig.map(p => postNaam(p).toLowerCase()).join(', ')} seint.`
        : '',
    );
    p7?.bij?.();
  }
  bij();

  return {
    el: maak(
      'section',
      { class: `lampscherm${p7 ? ' met-tekens' : ''}`, id: 'scherm-lamp' },
      maak('div', { class: 'lamp-kop' }, titel, klok),
      maak('div', { class: 'buren' }, ...ramen),
      opdrachtEl,
      ...(deurLijst ? [deurLijst] : []),
      ...(p7 ? [p7.el] : []),
      seinkaart(),
      maak(
        'div',
        { class: 'zenden' },
        meldEl,
        eigen,
        lampKnop,
        maak('span', { class: 'zacht' }, 'Tik is kort, inhouden is lang'),
        verderop,
      ),
    ),
    bij,
    ontvang: (post, lamp) => ontvangers.get(post)?.ontvang(lamp),
    weg: () => {
      zender.wis();
      ontvangers.forEach(o => o.nieuweFase(Infinity));
      document.body.classList.remove('praten');
    },
  };
}
