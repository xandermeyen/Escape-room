/**
 * luisterpost-slot.ts: alles wat na de draad komt. Dit bestand wordt pas
 * geladen als de groep er is. Let op: het verklapt het hele verhaal.
 */
import type { Stemkeuze } from './luisterpost-regels.ts';

export type EindeId = Stemkeuze | 'verkeerd' | 'bel';

/** Drie regels, zodat iedereen weet waarover er gestemd wordt. */
export const WAAROM: readonly string[] = [
  'Het lek is Godelieve. Zij veranderde het papier van Irma in de offerblok.',
  'Ze schreef dat de kanonnen leeg waren, en van 28 wagons maakte ze er 8.',
  'Ze deed het voor tien Belgische patiënten. Die mag ze houden zolang de Duitsers tevreden zijn.',
];

export const GODELIEVE =
  'Elke trein die jullie melden, wordt gebombardeerd. En daarna liggen die jongens bij mij op zaal. Er zijn er tien van ons bij. Dus ja, ik maakte de treinen kleiner. Maar ik gaf nooit een naam. Nooit.';

export const VERKEERD_WAAROM =
  'Jullie bericht is over de grens. De naam die jullie noemden, staat er ook in.';

export const STEMKEUZES: Record<Stemkeuze, { titel: string; tekst: string }> = {
  aangeven: {
    titel: 'Geef haar aan',
    tekst: 'Het netwerk is veilig. De zaal verliest haar verpleegster.',
  },
  zwijgen: {
    titel: 'Zwijg en werk om haar heen',
    tekst: 'Niemand komt het te weten. Ook de andere posten niet.',
  },
  dubbelspel: {
    titel: 'Laat haar dubbelspel spelen',
    tekst: 'Ze geeft voortaan door wat jullie willen.',
  },
};

export const EINDES: Record<EindeId, { nr: number; titel: string; tekst: string[] }> = {
  aangeven: {
    nr: 1,
    titel: 'De deur dicht',
    tekst: [
      'Jullie gaven haar naam door. Een week later werkte Godelieve niet meer in Muizen, en niemand vroeg waarom.',
      'De offerblok kreeg een nieuw slot. De tien patiënten kregen geen nieuwe verpleegster, en ook geen morfine meer.',
    ],
  },
  zwijgen: {
    nr: 2,
    titel: 'De omweg',
    tekst: [
      'Jullie zwegen. Vanaf die nacht ging alles langs Godelieve heen, en de tien patiënten mochten blijven.',
      'Een maand later werd een post opgerold die van niets wist. Ze hadden jullie waarschuwing nooit gekregen.',
    ],
  },
  dubbelspel: {
    nr: 3,
    titel: 'Het dubbelspel',
    tekst: [
      'Godelieve bleef papieren veranderen, maar nu veranderde ze wat jullie wilden.',
      'Het werkte zolang niemand het merkte. Tante Wies heeft nooit willen zeggen hoe het afliep.',
    ],
  },
  verkeerd: {
    nr: 4,
    titel: 'De verkeerde naam',
    tekst: [
      'Het bericht was over de grens, en jullie waren zeker van jullie zaak.',
      'Maandagavond werd er op de deur van de wolwinkel geklopt. Lang kort lang.',
    ],
  },
  bel: {
    nr: 5,
    titel: 'De bel',
    tekst: [
      'Er klonken laarzen op de trap. Het telboek ging de kachel in, blad na blad.',
      'Tegen de ochtend was de post in Hombeek gewoon een straat met een paar huizen.',
    ],
  },
};

/** Wat er bij "De verkeerde naam" en "De bel" nog uitgelegd wordt. */
export const OPLOSSING: readonly string[] = [
  'Juul weigerde de Duitse tijd. Daarom liepen zijn uren een uur achter.',
  'De sjaal bewees dat Irma de waarheid kende. Haar papier werd veranderd in de offerblok.',
  'Drie mensen hadden een sleutel. Fons smokkelde boter, Juul was gewoon koppig, en Godelieve was het lek.',
];

export const ECHT =
  'Het netwerk De Witte Dame. Gewone mensen die vanuit hun huis treinen telden, ook in Hombeek. De elektrische draad aan de Nederlandse grens. En de drie klokken: in bezet België gold de Duitse tijd, en Nederland liep daar veertig minuten op achter.';

export const VERZONNEN =
  'Deze post, de telefoonlijn tussen de huizen, de lampen, de treinen van vannacht, en iedereen die jullie gesproken hebben.';
