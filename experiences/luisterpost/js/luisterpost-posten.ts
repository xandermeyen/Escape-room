/**
 * luisterpost-posten.ts: welke posten dit toestel heeft, en welke er bezet zijn.
 */
import { claimRol } from '../../../shared/js/session.ts';
import {
  FASE,
  isAantal,
  ketenVoor,
  postenVan,
  schakelVan,
  speeltMee,
  type Aantal,
  type Post,
} from './luisterpost-regels.ts';
import { geefPostVrij } from './luisterpost-sessie.ts';
import { spel, veld } from './luisterpost-spel.ts';

let rollen: Record<string, string> = {};
let geboekt: Aantal = 4;

/** De posten die dit toestel in de database op bezet zette of overnam. */
const vastgehouden = new Set<Post>();

export const isBezet = (post: Post): boolean => rollen[post] === 'bezet';

export function zetRollen(nieuw: Record<string, string>): void {
  rollen = nieuw;
}

/** Het aantal spelers uit de boeking. De groep kan het in de lobby nog aanpassen. */
export function zetGeboektAantal(aantal: number | null): void {
  if (isAantal(aantal)) geboekt = aantal;
}

/** Past de keten en de eigen posten aan het gekozen (of geboekte) aantal spelers aan. */
export function werkAantalBij(): void {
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

/** Een geweigerde claim is geen fout: dan was een ander toestel eerst. */
const claim = (post: Post): void => void claimRol(spel.code, post).catch(() => false);

/**
 * Zolang het spel niet begonnen is, houdt een toestel enkel de posten bezet die het
 * echt heeft: wissel je, dan komt je vorige post vrij. Gaf een ander toestel een post
 * vrij die jij intussen had overgenomen, dan zet dit hem opnieuw op bezet.
 */
export function stemPostenAf(): void {
  if (spel.fase.nr !== FASE.LOBBY) return;
  const nodig = new Set(spel.mijn.map(p => schakelVan(spel.keten, p)));
  for (const post of vastgehouden) {
    if (nodig.has(post)) continue;
    vastgehouden.delete(post);
    void geefPostVrij(spel.code, post);
  }
  for (const post of nodig) {
    vastgehouden.add(post);
    if (!isBezet(post)) claim(post);
  }
}

/** Neemt een of meer posten. Een bezette post kan je overnemen. */
export function neemPosten(posten: Post[]): void {
  for (const post of posten) {
    const schakel = schakelVan(spel.keten, post);
    vastgehouden.add(schakel);
    claim(schakel);
    for (const p of postenVan(spel.keten, schakel)) if (!spel.mijn.includes(p)) spel.mijn.push(p);
  }
  if (!spel.mijn.includes(spel.ik)) spel.ik = spel.mijn[0] ?? spel.ik;
  const params = new URLSearchParams(location.search);
  params.set('post', spel.mijn.join(','));
  history.replaceState(null, '', `?${params.toString()}`);
}
