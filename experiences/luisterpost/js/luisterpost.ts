/**
 * luisterpost.ts: De Luisterpost, het hele spel op één pagina.
 *
 * De stand komt volledig uit Firebase. Geen toestel is de baas: elk toestel
 * probeert de volgende scène te starten zodra ze klaar is, en een transactie
 * laat er één door. Herladen, een ander toestel nemen of een post overnemen kan
 * dus op elk moment.
 */
import '../../../shared/js/sentry.ts';
import { requireEl } from '../../../shared/js/utils.ts';
import { authReady } from '../../../shared/js/auth.ts';
import { koppelServerTijd, serverNu, zorgStartTijd } from '../../../shared/js/timer.ts';
import {
  bewaakSessieGesloten,
  claimRol,
  haalAantalSpelers,
  luisterNaarRollen,
  luisterNaarStatus,
  markeerGeopend,
  normaliseerSessieCode,
  puzzelVoltooid,
  valideerSessie,
} from '../../../shared/js/session.ts';
import { registreerHint, registreerVrijgaves } from '../../../shared/js/speldata.ts';
import { meetSpel } from '../../../shared/js/meet.ts';
import { LUISTERPOST_PUZZELS, LUISTERPOST_VRIJGAVE } from './luisterpost-config.ts';
import {
  houdSchermWakker,
  klokTekst,
  knop,
  kopieer,
  maak,
  toonMelding,
  zetTekst,
} from './luisterpost-dom.ts';
import { bouwDraad } from './luisterpost-draad.ts';
import { bouwStemming, bouwWaarom, toonEinde } from './luisterpost-einde.ts';
import {
  effect,
  isGedempt,
  klik,
  klop,
  spreekEens,
  stopStem,
  wisselGeluid,
  zetSfeer,
} from './luisterpost-geluid.ts';
import { HINTS } from './luisterpost-hints.ts';
import { KLOPPEN, KOPPEN, dagVan, uurVan } from './luisterpost-inhoud.ts';
import { bouwKamer } from './luisterpost-kamer.ts';
import { koppelZender } from './luisterpost-lamp.ts';
import { bord, bouwWerk } from './luisterpost-puzzels.ts';
import {
  DEUREN,
  FASE,
  KLIK_MS,
  POST_NAMEN,
  SPEELTIJD_MS,
  isAantal,
  isPost,
  isStil,
  ketenVoor,
  postenVan,
  praatDuur,
  schakelVan,
  speeltMee,
  vrijeDeur,
  zendVolgorde,
  type Aantal,
  type Post,
} from './luisterpost-regels.ts';
import {
  geefPostVrij,
  haalStand,
  luisterNaarFase,
  luisterNaarLamp,
  luisterNaarTijden,
  luisterNaarVelden,
  naarVolgendeFase,
} from './luisterpost-sessie.ts';
import {
  isKlaar,
  losOp,
  naamKlopt,
  postNaam,
  spel,
  treinNu,
  val,
  veld,
  verder,
  zet,
  type Deel,
} from './luisterpost-spel.ts';
import { bouwLamp, seinkaart, tekenblad, uitgangen } from './luisterpost-stilte.ts';

const params = new URLSearchParams(location.search);
const scherm = requireEl('scherm');

const ROL: Record<Post, [rol: string, uitleg: string]> = {
  molen: ['Molenaar', 'Jij ziet het verst.'],
  zolder: ['Waarnemer', 'Jij telt de treinen.'],
  wolwinkel: ['Winkelier', 'Bij jou komt volk over de vloer.'],
  seinhuis: ['Seinwachter', 'Jij kent het uur.'],
  pastorie: ['Huishoudster', 'Jij verbergt mensen en papieren.'],
};

function toonFout(tekst: string): void {
  scherm.replaceChildren(
    maak(
      'section',
      { id: 'scherm-fout', class: 'midden' },
      maak('h1', {}, 'Deze link werkt niet'),
      maak('p', {}, tekst),
      maak('a', { class: 'knop', href: '/luisterpost/' }, 'Naar De Luisterpost'),
    ),
  );
}

