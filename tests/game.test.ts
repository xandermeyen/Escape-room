import { describe, it, expect, vi } from 'vitest';
import { installeerNavigatieGuard } from '../shared/js/game.ts';

const probeerWegTeGaan = () => {
  const e = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(e);
  return e.defaultPrevented;
};

describe('installeerNavigatieGuard', () => {
  it('houdt de speler op de pagina, tot het spel zelf doorstuurt', () => {
    const duw = vi.spyOn(history, 'pushState');
    const schakelUit = installeerNavigatieGuard();
    expect(duw).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(duw).toHaveBeenCalledTimes(2);
    expect(probeerWegTeGaan()).toBe(true);

    schakelUit();
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(duw).toHaveBeenCalledTimes(2);
    expect(probeerWegTeGaan()).toBe(false);
  });
});
