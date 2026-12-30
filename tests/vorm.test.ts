import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

vi.mock('../shared/js/firebase-config.ts', () => ({ db: {} }));
vi.mock('../shared/js/auth.ts', () => ({ authReady: Promise.resolve(), authGelukt: true }));

import { leesVorm, type Vorm } from '../shared/js/vorm.ts';
import { leesReview } from '../shared/js/reviews.ts';
import { leesDuaMeta, leesDuaState } from '../experiences/dua/js/dua-session.ts';
import { leesFase, leesStand } from '../experiences/luisterpost/js/luisterpost-stand.ts';

type Regels = Record<string, unknown>;
const { rules } = JSON.parse(
  readFileSync(resolve(__dirname, '../firebase/database.rules.json'), 'utf8'),
) as { rules: { sessions: { $sessie: { dua: Regels; luisterpost: Regels } } } };
const veldenVan = (r: Regels) => Object.keys(r).filter(v => !/^[.$]/.test(v));

describe('leesVorm', () => {
  const vorm: Vorm = { velden: { n: 'number', diep: { velden: { ok: 'boolean' } } } };

  it('houdt enkel de velden over die kloppen', () => {
    expect(leesVorm({ n: 1, diep: { ok: 'ja' }, vreemd: 3 }, vorm)).toEqual({ n: 1, diep: {} });
  });

  it('geeft null als er niets bruikbaars is', () => {
    for (const w of [null, undefined, 'x', 5]) expect(leesVorm(w, vorm)).toBeNull();
  });

  it('eist met `alles` elk veld, en behoudt 0, false en lege tekst', () => {
    const streng: Vorm = { alles: true, velden: { a: 'number', b: 'boolean', c: 'string' } };
    expect(leesVorm({ a: 0, b: false, c: '' }, streng)).toEqual({ a: 0, b: false, c: '' });
    expect(leesVorm({ a: 0, b: false }, streng)).toBeNull();
  });

  it('leest een lijst met nummers als naam, die Firebase als array teruggeeft', () => {
    expect(leesVorm([null, 'wie'], { elk: 'string' })).toEqual({ 1: 'wie' });
  });
});

describe('D.U.A.', () => {
  const volledig = {
    p0zegel: true,
    brief: { letters: '1,2', verstuurd: true },
    hamers: 'TKSUNR',
    letterKeuze: '1',
    kamerEinde: 5,
    kluisNummer: '14',
    verstopPlek: 'schouw',
    pin1934: 'leie',
    brief14: { tekst: 'x', klaar: false },
    meta: { verdenking: 0, strafMs: 0, hints: 0 },
    badges: { trein: true },
  };

  it('behoudt een volledige stand, en kent elk veld uit de rules', () => {
    expect(leesDuaState(volledig)).toEqual(volledig);
    expect(veldenVan(rules.sessions.$sessie.dua).sort()).toEqual(Object.keys(volledig).sort());
  });

  it('valt terug op lege waarden', () => {
    expect(leesDuaState(null)).toEqual({});
    expect(leesDuaMeta({ verdenking: 'veel' })).toEqual({ verdenking: 0, strafMs: 0, hints: 0 });
  });
});

describe('De Luisterpost', () => {
  const volledig = {
    fase: { nr: 0, start: 5, keten: 0 },
    lamp: { molen: { r: 'KL', n: 1, dicht: false, t: 5, cijfer: 0, onleesbaar: 0 } },
    velden: { aantal: '3' },
    tijd: { 'fout-p1': 5 },
    meting: { molen: { n: 1, mediaan: 2, max: 3 } },
  };

  it('behoudt een volledige stand, en kent elk veld uit de rules', () => {
    expect(leesStand(volledig)).toEqual(volledig);
    expect(veldenVan(rules.sessions.$sessie.luisterpost).sort()).toEqual(
      Object.keys(volledig).sort(),
    );
  });

  it('laat een halve lamp of fase weg', () => {
    expect(leesStand({ lamp: { molen: { r: 'K' } } })).toEqual({ lamp: {} });
    expect(leesFase({ nr: 2 })).toBeNull();
  });
});

describe('leesReview', () => {
  it('vult een review met enkel sterren aan', () => {
    expect(leesReview({ rating: 4, ervaring: 'dua', tijdstip: 9 })).toEqual({
      rating: 4,
      tekst: '',
      ervaring: 'dua',
      tijdstip: 9,
      goedgekeurd: false,
    });
  });

  it('negeert een review zonder score', () => {
    expect(leesReview({ tekst: 'top' })).toBeNull();
  });
});
