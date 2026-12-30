/**
 * luisterpost-inhoud.ts: wat er in elke kamer ligt en wat je erbij leest.
 *
 * Elke post heeft vaste voorwerpen (KAMERS). Een scène kan een tekst vervangen
 * of iets bijleggen (dingenVoor). Regel uit het concept: elke post heeft in elke
 * puzzel iets dat de groep nodig heeft, met drie, vier en vijf spelers.
 */
import { FASE, POST_NAMEN, verzamelpost, type Aantal, type Post } from './luisterpost-regels.ts';
import type { FiguurId } from './luisterpost-figuren.ts';

export interface Ding {
  id: string;
  naam: string;
  tekst: string;
  /** Plaats op de kamertekening (884 x 510): midden en halve breedte en hoogte. */
  plek?: [x: number, y: number, rx: number, ry: number];
  figuur?: FiguurId;
  /** Hoort bij deze scène: krijgt een merkje. */
  nieuw?: boolean;
}

interface Kamer {
  alt: string;
  dingen: Ding[];
  /** Waar bijgelegde papieren op de tekening liggen. */
  tafel: [x: number, y: number];
}

export const KAMERS: Record<Post, Kamer> = {
  molen: {
    alt: 'De binnenkant van een molen, met een groot tandwiel, een molensteen en een raam met zicht op het spoor.',
    tafel: [700, 340],
    dingen: [
      {
        id: 'raam',
        naam: 'Raam',
        tekst: 'Het spoor, de velden, en heel ver de kerktoren van Mechelen.',
        plek: [174, 214, 118, 104],
      },
      {
        id: 'verrekijker',
        naam: 'Verrekijker',
        tekst: 'Goed glas. Van voor de oorlog.',
        plek: [224, 286, 40, 32],
      },
      {
        id: 'zakken',
        naam: 'Meelzakken',
        tekst: 'Drie. Eentje voelt lichter dan de rest, maar er zit gewoon minder meel in.',
        plek: [136, 420, 92, 78],
      },
      {
        id: 'steen',
        naam: 'Molensteen',
        tekst: 'Stil. Er is al maanden geen graan.',
        plek: [421, 368, 110, 52],
      },
    ],
  },
  zolder: {
    alt: 'Een donkere zolder met een groot raam, een tafel met een olielamp en een duivenkorf in de hoek.',
    tafel: [600, 336],
    dingen: [
      {
        id: 'raam',
        naam: 'Raam',
        tekst: 'Hiervandaan zie je het spoor en de halve gemeente.',
        plek: [448, 176, 180, 112],
      },
      {
        id: 'duivenkorf',
        naam: 'Duivenkorf',
        tekst: 'Leeg. Er plakt nog een veertje aan.',
        plek: [135, 432, 66, 50],
      },
      {
        id: 'breiwerk',
        naam: 'Breiwerk',
        tekst: 'Een begonnen want. De pennen zitten er nog in.',
        plek: [796, 334, 42, 36],
      },
      {
        id: 'stoel',
        naam: 'Stoel',
        tekst: 'Hier zit je straks nog uren. Hij kraakt.',
        plek: [675, 440, 46, 48],
      },
    ],
  },
  wolwinkel: {
    alt: 'Een wolwinkel met rekken vol bollen wol, een toonbank, een wandklok en een deur met een ruitje.',
    tafel: [260, 336],
    dingen: [
      {
        id: 'deur',
        naam: 'Deur',
        tekst: 'Op slot. Door het ruitje zie je een stuk straat en het spoor erachter.',
        plek: [705, 232, 90, 176],
      },
      {
        id: 'klok',
        naam: 'Klok',
        tekst: 'Hij tikt luid. Wie heeft die het laatst gelijkgezet?',
        plek: [365, 124, 52, 98],
      },
      {
        id: 'almanak',
        naam: 'Almanak',
        tekst: 'Van 1917. Vol uren, manen en marktdagen.',
        plek: [293, 354, 54, 24],
      },
      { id: 'breiwerk', naam: 'Breiwerk', tekst: 'Grijze wol, half af.', plek: [152, 340, 54, 36] },
      {
        id: 'rekken',
        naam: 'Rekken',
        tekst: 'Wol in alle kleuren die er nog zijn. Veel grijs.',
        plek: [159, 188, 136, 128],
      },
    ],
  },
  seinhuis: {
    alt: 'Een seinhuis met een grote stationsklok, een rij hendels, een bureau en ramen die uitkijken op het spoor.',
    tafel: [700, 362],
    dingen: [
      {
        id: 'klok',
        naam: 'Klok',
        tekst: 'De stationsklok van Hombeek. Hij loopt op Duitse tijd, dat moet van hen.',
        plek: [442, 150, 66, 66],
      },
      {
        id: 'hendels',
        naam: 'Hendels',
        tekst: 'Zeven hendels, voor de wissels en de seinen.',
        plek: [190, 330, 154, 88],
      },
      {
        id: 'landkaart',
        naam: 'Landkaart',
        tekst: 'De grensstreek, van Essen tot Weelde.',
        plek: [768, 374, 86, 22],
      },
      {
        id: 'lantaarn',
        naam: 'Lantaarn',
        tekst: 'Om te seinen naar de machinist.',
        plek: [563, 342, 32, 46],
      },
      {
        id: 'dienst',
        naam: 'Dienstregeling',
        tekst: 'De treinen van vandaag. De treinen die jullie tellen, staan er niet op.',
        plek: [724, 160, 58, 74],
      },
    ],
  },
  pastorie: {
    alt: 'De woonkamer van de pastorie, met een haard, een kast, kranten op tafel en een kanarie in een kooi.',
    tafel: [700, 330],
    dingen: [
      {
        id: 'krant-links',
        naam: 'Krant links',
        tekst: 'Van eergisteren. Er staat nergens een stempel op.',
        plek: [630, 354, 60, 28],
      },
      {
        id: 'krant-rechts',
        naam: 'Krant rechts',
        tekst: 'Met een rode stempel van de censuur.',
        plek: [766, 354, 60, 28],
      },
      {
        id: 'kanarie',
        naam: 'Kanarie',
        tekst: 'Hij zingt alleen als het stil is.',
        plek: [800, 130, 50, 62],
      },
      { id: 'haard', naam: 'Haard', tekst: 'Papier brandt snel.', plek: [185, 350, 90, 66] },
      {
        id: 'luik',
        naam: 'Luik',
        tekst: 'Naar de kelder. Er staat verse modder op.',
        plek: [420, 470, 100, 30],
      },
    ],
  },
};