// ── Starten ───────────────────────────────────────────────
let rollen: Record<string, string> = {};
let geboekt: Aantal = 4;

async function start(): Promise<void> {
  spel.code = normaliseerSessieCode(params.get('sessie') ?? '');
  if (!spel.code)
    return toonFout(
      'Vraag de link opnieuw aan wie geboekt heeft. De code hoort in de link te staan.',
    );
  await authReady;
  if (!(await valideerSessie(spel.code)))
    return toonFout('Deze sessie bestaat niet of is gesloten.');
  const stand = await haalStand(spel.code);
  if (!stand) return toonFout('Deze code hoort bij een ander spel van Bureau X.');
  void markeerGeopend(spel.code);
  await koppelServerTijd();
  const n = await haalAantalSpelers(spel.code);
  if (isAantal(n)) geboekt = n;
  spel.velden = stand.velden ?? {};
  spel.tijd = stand.tijd ?? {};
  spel.fase = stand.fase;
  spel.lampen = stand.lamp ?? {};
  zetAantal();

  const gevraagd = (params.get('post') ?? '')
    .split(',')
    .filter(isPost)
    .filter(p => speeltMee(spel.keten, p));
  if (gevraagd.length) neem(gevraagd);

  houdSchermWakker();
  luister();
  setInterval(tik, 250);
  tik();
}

function zetAantal(): void {
  const gekozen = Number(veld('aantal'));
  spel.aantal = isAantal(gekozen) ? gekozen : geboekt;
  spel.keten = ketenVoor(spel.aantal);
  spel.mijn = spel.mijn.filter(p => speeltMee(spel.keten, p));
  // Van vier naar drie: wie de pastorie heeft, krijgt er het seinhuis bij.
  spel.mijn = [
    ...new Set(spel.mijn.flatMap(p => postenVan(spel.keten, schakelVan(spel.keten, p)))),
  ];
  if (!spel.mijn.includes(spel.ik)) spel.ik = spel.mijn[0] ?? spel.ik;
}

/** De posten die dit toestel in de database op bezet zette of overnam. */
const vastgehouden = new Set<Post>();

/**
 * Zolang het spel niet begonnen is, houdt een toestel enkel de posten bezet die het
 * echt heeft: wissel je, dan komt je vorige post vrij. Gaf een ander toestel een post
 * vrij die jij intussen had overgenomen, dan zet dit hem opnieuw op bezet.
 */
function stemPostenAf(): void {
  if (spel.fase.nr !== FASE.LOBBY) return;
  const nodig = new Set(spel.mijn.map(p => schakelVan(spel.keten, p)));
  for (const p of vastgehouden) {
    if (nodig.has(p)) continue;
    vastgehouden.delete(p);
    void geefPostVrij(spel.code, p);
  }
  for (const p of nodig) {
    vastgehouden.add(p);
    if (rollen[p] !== 'bezet') void claimRol(spel.code, p).catch(() => false);
  }
}

/** Neemt een of meer posten. Een bezette post kan je overnemen. */
function neem(posten: Post[]): void {
  for (const p of posten) {
    vastgehouden.add(schakelVan(spel.keten, p));
    void claimRol(spel.code, schakelVan(spel.keten, p)).catch(() => false);
    for (const q of postenVan(spel.keten, schakelVan(spel.keten, p)))
      if (!spel.mijn.includes(q)) spel.mijn.push(q);
  }
  if (!spel.mijn.includes(spel.ik)) spel.ik = spel.mijn[0];
  params.set('post', spel.mijn.join(','));
  history.replaceState(null, '', `?${params.toString()}`);
}

let puzzelStatus: Record<string, boolean> | null = null;
const hersteld = new Set<string>();

