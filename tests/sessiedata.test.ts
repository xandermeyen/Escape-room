import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { leesSessieData, type SessieData } from '../shared/js/sessiedata.ts';

describe('leesSessieData', () => {
  it('geeft null als er geen sessie is', () => {
    for (const niets of [null, undefined, 'x', 5]) expect(leesSessieData(niets)).toBeNull();
  });

  it('laat velden met een verkeerde soort waarde weg', () => {
    expect(
      leesSessieData({ actief: true, timerGestart: 'gisteren', puzzels: 'x', geopendOp: null }),
    ).toEqual({ actief: true });
  });

  it('laat de eigen knoop van een spel staan', () => {
    interface MetDua extends SessieData {
      dua?: { p0zegel?: boolean };
    }
    const data = leesSessieData<MetDua>({ actief: true, dua: { p0zegel: true } });
    expect(data?.dua?.p0zegel).toBe(true);
  });

  it('kent elk veld uit de database-rules', () => {
    const rules = JSON.parse(
      readFileSync(resolve(__dirname, '../firebase/database.rules.json'), 'utf8'),
    ) as { rules: { sessions: { $sessie: Record<string, unknown> } } };
    const velden = Object.keys(rules.rules.sessions.$sessie).filter(
      v => !/^[.$]/.test(v) && v !== 'dua' && v !== 'luisterpost',
    );
    // Een verkeerde soort (een functie) valt enkel weg bij velden die het type kent.
    const verkeerd = Object.fromEntries(velden.map(v => [v, () => undefined]));
    expect(velden.length).toBeGreaterThan(5);
    expect(leesSessieData(verkeerd)).toEqual({});
  });
});
