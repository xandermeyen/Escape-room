/**
 * D.U.A.: wat ligt er op tafel (dua-scherm.ts). Bewaakt dat beide tijdperken enkel
 * zien wat nu speelbaar is, en dat geen puzzel onbereikbaar wordt.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

vi.mock('../shared/js/firebase-config.ts', () => ({ db: {}, app: {} }));
vi.mock('../shared/js/auth.ts', () => ({ authReady: Promise.resolve() }));

import {
  STUKKEN_1934,
  STUKKEN_2034,
  maakScherm,
  type Stand,
  type StukRegel,
} from '../experiences/dua/js/dua-scherm.ts';
import { HAMERS_GOED, HAMERS_START } from '../experiences/dua/js/dua-session.ts';

const lees = (bestand: string) =>
  readFileSync(resolve(__dirname, '../experiences/dua', bestand), 'utf8');

const stand = (tot: number, dua: Stand['dua'] = {}): Stand => ({
  puzzels: Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [`p${i}`, i <= tot])),
  dua: { hamers: tot >= 1 ? HAMERS_GOED : HAMERS_START, ...dua },
});

/** Zichtbaar en nog niet klaar: daar kan de speler nu iets mee. */
const speelbaar = (regels: readonly StukRegel[], s: Stand) =>
  regels.filter(r => r.zichtbaar(s, false) && !r.klaar?.(s)).map(r => r.id);

describe('wat 1934 ziet', () => {
  it.each([
    ['bij de start', stand(-1), ['s-zegel']],
    ['na de handdruk', stand(0), ['s-hamers', 's-hints-p1']],
    ['machine hersteld', stand(0, { hamers: HAMERS_GOED }), ['s-brief', 's-hints-p1']],
    ['na P1', stand(1), ['s-kluis', 's-route']],
    ['na P2 en P3', stand(3), ['s-kamer']],
    ['na P4', stand(4), ['s-pin']],
    ['na P5', stand(5), ['s-brief14']],
  ])('%s', (_naam, s, verwacht) => {
    expect(speelbaar(STUKKEN_1934, s)).toEqual(verwacht);
  });
});

describe('wat 2034 ziet', () => {
  const sfeer = ['s-lam', 's-briefkaart', 's-zoekertje'];
  it.each([
    ['bij de start', stand(-1), ['s-zegel']],
    ['na de handdruk', stand(0), ['s-verslag']],
    ['machine hersteld', stand(0, { hamers: HAMERS_GOED }), ['s-archief', 's-doorslag']],
    ['na P1', stand(1), ['s-archief', 's-kluis', 's-getuigen', ...sfeer]],
    ['na P2 en P3', stand(3), ['s-archief', 's-museum', ...sfeer]],
    ['na P4', stand(4), ['s-archief', 's-notitie', 's-stadsarchief', 's-pin', ...sfeer]],
    ['na P5, 1934 schrijft nog', stand(5), ['s-archief', 's-notitie', ...sfeer, 's-brief14']],
    [
      'de brief is er',
      stand(5, { brief14: { tekst: 'Aan wie dit vindt', klaar: true } }),
      ['s-archief', 's-notitie', ...sfeer, 's-brief14', 's-rapport'],
    ],
    [
      'te lang gewacht op de brief',
      { ...stand(5), briefWachtVoorbij: true },
      ['s-archief', 's-notitie', ...sfeer, 's-brief14', 's-rapport'],
    ],
  ])('%s', (_naam, s, verwacht) => {
    expect(speelbaar(STUKKEN_2034, s)).toEqual(verwacht);
  });

  it('het huiszoekingsverslag komt als 1934 binnen is, en blijft na een mislukte poging', () => {
    const regel = STUKKEN_2034.find(r => r.id === 's-huiszoeking')!;
    expect(regel.zichtbaar(stand(3), false)).toBe(false);
    expect(regel.zichtbaar(stand(3, { kamerEinde: 1 }), false)).toBe(true);
    expect(regel.zichtbaar(stand(3, { verstopPlek: 'kast' }), false)).toBe(true);
    expect(regel.zichtbaar(stand(3), true)).toBe(true);
  });
});

describe('de pagina en de tabel lopen gelijk', () => {
  it.each([
    ['speler-1934.html', STUKKEN_1934],
    ['speler-2034.html', STUKKEN_2034],
  ])('%s', (bestand, regels) => {
    const doc = new DOMParser().parseFromString(lees(bestand), 'text/html');
    for (const { id } of regels) {
      const stuk = doc.getElementById(id);
      expect(stuk, id).not.toBeNull();
      // Alleen de handdruk staat er meteen: de rest mag bij het laden niet flitsen.
      expect(stuk!.classList.contains('verborgen'), id).toBe(id !== 's-zegel');
    }
    // Elk stuk staat in de tabel, behalve wat de archiefzoeker zelf opent.
    const ids = regels.map(r => r.id);
    doc.querySelectorAll('.stuk').forEach(stuk => {
      if (stuk.id !== 'codekaart' && stuk.id !== 'brief13') expect(ids).toContain(stuk.id);
    });
  });
});

describe('maakScherm', () => {
  const el = (id: string) => document.getElementById(id)!;

  beforeEach(() => {
    document.body.innerHTML = `
      <div class="stuk" id="s-zegel"><h3>Handdruk</h3><button id="zegelknop">Druk</button></div>
      <div class="stuk verborgen" id="s-hamers"><h3>Machine</h3><p>Hamers</p></div>`;
  });

  it('kondigt niets aan bij de eerste keer, wel bij een echte overgang', () => {
    expect(maakScherm(STUKKEN_1934)(stand(0))).toEqual([]);
    const teken = maakScherm(STUKKEN_1934);
    teken(stand(-1));
    expect(teken(stand(0))).toEqual(['s-hamers']);
    expect(teken(stand(0))).toEqual([]);
  });

  it('klapt een klaar stuk één keer dicht en laat het teruglezen', () => {
    const teken = maakScherm(STUKKEN_1934);
    teken(stand(-1));
    el('zegelknop').focus();
    teken(stand(0));
    const knop = el('s-zegel').querySelector<HTMLButtonElement>('.stuk-klap')!;
    expect(el('s-zegel').classList).toContain('ingeklapt');
    expect(document.activeElement).toBe(knop); // de focus valt niet weg
    knop.click();
    expect(knop.getAttribute('aria-expanded')).toBe('true');
    teken(stand(0)); // een volgende update klapt het niet opnieuw dicht
    expect(el('s-zegel').classList).not.toContain('ingeklapt');
  });

  it('een gereset spel begint weer open', () => {
    const teken = maakScherm(STUKKEN_1934);
    teken(stand(0));
    teken(stand(-1));
    expect(el('s-zegel').querySelector('.stuk-klap')).toBeNull();
    expect(el('s-zegel').classList).not.toContain('ingeklapt');
    expect(el('s-hamers').classList).toContain('verborgen');
  });
});
