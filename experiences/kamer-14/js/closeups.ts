/**
 * closeups.ts: een voorwerp in de tekening (data-open="id") opent een close-up
 * (<dialog class="closeup">). Sluiten kan met een knop (data-sluit), met Escape of met een
 * klik naast het papier.
 */
function openCloseup(id: string, opener: HTMLElement, bijOpenen: () => void): void {
  const dialoog = document.getElementById(id) as HTMLDialogElement | null;
  if (!dialoog || dialoog.open) return;
  bijOpenen();
  document.querySelectorAll(`[data-open="${id}"]`).forEach(el => {
    el.classList.remove('nieuw');
    el.classList.add('gezien');
  });
  dialoog.showModal();
  dialoog.addEventListener('close', () => opener.focus(), { once: true });
}

export function initCloseups(bijOpenen: () => void): void {
  document.addEventListener('click', e => {
    const doel = e.target instanceof Element ? e.target : null;
    const opener = doel?.closest<HTMLElement>('[data-open]');
    if (opener) {
      openCloseup(opener.dataset['open'] ?? '', opener, bijOpenen);
      return;
    }
    doel?.closest('[data-sluit]')?.closest('dialog')?.close();
  });
  document.querySelectorAll<HTMLDialogElement>('dialog.closeup').forEach(dialoog => {
    dialoog.addEventListener('click', e => {
      if (e.target === dialoog) dialoog.close();
    });
  });
}