// ── P2: de vier treinen ──
export interface Trein {
  uur: string;
  richting: 'west' | 'oost';
  vorm: 'gesloten' | 'zeil' | 'rijtuig';
  lantaarns: number;
  rest: number;
}

/** Wat er voorbijrijdt. Elke post krijgt er maar een stuk van te zien. */
export const TREINEN: Trein[] = [
  { uur: '19u05', richting: 'west', vorm: 'gesloten', lantaarns: 3, rest: 0 },
  { uur: '19u50', richting: 'west', vorm: 'zeil', lantaarns: 1, rest: 2 },
  { uur: '20u40', richting: 'oost', vorm: 'rijtuig', lantaarns: 1, rest: 0 },
  { uur: '21u25', richting: 'west', vorm: 'gesloten', lantaarns: 2, rest: 8 },
];

/** Het uur op de stationsklok, per scène. Bij P2 volgt het uit de trein. */
const UREN: Partial<Record<number, string>> = {
  [FASE.KLOPPEN]: '17u30',
  [FASE.BEZOEK]: '17u35',
  [FASE.AFSPREKEN]: '21u40',
  [FASE.CONTROLE]: '22u10',
  [FASE.RAPPORTEN]: '23u20',
  [FASE.TEKENS]: '0u15',
  [FASE.LOKAAS]: '14u00',
  [FASE.KLOKKEN]: '22u40',
  [FASE.VERTREK]: '23u30',
};

