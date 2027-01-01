import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/database', () => ({
  ref: vi.fn((_db: unknown, path: string) => ({ path })),
  set: vi.fn(() => Promise.resolve()),
  get: vi.fn(),
  update: vi.fn(() => Promise.resolve()),
  onValue: vi.fn(() => vi.fn()),
  serverTimestamp: vi.fn(() => ({ '.sv': 'timestamp' })),
  runTransaction: vi.fn(),
}));
vi.mock('../shared/js/firebase-config.ts', () => ({ db: {} }));
vi.mock('../shared/js/auth.ts', () => ({ authReady: Promise.resolve() }));
vi.mock('../shared/js/verbinding.ts', () => ({
  isGeweigerd: (err: unknown) => (err as Error).message === 'permission_denied',
  meldSchrijffout: vi.fn(),
}));

import { runTransaction, set } from 'firebase/database';
import { naarVolgendeFase, zendLamp } from '../experiences/luisterpost/js/luisterpost-sessie.ts';
import { meldSchrijffout } from '../shared/js/verbinding.ts';

const transactie = vi.mocked(runTransaction);

beforeEach(() => vi.clearAllMocks());

describe('naarVolgendeFase', () => {
  it('probeert opnieuw als de verbinding wegviel, zonder foutmelding', async () => {
    transactie.mockRejectedValueOnce(new Error('disconnect'));
    await naarVolgendeFase('A1', 3);
    expect(transactie).toHaveBeenCalledTimes(2);
    expect(meldSchrijffout).not.toHaveBeenCalled();
  });

  it('zwijgt als een ander toestel eerst was', async () => {
    transactie.mockRejectedValueOnce(new Error('permission_denied'));
    await naarVolgendeFase('A1', 3);
    expect(transactie).toHaveBeenCalledTimes(1);
    expect(meldSchrijffout).not.toHaveBeenCalled();
  });

  it('meldt elke andere fout', async () => {
    transactie.mockRejectedValueOnce(new Error('maxretry'));
    await naarVolgendeFase('A1', 3);
    expect(transactie).toHaveBeenCalledTimes(1);
    expect(meldSchrijffout).toHaveBeenCalledOnce();
  });
});

describe('zendLamp', () => {
  it('laat de server de tijd zetten, want de klok van een toestel kan fout staan', async () => {
    await zendLamp('A1', 'zolder', { r: 'K', n: 1, dicht: false, t: 5, cijfer: 0, onleesbaar: 0 });
    expect(vi.mocked(set).mock.calls[0]?.[1]).toMatchObject({ r: 'K', t: { '.sv': 'timestamp' } });
  });
});
