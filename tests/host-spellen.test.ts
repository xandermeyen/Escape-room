import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

vi.mock('../shared/js/firebase-config.ts', () => ({ db: {} }));
vi.mock('firebase/database', () => ({ ref: vi.fn(), get: vi.fn(), update: vi.fn() }));

import {
  SPELLEN,
  filtersVoor,
  isNuBezig,
  isUitgespeeld,
  spelUitAdres,
  spelVan,
} from '../host/js/host-spellen.ts';

const MIN = 60_000;
const nu = new Date(2026, 11, 29, 21, 0).getTime();
const alles = (ids: string[]) => Object.fromEntries(ids.map(id => [id, true]));

describe('host-paneel: spellen', () => {
  it('kent elke experience, zodat een nieuw spel niet vergeten wordt', () => {
    const mappen = readdirSync(resolve(__dirname, '../experiences'), { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name);
    expect(SPELLEN.map(s => s.id).sort()).toEqual(mappen.sort());
  });

  it('heeft voor elk spel een knop in de pagina en een doorverwijzing van het oude adres', () => {
    const html = readFileSync(resolve(__dirname, '../host/index.html'), 'utf8');
    for (const { id } of SPELLEN) {
      expect(html).toContain(`data-spel="${id}"`);
      const oud = readFileSync(resolve(__dirname, `../experiences/${id}/host-panel.html`), 'utf8');
      expect(oud).toContain(`url=/host/?spel=${id}"`);
    }
  });

  it('blijft uit Google', () => {
    const html = readFileSync(resolve(__dirname, '../host/index.html'), 'utf8');
    expect(html).toContain('content="noindex, nofollow"');
  });

  it('leest het spel uit het adres, en toont bij onzin gewoon alles', () => {
    expect(spelUitAdres('?spel=dua')?.naam).toBe('De Meesterroof');
    expect(spelUitAdres('')).toBeUndefined();
    expect(spelUitAdres('?spel=bestaat-niet')).toBeUndefined();
  });

  it('rekent oude sessies zonder ervaringsId bij Kamer 14', () => {
    expect(spelVan({})?.id).toBe('kamer-14');
    expect(spelVan({ ervaringsId: 'luisterpost' })?.id).toBe('luisterpost');
    expect(spelVan({ ervaringsId: 'iets-anders' })).toBeUndefined();
  });

  it('telt enkel groepen die nu spelen', () => {
    const data = {
      ervaringsId: 'dua',
      actief: true,
      geopendOp: nu - 25 * MIN,
      timerGestart: nu - 20 * MIN,
    };
    const rij = (anders: object, code = 'DUA-ABC-234') => ({ code, data: { ...data, ...anders } });
    expect(isNuBezig(rij({}), nu)).toBe(true);
    expect(isNuBezig(rij({ actief: false }), nu)).toBe(false);
    expect(isNuBezig(rij({ timerGestart: null }), nu)).toBe(false);
    // Halverwege gestopt en nooit afgesloten: niet meer bezig
    expect(isNuBezig(rij({ timerGestart: nu - 180 * MIN }), nu)).toBe(false);
    expect(isNuBezig(rij({}, 'DEMO-DUA'), nu)).toBe(false);
    // De opwarmer P0 telt niet mee voor "klaar"
    const klaar = alles(['p1', 'p2', 'p3', 'p4', 'p5']);
    expect(isNuBezig(rij({ puzzels: klaar }), nu)).toBe(false);
    expect(isUitgespeeld(rij({ puzzels: klaar }))).toBe(true);
  });

  it('geeft enkel Kamer 14 de filter op rapporten', () => {
    const ids = (id?: string) => filtersVoor(SPELLEN.find(s => s.id === id)).map(f => f.id);
    expect(ids()).toEqual(['alles', 'bezig', 'uitgespeeld', 'ongeopend']);
    expect(ids('kamer-14')).toContain('rapport');
    expect(ids('dua')).not.toContain('rapport');
  });
});
