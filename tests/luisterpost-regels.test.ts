import { describe, it, expect } from 'vitest';
import {
  DEUREN,
  KEUZES,
  FASE,
  PRAAT_MS,
  RONDE_MS,
  ZWIJG_MS,
  allePosten,
  burenVan,
  isGevaar,
  ketenVoor,
  leesReeks,
  nabijheid,
  nieuweFlitsen,
  postenVan,
  praatDuur,
  reeksInWoorden,
  rondeStand,
  schakelVan,
  speeltMee,
  soldatenBij,
  stilteStand,
  telStemmen,
  valBewijst,
  vatSamen,
  vrijeDeur,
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

describe('drie spelers', () => {
  it('de pastorie bemant ook het seinhuis, en zendt voor allebei', () => {
    const keten = ketenVoor(3);
    expect(postenVan(keten, 'pastorie')).toEqual(['seinhuis', 'pastorie']);
    expect(schakelVan(keten, 'seinhuis')).toBe('pastorie');
    expect(allePosten(keten)).toEqual(['zolder', 'wolwinkel', 'seinhuis', 'pastorie']);
    expect(postenVan(ketenVoor(4), 'pastorie')).toEqual(['pastorie']);
  });
});

describe('de vrije deur', () => {
  it('ligt vast per sessie, en alle vier de deuren komen voor', () => {
    expect(vrijeDeur('LUI-ABC-234')).toBe(vrijeDeur('LUI-ABC-234'));
    const deuren = Array.from({ length: 200 }, (_, i) => vrijeDeur(`A${i * 7919}`));
    for (const nr of [1, 2, 3, 4]) {
      expect(deuren.filter(d => d === nr).length).toBeGreaterThan(20);
    }
  });
});

describe('de val', () => {
  it('bewijst enkel iets als het lek als enige die plaats kreeg', () => {
    const val = { godelieve: 'brug', juul: 'hoeve', fons: 'watertoren' };
    expect(valBewijst(val, 'godelieve')).toBe(true);
    expect(valBewijst({ ...val, juul: 'brug' }, 'godelieve')).toBe(false);
    expect(valBewijst({ ...val, juul: 'watertoren' }, 'godelieve')).toBe(true);
    expect(valBewijst({}, 'godelieve')).toBe(false);
  });
});

describe('de draad', () => {
  it.each([2, 3, 4])(
    'met %i wachters is er elke ronde minstens vier seconden veilig, en heeft elk gevaar',
    n => {
      const veilig = Array.from({ length: 120 }, (_, i) => i / 10).filter(
        s => !Array.from({ length: n }, (_, w) => w).some(w => isGevaar(n, w, s)),
      );
      expect(veilig.length).toBeGreaterThanOrEqual(40);
      for (let w = 0; w < n; w++) {
        const eigen = Array.from({ length: 12 }, (_, s) => s).filter(s => isGevaar(n, w, s));
        expect(eigen.length).toBeGreaterThan(0);
        // Zonder deze wachter ziet niemand een deel van het gevaar.
        const alleen = Array.from({ length: 120 }, (_, i) => i / 10).some(
          s =>
            isGevaar(n, w, s) &&
            !Array.from({ length: n }, (_, x) => x).some(x => x !== w && isGevaar(n, x, s)),
        );
        expect(alleen).toBe(true);
      }
    },
  );

  it('loopt in de rustige stand half zo snel', () => {
    expect(rondeStand(RONDE_MS / 2, false)).toBe(6);
    expect(rondeStand(RONDE_MS / 2, true)).toBe(3);
    expect(rondeStand(RONDE_MS, false)).toBe(0);
  });

  it('een gevaar komt eraan voor het er is', () => {
    expect(nabijheid(3, 0, 4.5)).toBeGreaterThan(0.5);
    expect(nabijheid(3, 0, 5.5)).toBe(1);
  });
});

describe('de stemming', () => {
  it('volgt de meerderheid, en bij gelijke stand wie onder de draad kroop', () => {
    expect(
      telStemmen({ zolder: 'zwijgen', wolwinkel: 'zwijgen', pastorie: 'aangeven' }, null),
    ).toBe('zwijgen');
    const gelijk = { zolder: 'aangeven', wolwinkel: 'dubbelspel', pastorie: 'zwijgen' };
    for (const [post, keuze] of Object.entries(gelijk)) {
      expect(telStemmen(gelijk, post as 'zolder')).toBe(keuze);
    }
    // Kroop iemand met een stem die niet meedoet voor de winst, dan telt die niet.
    const twee = {
      molen: 'zwijgen',
      zolder: 'zwijgen',
      wolwinkel: 'aangeven',
      seinhuis: 'aangeven',
      pastorie: 'dubbelspel',
    };
    expect(KEUZES).toContain(telStemmen(twee, 'pastorie'));
    expect(telStemmen(twee, 'pastorie')).not.toBe('dubbelspel');
  });
});

describe('speeltMee', () => {
  it('de molen enkel met vijf, het seinhuis altijd', () => {
    expect([3, 4, 5].map(n => speeltMee(ketenVoor(n), 'molen'))).toEqual([false, false, true]);
    expect([3, 4, 5].map(n => speeltMee(ketenVoor(n), 'seinhuis'))).toEqual([true, true, true]);
  });
});
