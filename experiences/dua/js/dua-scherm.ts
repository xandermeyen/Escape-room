/**
 * dua-scherm.ts: welke stukken staan er nu op tafel?
 *
 * Per tijdperk één tabel. Een stuk verschijnt pas als het nodig is en klapt dicht
 * als het klaar is, zodat een speler altijd ziet wat de volgende stap is. De
 * volgorde van de puzzels zelf staat in DUA_VRIJGAVE (dua-config.ts).
 *
 * In de HTML staan de stukken standaard op `verborgen`: zo flitst er bij het laden
 * niets voorbij dat nog geheim is.
 */
import { HAMERS_GOED, type DuaState } from './dua-session.ts';
import { ontgrendeld, type PuzzelStatus } from './dua-ui.ts';
import { tekst } from './dua-tekst.ts';

export interface Stand {
  puzzels: PuzzelStatus;
  dua: DuaState;
  /** 1934 schrijft al lang aan de laatste brief: 2034 mag alvast verder. */
  briefWachtVoorbij?: boolean;
}

export interface StukRegel {
  id: string;
  /** `was`: stond het stuk er al? Voor stukken die blijven liggen na hun aanleiding. */
  zichtbaar: (s: Stand, was: boolean) => boolean;
  /** Klaar: het stuk klapt dicht tot zijn titel. */
  klaar?: (s: Stand) => boolean;
}

/** Is de brief al verstuurd, dan was de machine per definitie heel. */
export const machineHersteld = (dua: DuaState): boolean =>
  dua.hamers === HAMERS_GOED || !!dua.brief?.verstuurd;

const open =
  (nr: number) =>
  ({ puzzels }: Stand): boolean =>
    ontgrendeld(puzzels, nr);
const af =
  (puzzel: string) =>
  ({ puzzels }: Stand): boolean =>
    !!puzzels[puzzel];
const hersteld = ({ dua }: Stand): boolean => machineHersteld(dua);
const briefFase = (s: Stand): boolean => open(1)(s) && hersteld(s);

export const STUKKEN_1934: readonly StukRegel[] = [
  { id: 's-zegel', zichtbaar: () => true, klaar: af('p0') },
  { id: 's-hamers', zichtbaar: open(1), klaar: hersteld },
  { id: 's-brief', zichtbaar: briefFase, klaar: af('p1') },
  // De hints van P1 gelden voor de machine én de brief, dus ze staan los van beide.
  { id: 's-hints-p1', zichtbaar: s => open(1)(s) && !af('p1')(s) },
  { id: 's-kluis', zichtbaar: open(2), klaar: af('p2') },
  { id: 's-route', zichtbaar: open(3), klaar: af('p3') },
  { id: 's-kamer', zichtbaar: open(4), klaar: af('p4') },
  { id: 's-pin', zichtbaar: open(5), klaar: af('p5') },
  { id: 's-brief14', zichtbaar: af('p5') },
];

export const STUKKEN_2034: readonly StukRegel[] = [
  { id: 's-zegel', zichtbaar: () => true, klaar: af('p0') },
  { id: 's-verslag', zichtbaar: open(1), klaar: hersteld },
  { id: 's-archief', zichtbaar: briefFase },
  { id: 's-doorslag', zichtbaar: briefFase, klaar: af('p1') },
  { id: 's-kluis', zichtbaar: open(2), klaar: af('p2') },
  { id: 's-getuigen', zichtbaar: open(3), klaar: af('p3') },
  {
    // Duikt pas op als 1934 in de werkkamer staat, en blijft daarna liggen: na een
    // mislukte poging is de kamerklok weer leeg.
    id: 's-huiszoeking',
    zichtbaar: (s, was) =>
      open(4)(s) && (was || !!s.dua.kamerEinde || !!s.dua.verstopPlek || af('p4')(s)),
    klaar: af('p4'),
  },
  { id: 's-museum', zichtbaar: open(4), klaar: af('p4') },
  { id: 's-notitie', zichtbaar: af('p4') },
  { id: 's-stadsarchief', zichtbaar: open(5), klaar: af('p5') },
  { id: 's-pin', zichtbaar: open(5), klaar: af('p5') },
  // Sfeer en easter eggs: pas als de groep op gang is.
  { id: 's-lam', zichtbaar: af('p1') },
  { id: 's-briefkaart', zichtbaar: af('p1') },
  { id: 's-zoekertje', zichtbaar: af('p1') },
  // Eerst de brief van 1934, dan pas het rapport: anders vraagt het rapport naar
  // iets dat 2034 nog niet kan weten.
  { id: 's-brief14', zichtbaar: af('p5') },
  {
    id: 's-rapport',
    zichtbaar: s => af('p5')(s) && (!!s.dua.brief14?.klaar || !!s.briefWachtVoorbij),
  },
];

