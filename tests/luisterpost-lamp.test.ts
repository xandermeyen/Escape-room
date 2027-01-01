import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { koppelZender, maakOntvanger } from '../experiences/luisterpost/js/luisterpost-lamp.ts';
import type { Lamp } from '../experiences/luisterpost/js/luisterpost-stand.ts';

vi.mock('../experiences/luisterpost/js/luisterpost-stand.ts', () => ({}));

const lamp = (extra: Partial<Lamp>): Lamp => ({
  r: 'K',
  n: 1,
  dicht: false,
  t: 0,
  cijfer: 0,
  onleesbaar: 0,
  ...extra,
});

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('zenden', () => {
  function opzet(laatsteNummer?: () => number) {
    document.body.innerHTML = '<button id="lamp">Lamp</button>';
    const knop = document.getElementById('lamp') as HTMLButtonElement;
    const zend = vi.fn<(l: Lamp) => void>();
    const gesloten = vi.fn();
    koppelZender({
      knop,
      begin: null,
      nu: () => 1000,
      laatsteNummer,
      zend,
      toon: () => undefined,
      gesloten,
    });
    const flits = (ms: number) => {
      knop.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
      vi.advanceTimersByTime(ms);
      knop.dispatchEvent(new KeyboardEvent('keyup', { key: ' ' }));
      vi.advanceTimersByTime(150);
    };
    return { zend, gesloten, flits };
  }

  it('maakt van inhouden lang, van tikken kort, en sluit na een pauze', () => {
    const { zend, gesloten, flits } = opzet();
    flits(500);
    flits(100);
    flits(500);
    expect(gesloten).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1500);
    expect(gesloten).toHaveBeenCalledExactlyOnceWith('roep');
    expect(zend.mock.lastCall?.[0]).toMatchObject({ r: 'LKL', n: 1, dicht: true });
  });

  it('sluit na zes flitsen vanzelf, en begint daarna een nieuwe reeks', () => {
    const { zend, gesloten, flits } = opzet();
    for (let i = 0; i < 6; i++) flits(100);
    expect(gesloten).toHaveBeenCalledExactlyOnceWith(6);
    expect(zend.mock.lastCall?.[0]).toMatchObject({ cijfer: 6, dicht: true });
    flits(100);
    expect(zend.mock.lastCall?.[0]).toMatchObject({ r: 'K', n: 2, dicht: false });
  });

  // De rules weigeren een lager volgnummer: zonder dit bleef de lamp van het tweede toestel dood.
  it('gaat verder na het nummer van een ander toestel op dezelfde post', () => {
    let nummer = 4;
    const { zend, flits } = opzet(() => nummer);
    flits(100);
    expect(zend.mock.lastCall?.[0]).toMatchObject({ n: 5, r: 'K' });
    flits(500);
    expect(zend.mock.lastCall?.[0]).toMatchObject({ n: 5, r: 'KL' });
    vi.advanceTimersByTime(1500);
    nummer = 9;
    flits(100);
    expect(zend.mock.lastCall?.[0]).toMatchObject({ n: 10, r: 'K' });
  });

  it('telt onleesbare reeksen', () => {
    const { zend, flits } = opzet();
    flits(100);
    flits(500);
    vi.advanceTimersByTime(1500);
    expect(zend.mock.lastCall?.[0].onleesbaar).toBe(1);
  });
});

describe('ontvangen', () => {
  function opzet(zonderFlits = false) {
    const licht = vi.fn();
    const reeks = vi.fn();
    const vertraging = vi.fn();
    const o = maakOntvanger({ nu: () => 1000, licht, reeks, vertraging, zonderFlits });
    return { o, licht, reeks, vertraging };
  }

  it('speelt een reeks af en toont daarna de streepjes', () => {
    const { o, licht, reeks, vertraging } = opzet();
    o.ontvang(null);
    o.ontvang(lamp({ r: 'L', t: 900 }));
    expect(licht).toHaveBeenLastCalledWith(true);
    o.ontvang(lamp({ r: 'LKL', dicht: true, t: 960 }));
    vi.advanceTimersByTime(5000);
    expect(licht.mock.calls.filter(([aan]) => aan)).toHaveLength(3);
    expect(reeks).toHaveBeenLastCalledWith('LKL', true);
    expect(vertraging.mock.calls).toEqual([[100], [40]]);
  });

  it('speelt na herladen de oude reeks niet opnieuw af en meet ze niet', () => {
    const { o, licht, reeks, vertraging } = opzet();
    o.ontvang(lamp({ r: 'KK', dicht: true }));
    vi.advanceTimersByTime(5000);
    expect(licht).not.toHaveBeenCalledWith(true);
    expect(vertraging).not.toHaveBeenCalled();
    expect(reeks).toHaveBeenLastCalledWith('KK', true);
  });

  it('een nieuwe fase wist oude reeksen, maar niet wat al bij die fase hoort', () => {
    const { o, reeks } = opzet();
    o.ontvang(lamp({ r: 'LKL', dicht: true, t: 100 }));
    o.nieuweFase(500);
    expect(reeks).toHaveBeenLastCalledWith('', false);

    const herladen = opzet();
    herladen.o.ontvang(lamp({ r: 'KKK', dicht: true, t: 600 }));
    herladen.o.nieuweFase(500);
    expect(herladen.reeks).toHaveBeenLastCalledWith('KKK', true);

    const later = opzet();
    later.o.nieuweFase(500);
    later.o.ontvang(lamp({ r: 'KK', dicht: true, t: 100 }));
    expect(later.reeks).not.toHaveBeenCalledWith('KK', true);
  });

  it('flitst niet als er minder beweging gevraagd is, maar toont wel de streepjes', () => {
    const { o, licht, reeks } = opzet(true);
    o.ontvang(null);
    o.ontvang(lamp({ r: 'KKK', dicht: true }));
    vi.advanceTimersByTime(5000);
    expect(licht).not.toHaveBeenCalledWith(true);
    expect(reeks).toHaveBeenLastCalledWith('KKK', true);
  });
});
