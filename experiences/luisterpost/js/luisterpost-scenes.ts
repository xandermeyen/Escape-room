/**
 * luisterpost-scenes.ts: alles wat een scène doet, per scène bij elkaar.
 *
 * Wil je een scène aanpassen of er een toevoegen, dan is dit de plek. De teksten staan
 * in luisterpost-inhoud.ts, de lus die de scènes afloopt in luisterpost.ts.
 */
import { serverNu } from '../../../shared/js/timer.ts';
import { maak, toonMelding } from './luisterpost-dom.ts';
import { bouwDraad } from './luisterpost-draad.ts';
import { bouwStemming, bouwWaarom, laadSlotAlvast } from './luisterpost-einde.ts';
import { effect, klik, klop, spreekEens } from './luisterpost-geluid.ts';
import type { HintKnop } from './luisterpost-hintblok.ts';
import { kloppen } from './luisterpost-inhoud.ts';
import { bouwAfspraak, bouwKamerScene } from './luisterpost-kamerscene.ts';
import {
  bord,
  deuren,
  gesprek,
  oversteek,
  rapporten,
  telboeken,
  verstoppen,
  vertrek,
} from './luisterpost-puzzels.ts';
import {
  DEUREN,
  FASE,
  KLIK_MS,
  POST_NAMEN,
  praatDuur,
  verzamelpost,
  vrijeDeur,
  zendVolgorde,
  type FaseNr,
} from './luisterpost-regels.ts';
import {
  isKlaar,
  lokaas,
  losOp,
  naamKlopt,
  spel,
  valStand,
  veld,
  type Deel,
} from './luisterpost-spel.ts';
import { bouwLamp } from './luisterpost-lampscherm.ts';
import { tekenblad, uitgangen } from './luisterpost-stilte.ts';

export interface Scene {
  /** Bouwt het scherm. `hints` zijn de knoppen uit het veld hieronder, al klaar om te plaatsen. */
  bouw: (hints: Deel) => Deel | Promise<Deel>;
  hints?: readonly HintKnop[];
  /** Wat er bij het begin te horen en te melden is. Niet na een herlaad midden in de scène. */
  opening?: () => void;
  /** Loopt mee met de lus, voor scènes die zelf merken dat er iets opgelost is. */
  volgOp?: () => void;
  /**
   * Mag de groep vanzelf naar de volgende scène? Zonder dit gaat ze pas verder als iemand
   * op een knop drukt.
   */
  isAf?: () => boolean;
}

/** De lobby en het einde zijn geen scène: die tekent luisterpost.ts zelf. */
export type SceneNr = Exclude<FaseNr, typeof FASE.LOBBY | typeof FASE.EINDE>;

// Even laten staan wat er net lukte, voor de volgende scène begint.
const NA_LAMP_MS = 2000;
const NA_DEUR_MS = 2500;
const NA_DRAAD_MS = 3000;
const NA_KLOKKEN_MS = 1000;
/** Het kloppen begint pas als de kamer er staat. */
const VOOR_KLOP_MS = 800;

const verstreken = (): number => serverNu() - spel.fase.start;
const sindsTijd = (naam: string): number => serverNu() - (spel.tijd[naam] ?? 0);

function metHints(deel: Deel, hints: Deel): Deel {
  return {
    ...deel,
    el: maak('div', {}, deel.el, hints.el),
    ververs: () => {
      deel.ververs?.();
      hints.ververs?.();
    },
  };
}

const lampMetHints = (hints: Deel): Deel => metHints(bouwLamp(), hints);

// ── P0: de lamp ───────────────────────────────────────────
let lampRondSinds = 0;

function volgLamp(): void {
  const isRond = spel.fase.keten >= zendVolgorde(spel.keten, FASE.LAMP).length;
  if (!isRond) {
    lampRondSinds = 0;
    return;
  }
  losOp('p0');
  lampRondSinds ||= Date.now();
}

// ── P3: de vrije deur ─────────────────────────────────────
const deurIsJuist = (): boolean => Number(veld('deur')) === vrijeDeur(spel.code);

function vertelOverDeDeur(): void {
  const gezonden = spel.keten
    .slice(0, -1)
    .map(p => `${POST_NAMEN[p].toLowerCase()} ${spel.lampen[p]?.cijfer || 'niets'}`);
  toonMelding(
    `Fons is buiten, langs ${DEUREN[vrijeDeur(spel.code) - 1]}.`,
    `Wat er langs de lampen ging: ${gezonden.join(', ')}. Pogingen: ${veld('deur-poging') || 1}.`,
  );
}

// ── P8 en P9: het lokaas en de val ────────────────────────
const iedereenGesproken = (): boolean => Object.values(lokaas()).every(Boolean);

/** Voor welke ronde van de val Tante Wies al zei dat ze niets bewijst. */
let nietsGezegd = 0;

function volgVal(): void {
  const { plaats, bewijst } = valStand();
  const ronde = spel.tijd['val'] ?? 1;
  if (!plaats || bewijst || nietsGezegd === ronde) return;
  nietsGezegd = ronde;
  spreekEens('niets', `${spel.code}-${ronde}`);
}

