/**
 * D.U.A. P2: het kluisnummer volgt uit twee helften. 1934 weet wat er vertrok
 * (postboekje), 2034 wat er aankwam (inventaris). Geen van beide volstaat alleen.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { antwoordKlopt } from '../shared/js/utils.ts';
import { DUA_HASHES } from '../experiences/dua/js/dua-config.ts';

function regels(bestand: string, id: string): Map<string, string> {
  const doc = new DOMParser().parseFromString(
    readFileSync(resolve(__dirname, '../experiences/dua', bestand), 'utf8'),
    'text/html',
  );
  return new Map(
    [...doc.querySelectorAll(`#${id} li`)].map(li => [
      li.querySelector('b')?.textContent?.trim() ?? '',
      li.querySelector('span')?.textContent?.trim() ?? '',
    ]),
  );
}
const boekje = regels('speler-1934.html', 'postboekje');
const inventaris = regels('speler-2034.html', 'inventaris');

const vertrok = (nr: string) => /op de bus|afgegeven/.test(boekje.get(nr) ?? '');
const klopt = (n: number) => antwoordKlopt(String(n), DUA_HASHES.kluis ?? []);

describe('D.U.A. P2: brieven tellen', () => {
  it('samen geeft het postboekje en de inventaris het kluisnummer', async () => {
    const aangekomen = [...inventaris].filter(([nr, tekst]) =>
      /onleesbaar/.test(tekst) ? vertrok(nr) : tekst === 'ontvangen',
    );
    expect(await klopt(aangekomen.length + 1)).toBe(true);
  });

  it('1934 alleen telt fout: een brief die vertrok, kwam nooit aan', async () => {
    expect(await klopt([...boekje.keys()].filter(vertrok).length + 1)).toBe(false);
  });

  it('2034 alleen komt er niet uit: twee regels zijn onleesbaar en verschillen in 1934', () => {
    const vlekken = [...inventaris].filter(([, t]) => /onleesbaar/.test(t)).map(([nr]) => nr);
    expect(vlekken).toHaveLength(2);
    expect(vlekken.filter(vertrok)).toHaveLength(1);
  });
});
