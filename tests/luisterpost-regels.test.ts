import { describe, it, expect } from 'vitest';
import {
  DEUREN,
  FASE,
  PRAAT_MS,
  ZWIJG_MS,
  burenVan,
  ketenVoor,
  leesReeks,
  nieuweFlitsen,
  praatDuur,
  reeksInWoorden,
  soldatenBij,
  stilteStand,
  vatSamen,
  zendVolgorde,
} from '../experiences/luisterpost/js/luisterpost-regels.ts';

describe('lichtketen', () => {
  it('heeft een post per speler, en valt terug op vier', () => {
    for (const n of [3, 4, 5]) expect(ketenVoor(n)).toHaveLength(n);
    expect(ketenVoor(null)).toEqual(ketenVoor(4));
    expect(ketenVoor(2)).toEqual(ketenVoor(4));
  });

  it('elke post ziet alleen zijn directe buren', () => {
    const keten = ketenVoor(4);
    expect(burenVan(keten, 'zolder')).toEqual({ links: null, rechts: 'wolwinkel' });
    expect(burenVan(keten, 'wolwinkel')).toEqual({ links: 'zolder', rechts: 'seinhuis' });
    expect(burenVan(keten, 'pastorie')).toEqual({ links: 'seinhuis', rechts: null });
  });

  it('P0 gaat heen en terug, de eerste klik alleen heen', () => {
    const keten = ketenVoor(4);
    expect(zendVolgorde(keten, FASE.LAMP)).toEqual([
      'zolder',
      'wolwinkel',
      'seinhuis',
      'pastorie',
      'seinhuis',
      'wolwinkel',
    ]);
    expect(zendVolgorde(keten, FASE.KLIK)).toEqual(keten);
    expect(zendVolgorde(keten, FASE.DEUR)).toEqual([]);
  });

  it('elke stap ziet de vorige: opeenvolgende zenders zijn altijd buren', () => {
    for (const n of [3, 4, 5]) {
      const keten = ketenVoor(n);
      const volgorde = zendVolgorde(keten, FASE.LAMP);
      for (let i = 1; i < volgorde.length; i++) {
        const afstand = keten.indexOf(volgorde[i]!) - keten.indexOf(volgorde[i - 1]!);
        expect(Math.abs(afstand)).toBe(1);
      }
    }
  });
});

describe('seinkaart', () => {
  it('leest de vier tekens van de kaart', () => {
    expect(leesReeks('LKL')).toBe('roep');
    expect(leesReeks('L')).toBe('begrepen');
    expect(leesReeks('LL')).toBe('opnieuw');
    expect(leesReeks('KKKK')).toBe(4);
  });

  it('al de rest is onleesbaar', () => {
    for (const r of ['', 'KL', 'LK', 'KLK', 'LLL', 'KKKKKKK'])
      expect(leesReeks(r)).toBe('onleesbaar');
  });

  it('zegt een reeks in woorden', () => {
    expect(reeksInWoorden('LKL')).toBe('lang kort lang');
  });

  it('mist geen flits als updates samenvallen, en speelt er geen dubbel af', () => {
    expect(nieuweFlitsen({ n: 1, aantal: 1 }, { n: 1, r: 'LKL' })).toBe('KL');
    expect(nieuweFlitsen({ n: 1, aantal: 3 }, { n: 1, r: 'LKL' })).toBe('');
    expect(nieuweFlitsen({ n: 1, aantal: 3 }, { n: 2, r: 'K' })).toBe('K');
  });
});

describe('stilte', () => {
  it('laat na elke minuut 15 seconden praten toe', () => {
    expect(stilteStand(0)).toEqual({ praten: false, nogMs: ZWIJG_MS });
    expect(stilteStand(ZWIJG_MS)).toEqual({ praten: true, nogMs: PRAAT_MS });
    expect(stilteStand(ZWIJG_MS + PRAAT_MS).praten).toBe(false);
    expect(stilteStand(-500).praten).toBe(false);
  });

  it('de klik valt tussen 25 en 40 seconden, op elk toestel gelijk', () => {
    for (let s = 0; s < 40; s++) {
      const duur = praatDuur(1_700_000_000_000 + s * 1000);
      expect(duur).toBeGreaterThanOrEqual(25_000);
      expect(duur).toBeLessThanOrEqual(40_000);
    }
  });
});

describe('de vrije deur', () => {
  it('soldaten staan overal, behalve bij de vrije deur', () => {
    for (let vrij = 1; vrij <= DEUREN.length; vrij++) {
      expect(soldatenBij(vrij)).toHaveLength(3);
      expect(soldatenBij(vrij)).not.toContain(vrij);
    }
  });
});

describe('meting', () => {
  it('geeft mediaan en traagste, en niets zonder metingen', () => {
    expect(vatSamen([])).toBeNull();
    expect(vatSamen([80, 40, 300])).toEqual({ n: 3, mediaan: 80, max: 300 });
    expect(vatSamen([40, 60, -5, 100])).toEqual({ n: 4, mediaan: 50, max: 100 });
  });
});
