import { describe, it, expect, vi } from 'vitest';

vi.mock('../shared/js/firebase-config.ts', () => ({ db: {} }));
vi.mock('firebase/database', () => ({ ref: vi.fn(), get: vi.fn(), update: vi.fn() }));

import {
  dagSleutel,
  dagLabel,
  groepeerPerDag,
  groepTelling,
  standaardOpen,
  zoekOpCode,
} from '../shared/js/host-sessielijst.ts';
import {
  isNooitGeopend,
  isLangOngeopend,
  statusBadgeHtml,
  tijdKortHtml,
} from '../shared/js/host-sessies.ts';

const DAG = 24 * 60 * 60 * 1000;
const nu = new Date(2026, 11, 20, 21, 0).getTime();

describe('sessielijst: groeperen per dag', () => {
  it('groepeert op aanmaakdag en houdt de volgorde (nieuwste eerst)', () => {
    const rijen = [
      { code: 'A', data: { aangemaakt: nu } },
      { code: 'B', data: { aangemaakt: nu - 60_000 } },
      { code: 'C', data: { aangemaakt: nu - 3 * DAG } },
      { code: 'D', data: {} },
    ];
    const groepen = groepeerPerDag(rijen);
    expect(groepen.map(g => g.rijen.map(r => r.code))).toEqual([['A', 'B'], ['C'], ['D']]);
    expect(groepen[2]?.sleutel).toBe('onbekend');
  });

  it('labels: vandaag, gisteren, anders de datum', () => {
    expect(dagLabel(dagSleutel({ aangemaakt: nu }), nu)).toBe('Vandaag');
    expect(dagLabel(dagSleutel({ aangemaakt: nu - DAG }), nu)).toBe('Gisteren');
    expect(dagLabel('2026-12-17', nu)).toBe('17/12/2026');
    expect(dagLabel('onbekend', nu)).toBe('Zonder datum');
  });

  it('alleen vandaag en gisteren staan standaard open', () => {
    expect(standaardOpen(dagSleutel({ aangemaakt: nu }), nu)).toBe(true);
    expect(standaardOpen(dagSleutel({ aangemaakt: nu - DAG }), nu)).toBe(true);
    expect(standaardOpen(dagSleutel({ aangemaakt: nu - 2 * DAG }), nu)).toBe(false);
  });

  it('telling per dag met uitgespeelde sessies', () => {
    const groep = {
      sleutel: 'x',
      rijen: [
        { code: 'A', data: { actief: false } },
        { code: 'B', data: {} },
      ],
    };
    expect(groepTelling(groep, r => r.data.actief === false)).toBe('2 sessies · 1 uitgespeeld');
    expect(groepTelling({ sleutel: 'x', rijen: [{ code: 'A', data: {} }] }, () => false)).toBe(
      '1 sessie',
    );
  });

  it('zoekt op een stuk van de code, hoofdletters maken niet uit', () => {
    const rijen = [
      { code: '65201BC2', data: {} },
      { code: 'DEMO-K14', data: {} },
    ];
    expect(zoekOpCode(rijen, 'bc2').map(r => r.code)).toEqual(['65201BC2']);
    expect(zoekOpCode(rijen, '  ')).toHaveLength(2);
  });
});

describe('sessielijst: nooit geopend', () => {
  it('actief, zonder geopendOp, timer of voortgang', () => {
    expect(isNooitGeopend({ actief: true })).toBe(true);
    expect(isNooitGeopend({ actief: true, geopendOp: nu })).toBe(false);
    expect(isNooitGeopend({ actief: true, timerGestart: nu })).toBe(false);
    expect(isNooitGeopend({ actief: true }, 2)).toBe(false);
    expect(isNooitGeopend({ actief: false })).toBe(false);
  });

  it('toont "Nooit geopend" in plaats van "Actief"', () => {
    const html = statusBadgeHtml({ actief: true }, 0, 7);
    expect(html).toContain('Nooit geopend');
    expect(statusBadgeHtml({ actief: true, geopendOp: nu }, 0, 7)).toContain('Actief');
  });

  it('wordt grijs na 7 dagen', () => {
    expect(isLangOngeopend({ actief: true, aangemaakt: nu - 8 * DAG }, 0, nu)).toBe(true);
    expect(isLangOngeopend({ actief: true, aangemaakt: nu - 2 * DAG }, 0, nu)).toBe(false);
    expect(isLangOngeopend({ actief: true, aangemaakt: nu - 8 * DAG, geopendOp: nu }, 0, nu)).toBe(
      false,
    );
  });
});

describe('sessielijst: compacte tijden', () => {
  it('enkel het uur, met de dag erbij als het een andere dag is dan het aanmaken', () => {
    const aangemaakt = new Date(2026, 11, 20, 21, 10).getTime();
    expect(tijdKortHtml(aangemaakt)).toContain('>21:10<');
    expect(tijdKortHtml(aangemaakt + 2 * 60_000, aangemaakt)).toContain('>21:12<');
    expect(tijdKortHtml(aangemaakt + DAG, aangemaakt)).toContain('>21/12 21:10<');
    expect(tijdKortHtml(undefined)).toBe('-');
  });
});
