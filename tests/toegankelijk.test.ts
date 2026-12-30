import { describe, it, expect, vi } from 'vitest';
import { maakKlikbaar } from '../shared/js/toegankelijk.ts';

describe('maakKlikbaar', () => {
  it('maakt een div focusbaar en klikbaar met Enter en spatie', () => {
    document.body.innerHTML = '<div id="kaart"></div>';
    const kaart = document.getElementById('kaart')!;
    const klik = vi.fn();
    kaart.addEventListener('click', klik);
    maakKlikbaar(kaart, 'Kies Speler A');
    maakKlikbaar(kaart); // tweede keer: geen dubbele handler
    expect(kaart.getAttribute('role')).toBe('button');
    expect(kaart.getAttribute('tabindex')).toBe('0');
    expect(kaart.getAttribute('aria-label')).toBe('Kies Speler A');
    kaart.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    kaart.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
    kaart.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(klik).toHaveBeenCalledTimes(2);
  });
});
