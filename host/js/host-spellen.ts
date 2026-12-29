/**
 * host-spellen.ts: wat het host-paneel per spel moet weten.
 *
 * Een nieuw spel toevoegen is hier één blok bijschrijven. Het paneel zelf
 * (host.ts) kent geen enkel spel bij naam.
 */
import {
  aantalOpgelost,
  isNooitGeopend,
  isVerlopen,
  type SessieRij,
} from '../../shared/js/host-sessies.ts';
import type { LijstFilter } from '../../shared/js/host-sessielijst.ts';
import type { Versie } from '../../shared/js/versies.ts';
import { DEMO_CODES, isDemoCode } from '../../shared/js/demo.ts';
import { KAMER14_PUZZELS, KAMER14_VERSIES } from '../../experiences/kamer-14/js/kamer14-config.ts';
import {
  foutVeldenDetailsHtml,
  rapportOverzichtHtml,
} from '../../experiences/kamer-14/js/rapport-velden.ts';
import { DUA_PUZZELS, DUA_VERSIES } from '../../experiences/dua/js/dua-config.ts';
import {
  LUISTERPOST_PUZZELS,
  LUISTERPOST_VERSIES,
} from '../../experiences/luisterpost/js/luisterpost-config.ts';
import {
  vatStiltesSamen,
  type SessieData,
} from '../../experiences/luisterpost/js/luisterpost-host.ts';

type Data = Record<string, unknown>;

/** Extra kolom in de sessielijst. `html` moet veilige markup teruggeven. */
export interface ExtraKolom {
  kop: string;
  html: (data: Data) => string;
}

export interface HostSpel {
  /** Zelfde id als `ervaringsId` in de database. */
  id: string;
  naam: string;
  /** Voorvoegsel van nieuwe codes, bv. 'DUA-'. */
  voorvoegsel: string;
  lobbyPad: string;
  /** Alle puzzels, voor nieuwe sessies en de speldata. */
  puzzels: string[];
  /** Puzzels die meetellen in de voortgang (zonder opwarmer). */
  voortgang: string[];
  versies: Versie[];
  /** Rollen in de speldata per sessie: sleutel in de database en naam. */
  rollen: Record<string, string>;
  /** Keuze bij een nieuwe sessie. Eén waarde betekent een vast aantal. */
  spelers: { keuzes: number[]; standaard: number };
  demo: { code: string; aantalSpelers?: number; uitleg: string; links: [string, string][] };
  /** Blok onder de speldata-tegels (veilige markup). */
  extraSamenvatting?: (sessies: Data[]) => string;
  extraKolom?: ExtraKolom;
  extraFilter?: LijstFilter;
  /** Eigen kaart met naam en waarde per regel. */
  extraKaart?: { titel: string; uitleg: string; regels: (sessies: Data[]) => [string, string][] };
}

interface Rapport {
  ingediend?: boolean;
  fouten?: unknown;
}

function heeftRapport(data: Data): boolean {
  const rapport = data['rapport'] as Rapport | undefined;
  return (
    rapport?.ingediend === true || (typeof rapport?.fouten === 'number' && rapport.fouten >= 1)
  );
}

// Veilig: vaste markup, en foutVeldenDetailsHtml escapet zelf.
function rapportHtml(data: Data): string {
  const rapport = data['rapport'] as Rapport | undefined;
  const fout = typeof rapport?.fouten === 'number' ? rapport.fouten : 0;
  const badge = rapport?.ingediend
    ? '<span class="badge-klaar"><i class="bi bi-check2 me-1"></i>Ingediend</span>'
    : fout >= 2
      ? '<span class="badge-verlopen"><i class="bi bi-x-lg me-1"></i>Vermist</span>'
      : fout === 1
        ? '<span class="zacht">1 keer fout</span>'
        : '<span class="zacht">-</span>';
  return badge + foutVeldenDetailsHtml(data);
}

const ROL_WISSEL = "Op de spelerpagina's wissel je met één klik van rol.";