export function uurVan(fase: number, trein: number): string {
  if (fase === FASE.TREINEN) return TREINEN[trein - 1]?.uur ?? '21u25';
  return UREN[fase] ?? '17u00';
}

export function dagVan(fase: number): string {
  return fase >= FASE.LOKAAS ? 'Zaterdag' : fase >= FASE.TEKENS ? 'Vrijdagnacht' : 'Vrijdag';
}

/** De wandklok in de wolwinkel loopt een uur achter, tot iemand hem gelijkzet. */
export function winkelUur(fase: number, trein: number): string {
  const [u, m] = uurVan(fase, trein).split('u').map(Number);
  const verschil = fase > FASE.CONTROLE ? 0 : 1;
  return `${(u - verschil + 24) % 24}u${String(m).padStart(2, '0')}`;
}

// ── P1: kloppen ──
/** Bij wie er geklopt wordt, en hoe. Zonder seinhuis staan de soldaten bij de zolder. */
export function kloppen(aantal: Aantal): Partial<Record<Post, string>> {
  return { wolwinkel: 'LKL', [aantal === 3 ? 'zolder' : 'seinhuis']: 'KKK', pastorie: 'KKL' };
}

// ── P5: de regels van de rapporten ──
export type Rij = 'hombeek' | 'haacht' | 'muizen' | 'londerzeel';

export const RIJEN: { id: Rij; naam: string; wie: string }[] = [
  { id: 'hombeek', naam: 'Hombeek', wie: 'jullie telboek' },
  { id: 'haacht', naam: 'Haacht', wie: 'Juul' },
  { id: 'muizen', naam: 'Muizen', wie: 'Godelieve' },
  { id: 'londerzeel', naam: 'Londerzeel', wie: 'Irma' },
];

export interface Regel {
  id: string;
  rij: Rij;
  uur: string;
  tekst: string;
}

export const REGELS: Regel[] = [
  { id: 'h1', rij: 'hombeek', uur: '19u05', tekst: '30 gesloten' },
  { id: 'h2', rij: 'hombeek', uur: '19u50', tekst: '12 plat, kanonnen' },
  { id: 'h3', rij: 'hombeek', uur: '20u40', tekst: '10 met gewonden' },
  { id: 'h4', rij: 'hombeek', uur: '21u25', tekst: '28 gesloten' },
  { id: 'j1', rij: 'haacht', uur: '17u30', tekst: '30 gesloten' },
  { id: 'j2', rij: 'haacht', uur: '18u15', tekst: '12 plat, zwaar' },
  { id: 'j3', rij: 'haacht', uur: '19u50', tekst: '28 gesloten' },
  { id: 'j4', rij: 'haacht', uur: '20u15', tekst: '10 met rood kruis' },
  { id: 'g1', rij: 'muizen', uur: '19u35', tekst: '12 plat, afgedekt' },
  { id: 'g2', rij: 'muizen', uur: '20u55', tekst: '10 met rood kruis, veel gewonden' },
  { id: 'g3', rij: 'muizen', uur: '21u10', tekst: '28 gesloten' },
  { id: 'niets', rij: 'muizen', uur: '', tekst: 'Niets gemeld' },
  { id: 'i1', rij: 'londerzeel', uur: '19u25', tekst: '30 gesloten' },
  { id: 'i2', rij: 'londerzeel', uur: '20u10', tekst: '12 plat, leeg' },
  { id: 'i3', rij: 'londerzeel', uur: '20u20', tekst: '10 met rood kruis' },
  { id: 'i4', rij: 'londerzeel', uur: '21u45', tekst: '8 gesloten' },
];