/** Viel de verbinding net weg toen een puzzel opgelost werd? Dan meldt een ander toestel hem. */
function herstelPuzzels(): void {
  if (!puzzelStatus) return;
  for (const p of LUISTERPOST_PUZZELS) {
    if (!isKlaar(p) || puzzelStatus[p] || hersteld.has(p)) continue;
    hersteld.add(p);
    setTimeout(() => {
      if (!puzzelStatus?.[p]) void puzzelVoltooid(spel.code, Number(p.slice(1)));
      hersteld.delete(p);
    }, 2000);
  }
}

let lampDeel: ReturnType<typeof bouwLamp> | null = null;

function luister(): void {
  const { code } = spel;
  luisterNaarFase(code, f => {
    if (!f) return;
    spel.fase = f;
    tik();
  });
  luisterNaarVelden(code, v => {
    spel.velden = v ?? {};
    zetAantal();
    stemPostenAf();
    tik();
  });
  luisterNaarTijden(code, t => {
    spel.tijd = t ?? {};
    tik();
  });
  for (const p of Object.keys(POST_NAMEN) as Post[]) {
    luisterNaarLamp(code, p, lamp => {
      if (lamp) spel.lampen[p] = lamp;
      lampDeel?.ontvang(p, lamp);
    });
  }
  luisterNaarRollen(code, r => {
    rollen = r;
    stemPostenAf();
    tik();
  });
  luisterNaarStatus(code, status => {
    puzzelStatus = status;
    registreerVrijgaves(code, status, LUISTERPOST_VRIJGAVE);
  });
  bewaakSessieGesloten(code, () => {
    if (spel.fase.nr < FASE.EINDE) toonFout('De sessie is gesloten door de host.');
  });
}

// ── Lobby ─────────────────────────────────────────────────
function bouwLobby(): Deel {
  const posten = maak('ul', { class: 'posten', id: 'posten' });
  const status = maak('p', { id: 'lobby-stand', role: 'status' });
  const start = knop('Iedereen is er, start', verder, 'hoofd');
  start.id = 'btn-start';
  const aantallen = [3, 4, 5].map(n => {
    const k = knop(`${n} spelers`, () => zet('aantal', String(n)));
    k.dataset.aantal = String(n);
    return k;
  });
  const oefen = bouwOefenlamp();
  let getekend = '';
  return {
    el: maak(
      'section',
      { class: 'lobby', id: 'scherm-lobby' },
      maak('h1', {}, 'Kies je post'),
      maak(
        'p',
        {},
        'Bel elkaar nu al op. Iedereen neemt een andere post op een eigen toestel, en niemand deelt zijn scherm. Straks zie je enkel wat er in jouw huis ligt.',
      ),
      maak(
        'div',
        { class: 'kiesrij', role: 'group', 'aria-label': 'Aantal spelers' },
        ...aantallen,
      ),
      posten,
      status,
      maak(
        'div',
        { class: 'knoppen' },
        knop('Kopieer de link', () => void deelLink()),
        start,
      ),
      oefen.el,
    ),
    weg: oefen.weg,
    bij: () => {
      aantallen.forEach(k =>
        k.setAttribute('aria-pressed', String(Number(k.dataset.aantal) === spel.aantal)),
      );
      const bezet = spel.keten.filter(p => rollen[p] === 'bezet').length;
      const alle = bezet >= spel.keten.length;
      start.disabled = !alle || !spel.mijn.length;
      zetTekst(
        status,
        alle
          ? 'Alle posten zijn bezet.'
          : `${bezet} van de ${spel.keten.length} posten ${bezet === 1 ? 'is' : 'zijn'} bezet.${spel.keten.length > 3 ? ' Zijn jullie met minder? Kies hierboven een ander aantal.' : ''}`,
      );
      const nu = `${spel.aantal}/${spel.mijn.join()}/${spel.keten.map(p => rollen[p] ?? '').join()}`;
      if (nu === getekend) return;
      getekend = nu;
      posten.replaceChildren(
        ...spel.keten.map(p => {
          const mijn = spel.mijn.includes(p);
          const vol = rollen[p] === 'bezet';
          const k = knop(mijn ? 'Jouw post' : vol ? 'Bezet, overnemen' : 'Neem deze post', () => {
            spel.mijn = [];
            neem([p]);
            stemPostenAf();
            tik();
          });
          k.dataset.post = p;
          k.setAttribute('aria-pressed', String(mijn));
          return maak(
            'li',
            { class: vol ? 'bezet' : '' },
            maak('span', { class: 'huis', 'aria-hidden': 'true' }),
            maak('strong', {}, postNaam(p)),
            maak('span', { class: 'zacht' }, ROL[p][0]),
            maak('span', {}, ROL[p][1]),
            k,
          );
        }),
      );
    },
  };
}

