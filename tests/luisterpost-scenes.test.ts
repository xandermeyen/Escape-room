import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('firebase/database', () => ({
  ref: vi.fn((_db: unknown, pad: string) => ({ pad })),
  get: vi.fn(() => Promise.resolve({ exists: () => true, val: () => null })),
  set: vi.fn(() => Promise.resolve()),
  update: vi.fn(() => Promise.resolve()),
  push: vi.fn(() => Promise.resolve()),
  onValue: vi.fn(() => vi.fn()),
  runTransaction: vi.fn(() => Promise.resolve({ committed: true })),
  serverTimestamp: vi.fn(() => 0),
  increment: vi.fn(),
}));
vi.mock('../shared/js/firebase-config.ts', () => ({ db: {}, app: {} }));
vi.mock('../shared/js/auth.ts', () => ({ authReady: Promise.resolve(), authGelukt: true }));

import { set } from 'firebase/database';
import { HINTS } from '../experiences/luisterpost/js/luisterpost-hints.ts';
import {
  FASE,
  KLIK_MS,
  ketenVoor,
  vrijeDeur,
  zendVolgorde,
} from '../experiences/luisterpost/js/luisterpost-regels.ts';
import { SCENES, type SceneNr } from '../experiences/luisterpost/js/luisterpost-scenes.ts';
import { spel } from '../experiences/luisterpost/js/luisterpost-spel.ts';

const NU = 1_800_000_000_000;

/** Zet het spel in een scène, `ms` na het begin ervan. */
function inScene(nr: SceneNr, ms = 0, keten = 0): void {
  spel.fase = { nr, start: NU - ms, keten };
}
const geschreven = () =>
  vi.mocked(set).mock.calls.map(([r]) => (r as unknown as { pad: string }).pad);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NU);
  vi.clearAllMocks();
  Object.assign(spel, { code: 'LUI-1', keten: ketenVoor(4), velden: {}, tijd: {}, lampen: {} });
});
afterEach(() => vi.useRealTimers());

describe('scènetabel', () => {
  it('kent elke fase, behalve de lobby en het einde', () => {
    const verwacht = Object.values(FASE).filter(nr => nr !== FASE.LOBBY && nr !== FASE.EINDE);
    expect(Object.keys(SCENES).map(Number)).toEqual(verwacht);
  });

  it('verwijst enkel naar hints die bestaan, en gebruikt ze allemaal', () => {
    const gebruikt = Object.values(SCENES).flatMap(s => s.hints ?? []);
    for (const { puzzel } of gebruikt) expect(HINTS).toHaveProperty(puzzel);
    expect(new Set(gebruikt.map(h => h.puzzel))).toEqual(new Set(Object.keys(HINTS)));
  });
});

describe('wanneer een scène af is', () => {
  it('de lamp: twee seconden nadat het teken heen en terug ging', () => {
    const lamp = SCENES[FASE.LAMP];
    inScene(FASE.LAMP);
    lamp.volgOp?.();
    expect(lamp.isAf?.()).toBe(false);

    inScene(FASE.LAMP, 0, zendVolgorde(spel.keten, FASE.LAMP).length);
    lamp.volgOp?.();
    expect(lamp.isAf?.()).toBe(false);
    vi.advanceTimersByTime(2001);
    expect(lamp.isAf?.()).toBe(true);
  });

  it('de klik: na de vaste tijd', () => {
    inScene(FASE.KLIK, KLIK_MS - 1);
    expect(SCENES[FASE.KLIK].isAf?.()).toBe(false);
    inScene(FASE.KLIK, KLIK_MS);
    expect(SCENES[FASE.KLIK].isAf?.()).toBe(true);
  });

  it('de deur: enkel de juiste telt, en die wordt bewaard', () => {
    const vrij = vrijeDeur(spel.code);
    const deur = SCENES[FASE.DEUR];
    inScene(FASE.DEUR);
    spel.tijd = { deur: NU - 3000 };

    spel.velden = { deur: String(vrij === 1 ? 2 : 1) };
    deur.volgOp?.();
    expect(deur.isAf?.()).toBe(false);
    expect(geschreven()).toEqual([]);

    spel.velden = { deur: String(vrij) };
    deur.volgOp?.();
    expect(deur.isAf?.()).toBe(true);
    expect(geschreven()).toContain('sessions/LUI-1/luisterpost/velden/ok-p3');
  });

  it('de rapporten: pas als het bord en de sjaal allebei kloppen', () => {
    inScene(FASE.RAPPORTEN);
    spel.velden = { 'ok-p5': '1' };
    expect(SCENES[FASE.RAPPORTEN].isAf?.()).toBe(false);
    spel.velden = { 'ok-p5': '1', 'ok-p6': '1' };
    expect(SCENES[FASE.RAPPORTEN].isAf?.()).toBe(true);
  });

  it('afspreken en vertrekken gaan nooit vanzelf verder', () => {
    for (const nr of [FASE.AFSPREKEN, FASE.TEKENS, FASE.VERTREK, FASE.WAAROM])
      expect(SCENES[nr].isAf).toBeUndefined();
  });
});