/** Welke post welke regels in handen heeft. Met drie en met vijf splitst het telboek. */
export function regelsVan(post: Post, aantal: Aantal): Regel[] {
  const metDrie: Partial<Record<Post, string[]>> = {
    zolder: ['h3', 'h4', 'j1', 'j2', 'j3', 'j4'],
    wolwinkel: ['h1', 'h2', 'g1', 'g2', 'g3', 'niets'],
  };
  const ids: Record<Post, string[]> = {
    molen: ['h1', 'h2'],
    zolder: aantal === 5 ? ['h3', 'h4'] : ['h1', 'h2', 'h3', 'h4'],
    wolwinkel: ['g1', 'g2', 'g3', 'niets'],
    seinhuis: ['j1', 'j2', 'j3', 'j4'],
    pastorie: ['i1', 'i2', 'i3', 'i4'],
    ...(aantal === 3 ? metDrie : {}),
  };
  return REGELS.filter(r => ids[post].includes(r.id));
}

const alsRapport = (rij: Rij) =>
  REGELS.filter(r => r.rij === rij && r.uur)
    .map(r => `${r.uur}  ${r.tekst}`)
    .join('\n');

// ── P7: de tekens ──
export const TEKENS = ['ster', 'wiel', 'sleutel', 'gans', 'toren', 'maan'] as const;
export type Teken = (typeof TEKENS)[number];

/** Iedereen heeft dezelfde zes tekens, maar in een andere volgorde. */
export const BLADEN: Record<Post, Teken[]> = {
  molen: ['wiel', 'maan', 'ster', 'toren', 'gans', 'sleutel'],
  zolder: ['ster', 'wiel', 'sleutel', 'gans', 'toren', 'maan'],
  wolwinkel: ['maan', 'gans', 'toren', 'ster', 'sleutel', 'wiel'],
  seinhuis: ['sleutel', 'toren', 'maan', 'wiel', 'ster', 'gans'],
  pastorie: ['gans', 'ster', 'wiel', 'maan', 'sleutel', 'toren'],
};

export const GEZIEN: Record<Post, Teken> = {
  molen: 'maan',
  zolder: 'toren',
  wolwinkel: 'gans',
  seinhuis: 'wiel',
  pastorie: 'ster',
};

// ── P8: wie spreekt wie ──
export type Verdachte = 'godelieve' | 'juul' | 'fons';
export const VERDACHTEN: Record<Verdachte, { naam: string; wie: string; weet: string }> = {
  godelieve: {
    naam: 'Godelieve',
    wie: 'Verpleegster, post Muizen',
    weet: 'Ze heeft een sleutel van de offerblok. Trein 1 heeft ze gemist, maar toen was ze nog op weg van bij jullie.',
  },
  juul: {
    naam: 'Juul',
    wie: 'Spoorarbeider, post Haacht',
    weet: 'Hij heeft een sleutel van de offerblok. Hij maakt ruzie met iedereen en weigert de Duitse tijd.',
  },
  fons: {
    naam: 'Fons',
    wie: 'Koerier op de fiets',
    weet: 'Hij heeft een sleutel van de offerblok. Nieuwe schoenen, veel vragen, en altijd net te laat.',
  },
};
export function gesprekken(aantal: Aantal): Partial<Record<Post, Verdachte>> {
  return {
    wolwinkel: 'godelieve',
    [aantal === 3 ? 'zolder' : 'seinhuis']: 'juul',
    pastorie: 'fons',
  };
}

// ── P4: wat er weg moet ──
/** Wat elke post kan verbergen. De klok in de wolwinkel kan je ook gelijkzetten. */
export const VERSTOPPEN: Record<Post, string[]> = {
  molen: ['zakken', 'verrekijker', 'steen'],
  zolder: ['stoel', 'duivenkorf', 'breiwerk'],
  wolwinkel: ['breiwerk', 'klok', 'almanak'],
  seinhuis: ['lantaarn', 'dienst', 'landkaart'],
  pastorie: ['kanarie', 'krant-rechts', 'krant-links'],
};

type Bij = Partial<Record<Post, Ding[]>>;
const papier = (id: string, naam: string, tekst: string, figuur?: FiguurId): Ding => ({
  id,
  naam,
  tekst,
  nieuw: true,
  ...(figuur ? { figuur } : {}),
});

/** Een vast voorwerp dat in deze scène iets anders zegt. */
const anders = (id: string, tekst: string, figuur?: FiguurId): Ding => ({
  id,
  naam: '',
  tekst,
  nieuw: true,
  ...(figuur ? { figuur } : {}),
});