/** Oefenen met de lamp terwijl je wacht. Blijft op dit toestel. */
function bouwOefenlamp(): Deel {
  const reeks = maak('span', { class: 'reeks', role: 'img', 'aria-label': 'Nog niets' });
  const uitleg = maak('p', { role: 'status' }, 'Tik voor kort, hou in voor lang.');
  const lamp = maak('button', { type: 'button', class: 'lamp klein' }, 'Lamp');
  const zender = koppelZender({
    knop: lamp,
    begin: null,
    nu: () => Date.now(),
    zend: () => undefined,
    toon: r =>
      reeks.replaceChildren(...[...r].map(c => maak('i', { class: c === 'L' ? 'lang' : 'kort' }))),
    gesloten: sein => {
      zetTekst(
        uitleg,
        typeof sein === 'number'
          ? `Dat is een ${sein}.`
          : {
              roep: 'Dat betekent: ben je daar? Of als antwoord: ja, zend maar.',
              begrepen: 'Dat betekent: begrepen.',
              opnieuw: 'Dat betekent: opnieuw, ik ben niet mee.',
              onleesbaar: 'Dat staat niet op de kaart. Probeer nog eens.',
            }[sein],
      );
    },
  });
  return {
    el: maak(
      'div',
      { class: 'oefenen' },
      maak('div', {}, maak('h2', {}, 'Oefen alvast met de lamp'), seinkaart()),
      maak('div', { class: 'zenden' }, uitleg, reeks, lamp),
    ),
    weg: zender.wis,
  };
}

function deelLink(): Promise<void> {
  const link = `${location.origin}${location.pathname}?sessie=${encodeURIComponent(spel.code)}`;
  return kopieer(link, document.activeElement as HTMLElement);
}

// ── Hints ─────────────────────────────────────────────────
const HINTS_BIJ: Partial<Record<number, [puzzel: string, naam: string][]>> = {
  [FASE.LAMP]: [['p0', '']],
  [FASE.KLOPPEN]: [['p1', '']],
  [FASE.TREINEN]: [['p2', '']],
  [FASE.AFSPREKEN]: [['p3', '']],
  [FASE.DEUR]: [['p3', '']],
  [FASE.CONTROLE]: [['p4', '']],
  [FASE.RAPPORTEN]: [
    ['p5', 'voor het bord'],
    ['p6', 'voor de sjaal'],
  ],
  [FASE.TEKENS]: [['p7', '']],
  [FASE.STEMPELS]: [['p7', '']],
  [FASE.LOKAAS]: [['p8', '']],
  [FASE.KLOKKEN]: [
    ['p9', ''],
    ['p8', 'over de val'],
  ],
  [FASE.DRAAD]: [['p10', '']],
};

