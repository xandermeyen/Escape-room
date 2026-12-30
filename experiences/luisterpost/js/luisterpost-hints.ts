/**
 * luisterpost-hints.ts: de hints, drie stappen per puzzel. De derde geeft de
 * oplossing. Een stap komt pas op het scherm als iemand erom vraagt, en dan
 * ziet de hele groep hem.
 */
import type { Aantal } from './luisterpost-regels.ts';

type Stappen = readonly [string, string, string];

export const HINTS: Record<string, Stappen> = {
  p0: [
    'Je ziet enkel de ramen van je buren. Wacht tot het teken bij jou is.',
    'Lang is de lamp even inhouden, kort is een tik.',
    'Hou in, tik, hou in. Wacht dan even, zodat het teken vertrekt.',
  ],
  p1: [
    'Iemand anders heeft een kaartje dat bij jouw deur past.',
    'Lees elk jullie kaartje voor. Wie klopt er drie keer kort?',
    'Het seinhuis houdt de deur dicht, want dat zijn soldaten. De wolwinkel (Godelieve) en de pastorie (Fons) doen open.',
  ],
  p2: [
    'Zeg eerst elk wat je ziet, en pas dan wat het is.',
    'Op het blad in de pastorie staat wat een lantaarn betekent: elke tiende wagon heeft er een.',
    'Tel tien per lantaarn en doe er de wagons na de laatste lantaarn bij. Uur en kant komen van het seinhuis (en de molen), de lading van de zolder en het blad.',
  ],
  p3: [
    'Elke uitgang heeft een nummer. Wat zegt de seinkaart over cijfers?',
    'De eerste post ziet soldaten bij drie uitgangen. Welke blijft er over?',
    'De eerste post zendt het nummer zonder soldaten, met evenveel keer kort. Elke post geeft precies dat door, en de pastorie kiest die uitgang.',
  ],
  p4: [
    'De regel over jouw voorwerp hangt bij iemand anders. Lees ze om de beurt voor.',
    'Hoe laat is het in het seinhuis, en hoe laat in de wolwinkel?',
    'Weg moeten: de duivenkorf, de landkaart en de krant zonder stempel, en met vijf spelers ook de verrekijker in de molen. De klok in de wolwinkel moet op 22u10.',
  ],
  p5: [
    'Begin met de aantallen, niet met de uren.',
    'Hoeveel scheelt Haacht telkens met jullie? Lees wat Juul onderaan schreef.',
    'Haacht loopt een uur achter: 17u30, 18u15, 20u15 en 19u50 horen bij trein 1, 2, 3 en 4. Muizen meldde niets over trein 1. Londerzeel hangt gewoon op volgorde.',
  ],
  p6: [
    'Drie posten hebben een stuk van de sleutel: de sjaal, het breiboekje en de kleurenkaart.',
    'Voor welk seizoen is deze sjaal? En klopt hij met het papier van Irma?',
    'Ribbels zijn tientallen, gaatjes eenheden: 30, 12, 10 en 28. Irma kende dus de waarheid. Haar papier is veranderd in de offerblok.',
  ],
  p7: [
    'Hebben jullie allemaal hetzelfde blad? Leg ze eens naast elkaar.',
    'Welke volgorde is voor iedereen gelijk? Het alfabet, bijvoorbeeld. Spreek ook af wiens teken eerst komt.',
    'De zolder ziet de toren, de wolwinkel de gans, het seinhuis het wiel en de pastorie de ster. Met vijf spelers ziet de molen de maan.',
  ],
  p8: [
    'Wat leer je als je alle drie hetzelfde vertelt?',
    'Zeg van elkaar welke plaats je kiest. Dat ziet niemand op zijn scherm.',
    'Geef Godelieve, Juul en Fons elk een andere plaats. Waar er soldaten opduiken, zit het lek.',
  ],
  p9: [
    'Zonder rekenen passen er twee plaatsen. Dat kan niet.',
    'Waar woont Frieda, en hoe laat is het daar? De almanak weet het.',
    'Tel veertig minuten bij de uren van Frieda. Enkel Ravels past dan: 2u00 Duitse tijd.',
  ],
  p10: [
    'Kijk naar alle lampen, niet naar één.',
    'Wacht een volledige ronde af voor je begint. Het gevaar komt altijd in dezelfde volgorde.',
    'Doe je lamp uit zodra jouw gevaar dichtbij komt, en weer aan als het weg is. Wie kruipt, zet alleen stappen als alle lampen branden, twee of drie per ronde.',
  ],
};

/** Met drie spelers is er geen seinhuis. Deze hints komen dan in de plaats. */
export const HINTS_MET_DRIE: Record<string, Stappen> = {
  p1: [
    HINTS.p1[0],
    HINTS.p1[1],
    'De zolder houdt de deur dicht, want dat zijn soldaten. De wolwinkel (Godelieve) en de pastorie (Fons) doen open.',
  ],
  p2: [
    HINTS.p2[0],
    HINTS.p2[1],
    'Tel tien per lantaarn en doe er de wagons na de laatste lantaarn bij. Het uur komt van de pastorie, de kant van de zolder, de lading van de zolder en het blad.',
  ],
  p4: [
    HINTS.p4[0],
    'Hoe laat is het in de pastorie, en hoe laat in de wolwinkel?',
    'Weg moeten: de duivenkorf en de krant zonder stempel. De klok in de wolwinkel moet op 22u10.',
  ],
  p7: [
    HINTS.p7[0],
    HINTS.p7[1],
    'De zolder ziet de toren, de wolwinkel de gans en de pastorie de ster.',
  ],
};

export function hintsVan(puzzel: string, aantal: Aantal): Stappen {
  return (aantal === 3 && HINTS_MET_DRIE[puzzel]) || HINTS[puzzel];
}