const kantVan = (t: Trein): string =>
  t.richting === 'west'
    ? 'richting Dendermonde, naar het westen'
    : 'richting Leuven, naar het oosten';

function bijTreinen(trein: number, aantal: Aantal): Bij {
  const t = TREINEN[trein - 1] ?? TREINEN[0];
  return {
    molen: [
      anders(
        'raam',
        'Van hierboven zie je het verst. De locomotief rijdt voorop.',
        `richting-${t.richting}`,
      ),
    ],
    zolder: [
      anders(
        'raam',
        'Te ver om te tellen, maar de vorm van de wagons zie je goed.',
        `wagon-${t.vorm}`,
      ),
    ],
    wolwinkel: [
      anders(
        'deur',
        'De trein rijdt vlak achter de huizen. In het donker zie je enkel de wagons met een lantaarn, en wat er na de laatste lantaarn nog komt.',
        `lantaarns-${t.lantaarns}-${t.rest}`,
      ),
    ],
    seinhuis: [
      anders('klok', `Het is ${t.uur} op de stationsklok, Duitse tijd.`),
      anders(
        'hendels',
        aantal === 5
          ? 'Het sein staat op doorrijden. Door de stoom zie je niet welke kant de trein uitgaat.'
          : `Het sein staat op doorrijden, ${kantVan(t)}.`,
      ),
    ],
    pastorie: [wagenblad()],
  };
}

const wagenblad = () =>
  papier(
    'wagenblad',
    'Blad met wagons',
    'Van tante Wies. Onderaan staat: “Elke tiende wagon draagt een lantaarn.”',
    'wagenblad',
  );

const DUIVEN = 'Aangeplakt door de bezetter:\n“Duiven en duivenkorven zijn verboden.”';
const KLOKKEN = 'Aangeplakt:\n“Elke klok wijst de Duitse tijd aan.”';
const KIJKERS = 'Aangeplakt door de bezetter:\n“Verrekijkers moeten ingeleverd zijn.”';

const BEIDE_PATRONEN =
  'Winterpatroon: de ribbels zijn de tientallen, de gaatjes de eenheden.\nZomerpatroon: net omgekeerd.';
const ROOSTER = {
  kop: 'Rooster van de patrouilles, in Duitse tijd.',
  weelde: 'Weelde: draad onbewaakt van 0u45 tot 1u15.',
  essen: 'Essen: draad onbewaakt van 2u00 tot 2u30.',
  ravels: 'Ravels: draad onbewaakt van 1u50 tot 2u10.',
};

const rapportHaacht = () =>
  papier(
    'rapport',
    'Rapport Haacht',
    `Van Juul.\n${alsRapport('haacht')}\nOnderaan: “Op mijn klok. Niet op die van hen.”`,
  );
const rapportMuizen = () =>
  papier('rapport', 'Rapport Muizen', `Van Godelieve.\n${alsRapport('muizen')}`);
const rapportLonderzeel = () =>
  papier('rapport', 'Rapport Londerzeel', `Van Irma.\n${alsRapport('londerzeel')}`);
const kleurenkaart = () =>
  papier('kleuren', 'Kleurenkaart', 'Voor wie een sjaal wil lezen.', 'kleuren');
const sjaal = () =>
  papier(
    'sjaal',
    'Sjaal',
    'Van Irma, uit Londerzeel. Haar zus bracht hem rechtstreeks. Aan de sjaal hangt een label: “wintergoed”.',
    'sjaal',
  );
const achterkant = () =>
  papier(
    'achterkant',
    'Achterkant',
    'De weg van dit papier:\nIrma schrijft het thuis.\nVanaf middernacht: in de offerblok in Mechelen.\nOm 4u: verzegeld opgehaald.\nOm 5u: in de pastorie, zegel nog heel.',
  );
const notaVanFrieda = () =>
  papier(
    'nota',
    'Nota van Frieda',
    '“Ik sta klaar aan mijn kant, tien minuten lang:\nWeelde om 0u50\nRavels om 1u20\nEssen om 2u05\nLiefs vanuit Nederland, Frieda.”',
  );

