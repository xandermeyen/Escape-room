/** luisterpost-scherm.ts: kleine schermhelpers voor het prototype. */
import { reeksInWoorden } from './luisterpost-regels.ts';

/** Zet tekst, enkel als ze verandert (anders leest een schermlezer ze telkens opnieuw). */
export function zet(bron: ParentNode, kiezer: string, tekst: string): void {
  const el = bron.querySelector(kiezer);
  if (el && el.textContent !== tekst) el.textContent = tekst;
}

/** Tekent een reeks als streepjes en blokjes. */
export function schrijfReeks(el: HTMLElement, reeks: string): void {
  el.dataset.reeks = reeks;
  el.setAttribute('aria-label', reeks ? reeksInWoorden(reeks) : 'nog niets');
  el.replaceChildren(
    ...[...reeks].map(c =>
      Object.assign(document.createElement('i'), { className: c === 'L' ? 'lang' : 'kort' }),
    ),
  );
}

export function maakReeks(reeks: string): HTMLSpanElement {
  const el = document.createElement('span');
  el.className = 'reeks';
  el.setAttribute('role', 'img');
  schrijfReeks(el, reeks);
  return el;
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
export async function kopieer(tekst: string, knop: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(tekst);
  } catch {
    window.prompt('Kopieer deze link', tekst);
    return;
  }
  const oud = knop.textContent;
  knop.textContent = 'Gekopieerd';
  setTimeout(() => (knop.textContent = oud), 1800);
}
