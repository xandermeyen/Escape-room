import { describe, it, expect, vi } from 'vitest';

const captureException = vi.hoisted(() => vi.fn());
vi.mock('@sentry/browser', () => ({ captureException }));

import { isGeldigeSessieCode } from '../shared/js/sessiecode.ts';
import { isGeweigerd, metVangnet } from '../shared/js/verbinding.ts';

describe('isGeweigerd', () => {
  it('herkent een weigering aan de code of aan de tekst', () => {
    expect(isGeweigerd({ code: 'PERMISSION_DENIED' })).toBe(true);
    expect(isGeweigerd(new Error('PERMISSION_DENIED: Permission denied'))).toBe(true);
    expect(isGeweigerd(new Error('permission_denied at /sessions'))).toBe(true);
  });

  it('laat andere fouten staan', () => {
    for (const err of [new Error('network error'), null, undefined, 'stuk'])
      expect(isGeweigerd(err)).toBe(false);
  });
});

describe('metVangnet', () => {
  it('geeft de argumenten door en meldt een fout aan Sentry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const fout = new Error('stuk');
    const handler = vi.fn<(n: number) => Promise<void>>(() => Promise.reject(fout));
    metVangnet('test', handler)(7);
    expect(handler).toHaveBeenCalledWith(7);
    await vi.waitFor(() =>
      expect(captureException).toHaveBeenCalledWith(fout, { tags: { context: 'test' } }),
    );
  });
});

describe('isGeldigeSessieCode', () => {
  it('volgt dezelfde vorm als de database-rules', () => {
    for (const code of ['ABC', 'DUA-123', 'DEMO-LUI']) expect(isGeldigeSessieCode(code)).toBe(true);
    for (const code of ['AB', 'abc', 'A/B', 'A'.repeat(21), ''])
      expect(isGeldigeSessieCode(code)).toBe(false);
  });
});