/**
 * Met drie spelers is er geen seinhuis. Wat daar lag, is hier verdeeld zodat iedereen
 * ongeveer evenveel heeft. Een post die hier niet staat, heeft hetzelfde als met vier.
 */
function dingenMetDrie(fase: number, trein: number): Bij {
  const t = TREINEN[trein - 1] ?? TREINEN[0];
  switch (fase) {
    case FASE.KLOPPEN:
      return {
        zolder: [
          papier(
            'kaartje',
            'Kaartje',
            'Er staat op:\n“Fons klopt kort kort lang.\nGodelieve klopt lang kort lang.”',
          ),
        ],
      };
    case FASE.TREINEN:
      return {
        zolder: [
          anders(
            'raam',
            `Te ver om te tellen, maar de vorm van de wagons zie je goed. De trein rijdt ${kantVan(t)}.`,
            `wagon-${t.vorm}`,
          ),
        ],
        pastorie: [
          wagenblad(),
          papier('horloge', 'Zakhorloge', `Van meneer pastoor. Het is ${t.uur}, Duitse tijd.`),
        ],
      };
    case FASE.CONTROLE:
      return {
        pastorie: [
          papier('regel', 'Regel', KLOKKEN),
          papier('horloge', 'Zakhorloge', 'Tien over tien, Duitse tijd. Dat loopt juist.'),
        ],
      };
    case FASE.RAPPORTEN:
      return {
        zolder: [
          papier('telboek', 'Telboek', 'Bladzijde 2, van trein 3 en 4. Hang ze op het bord.'),
          rapportHaacht(),
          papier('patroon', 'Breiboekje', BEIDE_PATRONEN),
        ],
        wolwinkel: [
          papier('telboek', 'Telboek', 'Bladzijde 1, van trein 1 en 2. Hang ze op het bord.'),
          rapportMuizen(),
          sjaal(),
        ],
        pastorie: [rapportLonderzeel(), achterkant(), kleurenkaart()],
      };
    case FASE.KLOKKEN: {
      const { kop, weelde, essen, ravels } = ROOSTER;
      return {
        zolder: [papier('rooster', 'Rooster', [kop, weelde, essen, ravels].join('\n'))],
        pastorie: [
          notaVanFrieda(),
          papier(
            'landkaart',
            'Landkaart',
            'De grensstreek, van Essen tot Ravels. Duid hier aan waar en wanneer jullie oversteken.',
          ),
        ],
      };
    }
    default:
      return {};
  }
}