function bouwHints(): Deel {
  const blokken = (HINTS_BIJ[spel.fase.nr] ?? []).map(([puzzel, naam]) => {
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
    bij: () => {
      for (const { puzzel, naam, lijst, k } of blokken) {
        const stap = Number(veld(`hint-${puzzel}`) || 0);
        while (lijst.children.length < stap)
          lijst.append(maak('li', {}, HINTS[puzzel][lijst.children.length]));
        k.hidden = stap >= 3;
        zetTekst(
          k,
          `${stap === 2 ? 'Toon de oplossing' : 'Toon een hint'}${naam ? ` ${naam}` : ''} (${stap + 1} van 3)`,
        );
      }
    },
  };
}

// ── Scènes ────────────────────────────────────────────────
let toonBord = false;

function bouwKamerScene(): Deel {
  const kop = KOPPEN[spel.fase.nr];
  const kamer = bouwKamer();
  const metBord = spel.fase.nr === FASE.RAPPORTEN;
  const bordDeel = metBord ? bord() : null;
  const hints = bouwHints();
  const vak = maak('div', { class: 'werkvak' });
  let werk = bouwWerk();
  let trein = treinNu();
  if (werk) vak.append(werk.el);
  const tabs = (['Kamer', 'Bord'] as const).map(naam =>
    knop(naam, () => {
      toonBord = naam === 'Bord';
      bij();
    }),
  );

  function bij(): void {
    if (spel.fase.nr === FASE.TREINEN && treinNu() !== trein) {
      trein = treinNu();
      werk = bouwWerk();
      vak.replaceChildren(...(werk ? [werk.el] : []));
      effect('trein');
    }
    kamer.bij?.();
    werk?.bij?.();
    bordDeel?.bij?.();
    hints.bij?.();
    if (bordDeel) {
      kamer.el.hidden = toonBord;
      bordDeel.el.hidden = !toonBord;
      tabs[0].setAttribute('aria-pressed', String(!toonBord));
      tabs[1].setAttribute('aria-pressed', String(toonBord));
    }
  }
  return {
    el: maak(
      'section',
      { class: 'speelveld' },
      maak(
        'div',
        { class: 'hoofd' },
        bordDeel && maak('div', { class: 'tabs', role: 'group', 'aria-label': 'Wissel' }, ...tabs),
        kamer.el,
        bordDeel?.el,
        kop?.wies && maak('p', { class: 'wies' }, maak('strong', {}, 'Tante Wies'), kop.wies),
      ),
      maak(
        'aside',
        {},
        maak('h1', {}, kop?.titel ?? ''),
        maak('p', { class: 'uitleg' }, kop?.uitleg ?? ''),
        kamer.detail,
        vak,
        hints.el,
      ),
    ),
    bij,
  };
}

/** Afspreken voor een stilte. Pas verder als iedereen klaar is. */
function bouwAfspraak(): Deel {
  const kop = KOPPEN[spel.fase.nr];
  const nr = spel.fase.nr;
  const naam = (p: Post) => `klaar-${nr}-${p}`;
  const ik = schakelVan(spel.keten, spel.ik);
  const status = maak('p', { role: 'status', class: 'zacht' });
  const hints = bouwHints();
  let sinds = 0;
  const k = knop(
    'Wij zijn klaar',
    () => {
      if (veld(naam(ik)) === '1') return verder();
      sinds = Date.now();
      zet(naam(ik), '1');
    },
    'hoofd',
  );
  k.id = 'btn-klaar';
  return {
    el: maak(
      'section',
      { class: 'midden' },
      maak('h1', {}, kop?.titel ?? ''),
      maak('p', {}, kop?.uitleg ?? ''),
      nr === FASE.AFSPREKEN ? uitgangen(false) : tekenblad(spel.ik),
      kop?.wies && maak('p', { class: 'wies' }, maak('strong', {}, 'Tante Wies'), kop.wies),
      seinkaart(),
      maak('div', { class: 'knoppen' }, k),
      status,
      hints.el,
    ),
    bij: () => {
      hints.bij?.();
      const n = spel.keten.filter(p => veld(naam(p)) === '1').length;
      const zelf = veld(naam(ik)) === '1';
      const lang = zelf && Date.now() - sinds > 20_000;
      k.disabled = zelf && !lang;
      zetTekst(k, lang ? 'Start zonder de rest' : zelf ? 'Wachten op de rest' : 'Ik ben klaar');
      zetTekst(
        status,
        `${n} van de ${spel.keten.length} zijn klaar. Daarna mag niemand nog praten.`,
      );
      if (n >= spel.keten.length) verder();
    },
  };
}

function metHints(deel: Deel): Deel {
  const hints = bouwHints();
  return {
    el: maak('div', {}, deel.el, hints.el),
    bij: () => {
      deel.bij?.();
      hints.bij?.();
    },
    weg: deel.weg,
  };
}

async function bouwScene(): Promise<Deel> {
  lampDeel = null;
  switch (spel.fase.nr) {
    case FASE.LAMP:
    case FASE.KLIK:
    case FASE.DEUR:
    case FASE.STEMPELS:
      lampDeel = bouwLamp();
      return spel.fase.nr === FASE.KLIK ? lampDeel : metHints(lampDeel);
    case FASE.AFSPREKEN:
    case FASE.TEKENS:
      return bouwAfspraak();
    case FASE.DRAAD:
      return metHints(bouwDraad());
    case FASE.WAAROM:
      return bouwWaarom();
    case FASE.STEMMING:
      return bouwStemming();
    default:
      return bouwKamerScene();
  }
}

/** Wat er bij het begin van een scène te horen en te melden is. */
function opening(vorige: number | null): void {
  const nr = spel.fase.nr;
  const { code } = spel;
  if (vorige !== null) stopStem();
  zetSfeer(nr === FASE.DRAAD ? 'draad' : isStil(nr) ? null : 'nacht');
  // Na herladen val je midden in een scène: dan geen meldingen meer.
  if (vorige === null && serverNu() - spel.fase.start > 8000) return;
  if (nr === FASE.LAMP) spreekEens('begin', code);
  if (nr === FASE.KLOPPEN) {
    const ritme = KLOPPEN[spel.ik];
    if (ritme) setTimeout(() => klop(ritme), 800);
  }
  if (nr === FASE.BEZOEK) {
    effect('deur');
    if (spel.mijn.includes('wolwinkel')) spreekEens('bezoek', code);
  }
  if (nr === FASE.KLIK) {
    klik();
    effect('laarzen');
  }
  if (nr === FASE.DEUR || nr === FASE.STEMPELS) klik();
  if (nr === FASE.TREINEN || nr === FASE.STEMPELS) effect('trein');
  if (nr === FASE.AFSPREKEN) {
    spreekEens('fons', code);
    toonMelding('Het telboek klopt.', 'Vier treinen, en jullie hebben ze alle vier.');
  }
  if (nr === FASE.CONTROLE) {
    spreekEens('controle', code);
    const zond = spel.keten
      .slice(0, -1)
      .map(p => `${postNaam(p).toLowerCase()} ${spel.lampen[p]?.cijfer || 'niets'}`);
    toonMelding(
      `Fons is buiten, langs ${DEUREN[vrijeDeur(code) - 1]}.`,
      `Wat er langs de lampen ging: ${zond.join(', ')}. Pogingen: ${veld('deur-poging') || 1}.`,
    );
  }
  if (nr === FASE.RAPPORTEN)
    toonMelding('Ze zijn weg.', 'De patrouille vond niets. Om vijf uur komen de rapporten binnen.');
  if (nr === FASE.TEKENS)
    toonMelding('Londerzeel is vervalst.', 'Iemand met een sleutel heeft het papier veranderd.');
  if (nr === FASE.LOKAAS) {
    spreekEens('lokaas', code);
    toonMelding(
      'Alle tekens zijn gestempeld.',
      'Het seinhuis heeft ze allemaal. Dat gaat mee in het bericht.',
    );
  }
}

// ── De lus ────────────────────────────────────────────────
let scene: Deel | null = null;
let sceneSleutel = '';
let vorigeFase: number | null = null;
let bezigMetBouwen = false;
let laatsteDuw = 0;
let eersteRond = 0;
let nietsGezegd = 0;

/** Vanzelf naar de volgende scène. Elk toestel probeert het, een transactie kiest. */
function duw(): void {
  if (Date.now() - laatsteDuw < 1500) return;
  laatsteDuw = Date.now();
  void naarVolgendeFase(spel.code, spel.fase.nr);
}

function automaat(): void {
  const { nr, start, keten } = spel.fase;
  const verstreken = serverNu() - start;
  const rond = keten >= zendVolgorde(spel.keten, nr).length;
  switch (nr) {
    case FASE.LAMP:
      if (!rond) return void (eersteRond = 0);
      losOp('p0');
      eersteRond ||= Date.now();
      if (Date.now() - eersteRond > 2000) duw();
      return;
    case FASE.KLOPPEN:
      return void (isKlaar('p1') && duw());
    case FASE.BEZOEK:
      return void (verstreken >= praatDuur(start) && duw());
    case FASE.KLIK:
      return void (verstreken >= KLIK_MS && duw());
    case FASE.TREINEN:
      return void (isKlaar('p2') && duw());
    case FASE.DEUR:
      if (Number(veld('deur')) !== vrijeDeur(spel.code)) return;
      losOp('p3');
      if (serverNu() - (spel.tijd['deur'] ?? 0) > 2500) duw();
      return;
    case FASE.CONTROLE:
      return void (isKlaar('p4') && duw());
    case FASE.RAPPORTEN:
      return void (isKlaar('p5') && isKlaar('p6') && duw());
    case FASE.STEMPELS:
      return void (isKlaar('p7') && duw());
    case FASE.LOKAAS:
      if (['godelieve', 'juul', 'fons'].every(v => veld(`lokaas-${v}`))) {
        losOp('p8');
        duw();
      }
      return;
    case FASE.KLOKKEN: {
      const v = val();
      if (v.plaats && !v.bewijst && nietsGezegd !== (spel.tijd['val'] ?? 1)) {
        nietsGezegd = spel.tijd['val'] ?? 1;
        spreekEens('niets', `${spel.code}-${nietsGezegd}`);
      }
      return void (isKlaar('p9') && v.bewijst && serverNu() - start > 1000 && duw());
    }
    case FASE.DRAAD:
      return void (isKlaar('p10') && serverNu() - (spel.tijd['stap'] ?? 0) > 3000 && duw());
    case FASE.STEMMING:
      return void (!naamKlopt() && duw());
  }
}

function tekenKop(): void {
  const { nr } = spel.fase;
  zetTekst(requireEl('kop-post'), spel.mijn.length === 1 ? postNaam(spel.ik) : '');
  const inKeten = isStil(nr) || nr === FASE.LAMP || nr === FASE.STEMMING;
  const tabs = inKeten ? [...new Set(spel.mijn.map(p => schakelVan(spel.keten, p)))] : spel.mijn;
  const el = requireEl('kop-tabs');
  const nu = `${tabs.join()}/${spel.ik}`;
  if (el.dataset.stand !== nu) {
    el.dataset.stand = nu;
    el.replaceChildren(
      ...(tabs.length > 1
        ? tabs.map(p => {
            const k = knop(inKeten ? postNaam(p) : POST_NAMEN[p], () => {
              spel.ik = p;
              tik();
            });
            k.dataset.tab = p;
            const actief = inKeten ? schakelVan(spel.keten, spel.ik) === p : spel.ik === p;
            k.setAttribute('aria-pressed', String(actief));
            return k;
          })
        : []),
    );
  }
  const metUur = nr >= FASE.KLOPPEN && nr < FASE.DRAAD && !isStil(nr);
  zetTekst(
    requireEl('kop-uur'),
    metUur
      ? `${dagVan(nr)}, ${uurVan(nr, treinNu())}`
      : nr === FASE.LOBBY
        ? `Sessie ${spel.code}`
        : '',
  );
  zetTekst(
    requireEl('kop-tijd'),
    spel.klokStart && nr < FASE.WAAROM
      ? klokTekst(SPEELTIJD_MS - (serverNu() - spel.klokStart))
      : '',
  );
}

let klokGevraagd = false;

function tik(): void {
  const { nr } = spel.fase;
  herstelPuzzels();
  if (nr === FASE.LOBBY || spel.mijn.length === 0) {
    if (sceneSleutel !== 'lobby') {
      scene?.weg?.();
      sceneSleutel = 'lobby';
      scene = bouwLobby();
      scherm.replaceChildren(scene.el);
    }
    scene?.bij?.();
    tekenKop();
    return;
  }
  // De klok loopt vanaf het einde van de oefenronde.
  if (nr >= FASE.KLOPPEN && !spel.klokStart && !klokGevraagd) {
    klokGevraagd = true;
    void zorgStartTijd(spel.code).then(t => {
      spel.klokStart = t;
      klokGevraagd = false;
      if (t && serverNu() - t < 5000) meetSpel('game_start', spel.code);
    });
  }
  if (nr === FASE.EINDE) {
    scene?.weg?.();
    scene = null;
    tekenKop();
    if (spel.klokStart || klokGevraagd === false) void toonEinde();
    return;
  }
  if (spel.klokStart && nr < FASE.WAAROM && serverNu() - spel.klokStart > SPEELTIJD_MS) {
    if (!isKlaar('bel')) {
      zet('ok-bel', '1');
      spreekEens('bel', spel.code);
    }
    scene?.weg?.();
    scene = null;
    void toonEinde(true);
    return;
  }

  const sleutel = `${nr}/${spel.ik}/${spel.keten.join()}/${spel.mijn.join()}`;
  if (sleutel !== sceneSleutel && !bezigMetBouwen) {
    bezigMetBouwen = true;
    const nieuweFase = vorigeFase !== nr;
    void bouwScene()
      .then(deel => {
        scene?.weg?.();
        scene = deel;
        sceneSleutel = sleutel;
        document.body.classList.toggle('stil', isStil(nr));
        scherm.replaceChildren(deel.el);
        if (nieuweFase) {
          opening(vorigeFase);
          vorigeFase = nr;
          scrollTo(0, 0);
          deel.el.querySelector<HTMLElement>('h1')?.setAttribute('tabindex', '-1');
          deel.el.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
        }
      })
      .finally(() => {
        bezigMetBouwen = false;
        tik();
      });
    return;
  }
  if (bezigMetBouwen) return;
  scene?.bij?.();
  tekenKop();
  automaat();
}

// ── Kopknoppen en hulp ────────────────────────────────────
const geluidKnop = requireEl('btn-geluid');
const tekenGeluid = () => {
  zetTekst(geluidKnop, isGedempt() ? 'Geluid uit' : 'Geluid aan');
  geluidKnop.setAttribute('aria-pressed', String(!isGedempt()));
};
geluidKnop.addEventListener('click', () => {
  wisselGeluid();
  tekenGeluid();
});
tekenGeluid();

const hulp = requireEl<HTMLDialogElement>('hulp');
requireEl('hulp-seinkaart').append(seinkaart());
requireEl('btn-hulp').addEventListener('click', () => {
  requireEl('hulp-posten').replaceChildren(
    ...spel.keten
      .filter(p => spel.mijn.length > 0 && !spel.mijn.includes(p))
      .map(p => {
        const k = knop(postNaam(p), () => {
          neem([p]);
          hulp.close();
          tik();
        });
        k.dataset.overnemen = p;
        return k;
      }),
  );
  hulp.showModal();
});
requireEl('hulp-sluit').addEventListener('click', () => hulp.close());

void start().catch((err: unknown) => {
  console.error('Luisterpost laden mislukt:', err);
  toonFout('Er is geen verbinding. Herlaad de pagina.');
});
