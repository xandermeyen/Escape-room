/**
 * D.U.A. P3 en P5: elke kant heeft de helft. Deze tests bewaken dat de pagina van
 * één tijdperk niet opnieuw het hele antwoord prijsgeeft.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const pagina = (bestand: string) =>
  new DOMParser().parseFromString(
    readFileSync(resolve(__dirname, '../experiences/dua', bestand), 'utf8'),
    'text/html',
  );
const tekst = (doc: Document, id: string) =>
  (doc.getElementById(id)?.textContent ?? '').replace(/\s+/g, ' ');
const p1934 = pagina('speler-1934.html');
const p2034 = pagina('speler-2034.html');

describe('P3: de route', () => {
  const zones = [...p2034.querySelectorAll('#s-getuigen .zone-naam')].map(
    z => z.textContent?.trim().toLowerCase() ?? '',
  );

  it('het plan heeft zeven zones met elk een ander nummer', () => {
    const nummers = [...p2034.querySelectorAll('#s-getuigen .zone-nr')].map(n => n.textContent);
    expect(zones).toHaveLength(7);
    expect(new Set(nummers).size).toBe(7);
  });

  it('1934 beschrijft wat er te zien was, zonder zaalnamen', () => {
    const notities = tekst(p1934, 's-route').toLowerCase();
    expect(p1934.querySelectorAll('#zakboekje li')).toHaveLength(4);
    for (const zone of zones) expect(notities).not.toContain(zone);
  });

  it('2034 kent de volgorde niet: geen enkele verklaring noemt een uur', () => {
    expect(tekst(p2034, 'getuigen')).not.toMatch(/\d/);
  });
});

describe('P5: de bergplaats', () => {
  it('elk gebouw op het stadsplan heeft een fiche', () => {
    expect(p2034.querySelectorAll('#fiches li')).toHaveLength(
      p2034.querySelectorAll('#kaart-2034 [data-plek]').length,
    );
  });

  it('de voorwaarden van 1934 noemen geen gebouw, de fiches geen voorwaarde', () => {
    const voorwaarden = tekst(p1934, 'voorwaarden').toLowerCase();
    for (const b of p2034.querySelectorAll('#fiches b')) {
      expect(voorwaarden).not.toContain(b.textContent!.trim().toLowerCase());
    }
    expect(tekst(p2034, 's-stadsarchief')).not.toMatch(/vloer|dreun|publiek|bergplaats/i);
  });
});