function bijgelegdeDingen(fase: number, aantal: Aantal, trein: number): Bij {
  const vijf = aantal === 5;
  switch (fase) {
    case FASE.KLOPPEN: {
      const soldaten = papier(
        'kaartje',
        'Kaartje',
        'In het handschrift van tante Wies:\n“Soldaten kloppen drie keer kort.”',
      );
      const fons = papier('kaartje', 'Kaartje', 'Er staat op:\n“Fons klopt kort kort lang.”');
      return {
        molen: [fons],
        zolder: [vijf ? soldaten : fons],
        wolwinkel: [
          papier('kaartje', 'Kaartje', 'Er staat op:\n“Juul klopt kort lang kort kort.”'),
          anders('deur', 'Iemand met een sjaal om. Meer zie je niet door het ruitje.'),
        ],
        seinhuis: [papier('kaartje', 'Kaartje', 'Er staat op:\n“Godelieve klopt lang kort lang.”')],
        pastorie: vijf ? [] : [soldaten],
      };
    }
    case FASE.BEZOEK:
      return {
        wolwinkel: [
          papier(
            'godelieve',
            'Godelieve',
            'Ze staat nog in haar uniform. “Ik blijf maar even, ik moet op tijd terug in Muizen zijn.”',
          ),
        ],
        pastorie: [
          papier(
            'fons',
            'Fons',
            'Hij veegt zijn schoenen af. Nieuwe schoenen. “Hoeveel posten zijn jullie eigenlijk?”',
          ),
        ],
      };
    case FASE.TREINEN:
      return bijTreinen(trein, aantal);
    case FASE.CONTROLE:
      return {
        molen: [papier('regel', 'Regel', DUIVEN)],
        zolder: [
          papier('regel', 'Regel', 'Aangeplakt:\n“Kranten enkel met de stempel van de censuur.”'),
        ],
        wolwinkel: [
          papier('regel', 'Regel', vijf ? KIJKERS : DUIVEN),
          anders('klok', 'Hij wijst tien over negen aan.'),
        ],
        seinhuis: [
          papier('regel', 'Regel', KLOKKEN),
          anders('klok', 'Tien over tien op de stationsklok. Die klopt, daar zorgen zij voor.'),
        ],
        pastorie: [papier('regel', 'Regel', 'Aangeplakt:\n“Landkaarten moeten ingeleverd zijn.”')],
      };
    case FASE.RAPPORTEN:
      return {
        molen: [
          papier('telboek', 'Telboek', 'Bladzijde 1, van trein 1 en 2. Hang ze op het bord.'),
          papier(
            'patroon',
            'Breiboekje',
            'Zomerpatroon: de gaatjes zijn de tientallen, de ribbels de eenheden.',
          ),
        ],
        zolder: [
          papier(
            'telboek',
            'Telboek',
            vijf
              ? 'Bladzijde 2, van trein 3 en 4. Hang ze op het bord.'
              : 'Van vanavond, in jullie eigen handschrift. Hang de regels op het bord.',
          ),
          papier(
            'patroon',
            'Breiboekje',
            vijf
              ? 'Winterpatroon: de ribbels zijn de tientallen, de gaatjes de eenheden.'
              : BEIDE_PATRONEN,
          ),
        ],
        wolwinkel: [rapportMuizen(), sjaal()],
        seinhuis: [rapportHaacht(), kleurenkaart()],
        pastorie: [rapportLonderzeel(), achterkant()],
      };
    case FASE.LOKAAS:
      return {
        molen: [anders('raam', 'Je ziet hier de watertoren en de brug.')],
        zolder: [
          anders(
            'raam',
            vijf
              ? 'Je ziet hier de steenbakkerij en de hoeve.'
              : 'Je ziet hier de watertoren, de brug, de steenbakkerij en de hoeve.',
          ),
        ],
      };
    case FASE.KLOKKEN: {
      const { kop, weelde, essen, ravels } = ROOSTER;
      return {
        molen: [papier('rooster', 'Rooster', `${kop}\n${weelde}`)],
        zolder: [papier('rooster', 'Rooster', `${kop}\n${vijf ? essen : `${weelde}\n${essen}`}`)],
        wolwinkel: [
          anders(
            'almanak',
            'Bladzijde met de uren:\n“12u in Berlijn is 11u in Brussel, zoals vroeger, en 11u20 in Amsterdam.”',
          ),
        ],
        seinhuis: [
          papier('rooster', 'Rooster', `${kop}\n${ravels}`),
          anders('landkaart', 'De grensstreek. Duid hier aan waar en wanneer jullie oversteken.'),
        ],
        pastorie: [notaVanFrieda()],
      };
    }
    default:
      return {};
  }
}

/** Alles wat een post in deze scène kan bekijken. */
export function dingenVoor(post: Post, fase: number, aantal: Aantal, trein: number): Ding[] {
  const bij = {
    ...bijgelegdeDingen(fase, aantal, trein),
    ...(aantal === 3 ? dingenMetDrie(fase, trein) : {}),
  };
  const extra = bij[post] ?? [];
  const vast = KAMERS[post].dingen.map(ding => {
    const nieuw = extra.find(e => e.id === ding.id);
    return nieuw ? { ...ding, ...nieuw, naam: ding.naam } : { ...ding };
  });
  return [...extra.filter(e => e.naam), ...vast];
}

// ── Wat er bovenaan elke scène staat ──
export interface Kop {
  titel: string;
  uitleg: string;
  wies?: string;
}

