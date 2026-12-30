/** luisterpost-dom.ts: kleine helpers om het scherm op te bouwen. */
import { reeksInWoorden } from './luisterpost-regels.ts';

type Kind = Node | string | null | undefined | false;
type Eigenschappen = Record<string, string | number | boolean | EventListener | undefined>;

function vul(el: Element, props: Eigenschappen, kinderen: Kind[]): void {
  for (const [naam, waarde] of Object.entries(props)) {
    if (waarde === undefined || waarde === false) continue;
    if (typeof waarde === 'function') el.addEventListener(naam.slice(2), waarde);
    else el.setAttribute(naam, waarde === true ? '' : String(waarde));
  }
  el.append(
    ...kinderen.filter((k): k is Node | string => k !== null && k !== undefined && k !== false),
  );
}

/** maak('button', { class: 'knop', onclick: ... }, 'Tekst') */
export function maak<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Eigenschappen = {},
  ...kinderen: Kind[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  vul(el, props, kinderen);
  return el;
}

export function svg(tag: string, props: Eigenschappen = {}, ...kinderen: Kind[]): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  vul(el, props, kinderen);
  return el;
}

export function knop(tekst: string, bijKlik: () => void, soort = ''): HTMLButtonElement {
  return maak('button', { type: 'button', class: `knop ${soort}`.trim(), onclick: bijKlik }, tekst);
}

/** Zet tekst, enkel als ze verandert (anders leest een schermlezer ze telkens opnieuw). */
export function zetTekst(el: HTMLElement, tekst: string): void {
  if (el.textContent !== tekst) el.textContent = tekst;
}

/** Tekent een reeks als streepjes en blokjes. */
export function schrijfReeks(el: HTMLElement, reeks: string): void {
  if (el.dataset.reeks === reeks) return;
  el.dataset.reeks = reeks;
  el.setAttribute('aria-label', reeks ? reeksInWoorden(reeks) : 'nog niets');
  el.replaceChildren(...[...reeks].map(c => maak('i', { class: c === 'L' ? 'lang' : 'kort' })));
}

export function maakReeks(reeks: string): HTMLSpanElement {
  const el = maak('span', { class: 'reeks', role: 'img' });
  schrijfReeks(el, reeks);
  return el;
}

/** 75000 wordt "1:15". */
export function klokTekst(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function sluitMelding(): void {
  document.getElementById('nieuws')?.remove();
}

/** Een melding bovenaan, voor nieuws dat de hele groep aangaat. */
export function toonMelding(titel: string, tekst: string): void {
  sluitMelding();
  const balk = maak(
    'div',
    { id: 'nieuws', class: 'nieuws', role: 'status' },
    maak('div', {}, maak('strong', {}, titel), maak('span', {}, tekst)),
    maak(
      'button',
      { type: 'button', class: 'sluit', 'aria-label': 'Sluit', onclick: () => balk.remove() },
      '×',
    ),
  );
  document.body.append(balk);
  setTimeout(() => balk.remove(), 14_000);
}

/**
 * Houdt het scherm aan, want tijdens een stilte kijk je lang zonder te tikken.
 * Werkt enkel via https; lukt het niet, dan speelt alles gewoon verder.
 */
export function houdSchermWakker(): void {
  const vraag = () => {
    if (document.visibilityState !== 'visible') return;
    void navigator.wakeLock?.request('screen').catch(() => undefined);
  };
  vraag();
  document.addEventListener('visibilitychange', vraag);
}

/**
 * Kopieert de link. Via http (bv. `pnpm dev --host` op je eigen wifi) bestaat
 * het klembord niet; dan staat de link klaar om zelf te kopiëren.
 */
export async function kopieer(tekst: string, knopEl: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(tekst);
  } catch {
    window.prompt('Kopieer deze link', tekst);
    return;
  }
  const oud = knopEl.textContent;
  knopEl.textContent = 'Gekopieerd';
  setTimeout(() => (knopEl.textContent = oud), 1800);
}