export const SPELLEN: readonly HostSpel[] = [
  {
    id: 'kamer-14',
    naam: 'Kamer 14',
    voorvoegsel: '',
    lobbyPad: '/experiences/kamer-14/',
    puzzels: KAMER14_PUZZELS,
    voortgang: KAMER14_PUZZELS,
    versies: KAMER14_VERSIES,
    rollen: { a: 'A', b: 'B' },
    spelers: { keuzes: [2], standaard: 2 },
    demo: {
      code: DEMO_CODES['kamer-14'],
      uitleg: ROL_WISSEL,
      links: [
        ['Open als Speler A', 'speler-a.html?sessie=DEMO-K14'],
        ['Open als Speler B', 'speler-b.html?sessie=DEMO-K14'],
        ['Lobby', '?sessie=DEMO-K14'],
      ],
    },
    extraSamenvatting: rapportOverzichtHtml,
    extraKolom: { kop: 'Rapport', html: rapportHtml },
    extraFilter: { id: 'rapport', label: 'Met rapport', past: ({ data }) => heeftRapport(data) },
  },
  {
    id: 'dua',
    naam: 'D.U.A.',
    voorvoegsel: 'DUA-',
    lobbyPad: '/experiences/dua/',
    puzzels: DUA_PUZZELS,
    // P0 (het zegel) is de opwarmer en telt niet mee.
    voortgang: DUA_PUZZELS.filter(p => p !== 'p0'),
    versies: DUA_VERSIES,
    rollen: { '1934': '1934', '2034': '2034' },
    spelers: { keuzes: [2, 3, 4], standaard: 4 },
    demo: {
      code: DEMO_CODES['dua'],
      aantalSpelers: 4,
      uitleg: ROL_WISSEL,
      links: [
        ['Open als 1934', 'speler-1934.html?sessie=DEMO-DUA&rol=schrijver'],
        ['Open als 2034', 'speler-2034.html?sessie=DEMO-DUA&rol=archivaris'],
        ['Lobby', '?sessie=DEMO-DUA'],
      ],
    },
  },
  {
    id: 'luisterpost',
    naam: 'De Luisterpost',
    voorvoegsel: 'LUI-',
    lobbyPad: '/experiences/luisterpost/',
    puzzels: LUISTERPOST_PUZZELS,
    // P0 (de lamp) is de opwarmer en telt niet mee.
    voortgang: LUISTERPOST_PUZZELS.filter(p => p !== 'p0'),
    versies: LUISTERPOST_VERSIES,
    // Een hint geldt hier voor de hele groep, dus er is maar één rol.
    rollen: { groep: 'Groep' },
    spelers: { keuzes: [3, 4, 5], standaard: 4 },
    demo: {
      code: DEMO_CODES['luisterpost'],
      aantalSpelers: 3,
      uitleg: 'Open de drie posten elk in een eigen tabblad: zo toon je het spel alleen.',
      links: [
        ['Zolder', '?sessie=DEMO-LUI&post=zolder'],
        ['Wolwinkel', '?sessie=DEMO-LUI&post=wolwinkel'],
        ['Seinhuis en pastorie', '?sessie=DEMO-LUI&post=pastorie'],
        ['Lobby', '?sessie=DEMO-LUI'],
      ],
    },
    extraKaart: {
      titel: 'De stiltes en het einde',
      uitleg: 'Over alle echte sessies die gestart zijn.',
      regels: sessies => vatStiltesSamen(sessies as SessieData[]),
    },
  },
];

export const zoekSpel = (id: string | null | undefined): HostSpel | undefined =>
  SPELLEN.find(s => s.id === id);

/** Bij welk spel hoort een sessie? Zonder ervaringsId is het een oude Kamer 14. */
export const spelVan = (data: Data): HostSpel | undefined =>
  zoekSpel((data['ervaringsId'] as string | undefined) ?? 'kamer-14');

/** ?spel=dua in het adres. Onbekend of leeg betekent "Alles". */
export const spelUitAdres = (zoek: string): HostSpel | undefined =>
  zoekSpel(new URLSearchParams(zoek).get('spel'));

/** Langer duurt een spel niet: wie vroeger startte, is niet meer bezig. */
export const BEZIG_MS = 2 * 60 * 60 * 1000;

export function isUitgespeeld({ data }: SessieRij): boolean {
  const spel = spelVan(data);
  return !!spel && aantalOpgelost(data, spel.voortgang) === spel.voortgang.length;
}

/** Speelt deze groep nu? Gestart in de laatste twee uur en nog niet klaar. */
export function isNuBezig(rij: SessieRij, nu: number = Date.now()): boolean {
  const { data } = rij;
  const start = data['timerGestart'];
  return (
    data['actief'] === true &&
    typeof start === 'number' &&
    nu - start < BEZIG_MS &&
    !isDemoCode(rij.code) &&
    !isVerlopen(data, nu) &&
    !isUitgespeeld(rij)
  );
}

/** Filterknoppen boven de lijst: voor elk spel dezelfde, plus wat eigen is. */
export function filtersVoor(spel?: HostSpel): LijstFilter[] {
  return [
    { id: 'alles', label: 'Alle sessies', past: () => true },
    { id: 'bezig', label: 'Nu bezig', past: rij => isNuBezig(rij) },
    { id: 'uitgespeeld', label: 'Uitgespeeld', past: isUitgespeeld },
    ...(spel?.extraFilter ? [spel.extraFilter] : []),
    {
      id: 'ongeopend',
      label: 'Nooit geopend',
      past: ({ data }) =>
        isNooitGeopend(data, aantalOpgelost(data, spelVan(data)?.voortgang ?? [])),
    },
  ];
}