// ── De scènes ─────────────────────────────────────────────
export const SCENES: Record<SceneNr, Scene> = {
  [FASE.LAMP]: {
    bouw: lampMetHints,
    hints: [{ puzzel: 'p0' }],
    opening: () => spreekEens('begin', spel.code),
    volgOp: volgLamp,
    isAf: () => lampRondSinds > 0 && Date.now() - lampRondSinds > NA_LAMP_MS,
  },
  [FASE.KLOPPEN]: {
    bouw: hints => bouwKamerScene(hints, { werk: deuren }),
    hints: [{ puzzel: 'p1' }],
    opening: () => {
      const ritme = kloppen(spel.aantal)[spel.ik];
      if (ritme) setTimeout(() => klop(ritme), VOOR_KLOP_MS);
    },
    isAf: () => isKlaar('p1'),
  },
  [FASE.BEZOEK]: {
    bouw: hints => bouwKamerScene(hints),
    opening: () => {
      effect('deur');
      if (spel.mijn.includes('wolwinkel')) spreekEens('bezoek', spel.code);
    },
    isAf: () => verstreken() >= praatDuur(spel.fase.start),
  },
  [FASE.KLIK]: {
    bouw: () => bouwLamp(),
    opening: () => {
      klik();
      effect('laarzen');
    },
    isAf: () => verstreken() >= KLIK_MS,
  },
  [FASE.TREINEN]: {
    bouw: hints => bouwKamerScene(hints, { werk: telboeken }),
    hints: [{ puzzel: 'p2' }],
    opening: () => effect('trein'),
    isAf: () => isKlaar('p2'),
  },
  [FASE.AFSPREKEN]: {
    bouw: hints => bouwAfspraak(hints, uitgangen(false)),
    hints: [{ puzzel: 'p3' }],
    opening: () => {
      spreekEens('fons', spel.code);
      toonMelding('Het telboek klopt.', 'Vier treinen, en jullie hebben ze alle vier.');
    },
  },
  [FASE.DEUR]: {
    bouw: lampMetHints,
    hints: [{ puzzel: 'p3' }],
    opening: klik,
    volgOp: () => {
      if (deurIsJuist()) losOp('p3');
    },
    isAf: () => deurIsJuist() && sindsTijd('deur') > NA_DEUR_MS,
  },
  [FASE.CONTROLE]: {
    bouw: hints => bouwKamerScene(hints, { werk: verstoppen }),
    hints: [{ puzzel: 'p4' }],
    opening: () => {
      spreekEens('controle', spel.code);
      vertelOverDeDeur();
    },
    isAf: () => isKlaar('p4'),
  },
  [FASE.RAPPORTEN]: {
    bouw: hints => bouwKamerScene(hints, { werk: rapporten, bord }),
    hints: [
      { puzzel: 'p5', naam: 'voor het bord' },
      { puzzel: 'p6', naam: 'voor de sjaal' },
    ],
    opening: () =>
      toonMelding(
        'Ze zijn weg.',
        'De patrouille vond niets. Om vijf uur komen de rapporten binnen.',
      ),
    isAf: () => isKlaar('p5') && isKlaar('p6'),
  },
  [FASE.TEKENS]: {
    bouw: hints => bouwAfspraak(hints, tekenblad(spel.ik)),
    hints: [{ puzzel: 'p7' }],
    opening: () =>
      toonMelding('Londerzeel is vervalst.', 'Iemand met een sleutel heeft het papier veranderd.'),
  },
  [FASE.STEMPELS]: {
    bouw: lampMetHints,
    hints: [{ puzzel: 'p7' }],
    opening: () => {
      klik();
      effect('trein');
    },
    isAf: () => isKlaar('p7'),
  },
  [FASE.LOKAAS]: {
    bouw: hints => bouwKamerScene(hints, { werk: gesprek }),
    hints: [{ puzzel: 'p8' }],
    opening: () => {
      spreekEens('lokaas', spel.code);
      toonMelding(
        'Alle tekens zijn gestempeld.',
        `${POST_NAMEN[verzamelpost(spel.aantal)]} heeft ze allemaal. Dat gaat mee in het bericht.`,
      );
    },
    volgOp: () => {
      if (iedereenGesproken()) losOp('p8');
    },
    isAf: iedereenGesproken,
  },
  [FASE.KLOKKEN]: {
    bouw: hints => bouwKamerScene(hints, { werk: oversteek }),
    hints: [{ puzzel: 'p9' }, { puzzel: 'p8', naam: 'over de val' }],
    volgOp: volgVal,
    isAf: () => isKlaar('p9') && valStand().bewijst && verstreken() > NA_KLOKKEN_MS,
  },
  [FASE.VERTREK]: {
    bouw: hints => bouwKamerScene(hints, { werk: vertrek }),
  },
  [FASE.DRAAD]: {
    bouw: hints => metHints(bouwDraad(), hints),
    hints: [{ puzzel: 'p10' }],
    opening: laadSlotAlvast,
    isAf: () => isKlaar('p10') && sindsTijd('stap') > NA_DRAAD_MS,
  },
  [FASE.WAAROM]: { bouw: bouwWaarom },
  [FASE.STEMMING]: {
    bouw: bouwStemming,
    // Was de naam verkeerd, dan valt er niets te stemmen.
    isAf: () => !naamKlopt(),
  },
};