function zetIngeklapt(stuk: HTMLElement, knop: HTMLButtonElement, dicht: boolean): void {
  stuk.classList.toggle('ingeklapt', dicht);
  knop.setAttribute('aria-expanded', String(!dicht));
  knop.textContent = dicht ? tekst().ui.stukOpen : tekst().ui.stukDicht;
}

/** Eerste keer klaar: titel blijft staan, met een knop om het stuk terug te lezen. */
function klapDicht(stuk: HTMLElement): void {
  const hadFocus = stuk.contains(document.activeElement);
  const knop = document.createElement('button');
  knop.type = 'button';
  knop.className = 'stuk-klap';
  const titel = stuk.querySelector('h3');
  if (titel) {
    titel.id ||= `${stuk.id}-titel`;
    knop.setAttribute('aria-describedby', titel.id);
  }
  knop.addEventListener('click', () =>
    zetIngeklapt(stuk, knop, !stuk.classList.contains('ingeklapt')),
  );
  if (titel) titel.after(knop);
  else stuk.prepend(knop);
  stuk.classList.add('klaar');
  zetIngeklapt(stuk, knop, true);
  if (hadFocus) knop.focus({ preventScroll: true });
}

/** Een gereset spel (demo) begint weer met open stukken. */
function klapWeerOpen(stuk: HTMLElement): void {
  stuk.querySelector('.stuk-klap')?.remove();
  stuk.classList.remove('ingeklapt', 'klaar');
}

/**
 * Tekent de tafel. Geeft de ids terug die net verschenen (leeg bij de eerste keer,
 * zodat een herlaad niets aankondigt).
 */
export function maakScherm(regels: readonly StukRegel[]): (stand: Stand) => string[] {
  const zichtbaar = new Set<string>();
  const dicht = new Set<string>();
  let eerste = true;

  return stand => {
    const nieuw: string[] = [];
    for (const { id, zichtbaar: magZien, klaar } of regels) {
      const stuk = document.getElementById(id);
      if (!stuk) continue;

      const was = zichtbaar.has(id);
      const nu = magZien(stand, was);
      stuk.classList.toggle('verborgen', !nu);
      if (nu && !was) {
        zichtbaar.add(id);
        if (!eerste) nieuw.push(id);
      } else if (!nu) zichtbaar.delete(id);

      const isKlaar = !!klaar?.(stand);
      if (isKlaar && !dicht.has(id)) {
        dicht.add(id);
        klapDicht(stuk);
      } else if (!isKlaar && dicht.delete(id)) klapWeerOpen(stuk);
    }
    eerste = false;
    return nieuw;
  };
}

/** Brengt het eerste nieuwe stuk in beeld en licht alle nieuwe even op. */
export function toonNieuw(ids: string[]): void {
  const stukken = ids.flatMap(id => document.getElementById(id) ?? []);
  for (const stuk of stukken) {
    stuk.classList.add('nieuw');
    stuk.addEventListener('animationend', () => stuk.classList.remove('nieuw'), { once: true });
  }
  const rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  stukken[0]?.scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'start' });
}