const KOPPEN: Partial<Record<number, Kop>> = {
  [FASE.KLOPPEN]: {
    titel: 'Wie klopt daar?',
    uitleg:
      'Vrijdag, half zes. Er wordt op drie deuren tegelijk geklopt. Beslis samen welke open gaan.',
    wies: 'Doe alleen open voor wie je kent.',
  },
  [FASE.BEZOEK]: {
    titel: 'Bezoek',
    uitleg:
      'Fons en Godelieve zijn binnen. Vertel elkaar wie er bij jou staat, en wat je ziet. Je hoeft hier niets in te vullen, het verhaal gaat vanzelf verder.',
    wies: 'Niet te luid. Je weet nooit wie er op de lijn zit.',
  },
  [FASE.TREINEN]: {
    titel: 'Wat rijdt daar voorbij?',
    uitleg: 'Niemand ziet de hele trein. Vertel elkaar wat je ziet en vul samen het telboek in.',
    wies: 'Zeg eerst wat je ziet. Dan pas wat het is.',
  },
  [FASE.AFSPREKEN]: {
    titel: 'Fons moet weg',
    uitleg:
      'Fons zit nog in de pastorie, en er staan soldaten rond het huis. Eén uitgang is vrij. Straks luistert er weer iemand mee, dus spreek nu af hoe jullie het nummer doorgeven.',
  },
  [FASE.CONTROLE]: {
    titel: 'Ze zijn in de straat',
    uitleg:
      'Elk huis wordt doorzocht, en bij elke post ligt er één ding dat problemen geeft. Kies samen wat er weg moet.',
    wies: 'Jullie telboek zit al achter een losse plank. De rest is aan jullie.',
  },
  [FASE.RAPPORTEN]: {
    titel: 'Vier treinen, vier verhalen',
    uitleg:
      'De rapporten van drie andere posten zijn binnen, en er kwam ook een sjaal. Je mag je splitsen: de ene helft het bord, de andere de sjaal.',
    wies: 'Vier dingen op dat bord kloppen niet. Twee daarvan hebben een onschuldige reden.',
  },
  [FASE.TEKENS]: {
    titel: 'Een trein zonder uur',
    uitleg:
      'Zo meteen passeert er een trein die nergens op staat. Elke post zal één teken zien, en {verzamelpost} moet weten welke post welk teken zag. Jullie lampen kennen alleen cijfers van 1 tot 6. Spreek een code af.',
    wies: 'Kijk goed of jullie allemaal hetzelfde blad hebben.',
  },
  [FASE.LOKAAS]: {
    titel: 'Er is een lek',
    uitleg:
      'Drie mensen hebben een sleutel van de offerblok. Vandaag spreken jullie ze elk apart. Zeg waar “het bericht” zogezegd ligt, en hou daarna jullie ramen in het oog.',
    wies: 'Ze weten van elkaar niet wat jullie vertellen. Weten jullie dat wel van elkaar?',
  },
  [FASE.KLOKKEN]: {
    titel: 'Waar en wanneer?',
    uitleg:
      'Vannacht moet het echte bericht onder de draad door. Frieda wacht aan de Nederlandse kant. Zoek de plaats en het uur waarop het kan.',
    wies: 'En vergeet jullie ramen niet.',
  },
  [FASE.VERTREK]: {
    titel: 'Voor jullie vertrekken',
    uitleg:
      'Twee dingen nog. Wie is volgens jullie het lek? En wie van jullie kruipt straks onder de draad?',
    wies: 'Aan de draad is er geen telefoon. Alleen jullie lampen.',
  },
  [FASE.WAAROM]: { titel: 'Het bericht is over de grens', uitleg: '' },
};

export function kopVan(fase: number, aantal: Aantal): Kop | undefined {
  const kop = KOPPEN[fase];
  const post = POST_NAMEN[verzamelpost(aantal)].toLowerCase();
  return kop && { ...kop, uitleg: kop.uitleg.replace('{verzamelpost}', post) };
}
