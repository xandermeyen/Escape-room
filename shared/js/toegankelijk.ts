/**
 * toegankelijk.ts — kleine helpers zodat klikbare elementen die geen
 * <button> zijn (kaarten, tabs, zones) ook met het toetsenbord werken.
 */

/** Focus, rol "button" en Enter/spatie als klik. Idempotent. */
export function maakKlikbaar(el: HTMLElement | SVGElement, label?: string): void {
  if (el.dataset.klikbaar === '1') return;
  el.dataset.klikbaar = '1';
  if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
  if (label && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', label);
  el.addEventListener('keydown', (e: Event) => {
    const toets = (e as KeyboardEvent).key;
    if (toets !== 'Enter' && toets !== ' ') return;
    e.preventDefault();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}
