import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SessieData } from '../shared/js/sessiedata.ts';

vi.mock('firebase/database', () => ({
  ref: vi.fn((_db: unknown, path: string) => ({ path })),
  get: vi.fn(),
  set: vi.fn(() => Promise.resolve()),
  push: vi.fn(() => Promise.resolve()),
  runTransaction: vi.fn(() => Promise.resolve()),
  serverTimestamp: vi.fn(() => ({ '.sv': 'timestamp' })),
  increment: vi.fn((n: number) => ({ '.sv': { increment: n } })),
}));
vi.mock('../shared/js/firebase-config.ts', () => ({ db: {} }));
vi.mock('../shared/js/auth.ts', () => ({ authReady: Promise.resolve() }));

import { get, set, push, runTransaction } from 'firebase/database';
import {
  registreerPoging,
  registreerHint,
  registreerOpgelost,
  registreerVrijgaves,
  luisterNaarHints,
  puzzelUitHintBlok,
  puzzelDuur,
  hoogsteHint,
  berekenGemiddelden,
  moeilijkstePuzzel,
  type SessieStats,
} from '../shared/js/speldata.ts';
import {
  formateerDuur,
  statsDetailHtml,
  gemiddeldenHtml,
  sessieDuurHtml,
  speeltijdOverzichtHtml,
  aantalSpelers,
  mediaan,
  WEINIG_DATA,
} from '../shared/js/host-stats.ts';

const getMock = get as unknown as ReturnType<typeof vi.fn>;
const setMock = set as unknown as ReturnType<typeof vi.fn>;
const txMock = runTransaction as unknown as ReturnType<typeof vi.fn>;
const pushMock = push as unknown as ReturnType<typeof vi.fn>;

const wachtEven = () => new Promise(r => setTimeout(r, 0));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('speldata schrijven', () => {
  it('telt een foute poging met increment(1)', async () => {
    await registreerPoging('ABC', 'p2', 'fout');
    expect(setMock).toHaveBeenCalledWith(
      { path: 'sessions/ABC/stats/p2/fout' },
      { '.sv': { increment: 1 } },
    );
  });

  it('telt een bijna-poging apart', async () => {
    await registreerPoging('ABC', 'p5', 'bijna');
    expect(setMock).toHaveBeenCalledWith(
      { path: 'sessions/ABC/stats/p5/bijna' },
      expect.anything(),
    );
  });

  it('bewaart de foute invoer, ingekort en met servertijd', async () => {
    await registreerPoging('ABC', 'p1', 'fout', '  wachtzaal  ');
    expect(pushMock).toHaveBeenCalledWith(
      { path: 'sessions/ABC/stats/p1/invoer' },
      { w: 'wachtzaal', o: 'fout', t: { '.sv': 'timestamp' } },
    );

    pushMock.mockClear();
    await registreerPoging('ABC', 'p1', 'bijna', 'x'.repeat(60));
    expect(pushMock.mock.calls[0]?.[1]).toMatchObject({ w: 'x'.repeat(40), o: 'bijna' });
  });

  it('zonder invoer (of lege invoer) wordt niets extra bewaard', async () => {
    await registreerPoging('ABC', 'p1', 'fout');
    await registreerPoging('ABC', 'p1', 'fout', '   ');
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('bewaart wanneer een hintstap opende, één keer per stap', async () => {
    getMock.mockResolvedValueOnce({ exists: () => false });
    await registreerHint('ABC', 'p1', '1934', 2);
    expect(setMock).toHaveBeenCalledWith(
      { path: 'sessions/ABC/stats/p1/hintTijd/1934/2' },
      { '.sv': 'timestamp' },
    );

    setMock.mockClear();
    getMock.mockResolvedValueOnce({ exists: () => true });
    await registreerHint('ABC', 'p1', '1934', 2);
    expect(setMock).not.toHaveBeenCalled();
  });

  it('zet opgelost enkel als het nog niet bestaat', async () => {
    getMock.mockResolvedValueOnce({ exists: () => false });
    await registreerOpgelost('ABC', 'p1');
    expect(setMock).toHaveBeenCalledWith(
      { path: 'sessions/ABC/stats/p1/opgelost' },
      { '.sv': 'timestamp' },
    );

    setMock.mockClear();
    getMock.mockResolvedValueOnce({ exists: () => true });
    await registreerOpgelost('ABC', 'p1');
    expect(setMock).not.toHaveBeenCalled();
  });

  it('een mislukte schrijfactie blokkeert het spel niet', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setMock.mockRejectedValueOnce(new Error('permission_denied'));
    await expect(registreerPoging('ABC', 'p1', 'fout')).resolves.toBeUndefined();
    warn.mockRestore();
  });

  it('bewaart alleen de hoogste hintstap per rol', async () => {
    await registreerHint('ABC', 'p3', 'b', 2);
    expect(txMock.mock.calls[0]?.[0]).toEqual({ path: 'sessions/ABC/stats/p3/hints/b' });
    const update = txMock.mock.calls[0]?.[1] as (h: number | null) => number | undefined;
    expect(update(null)).toBe(2);
    expect(update(1)).toBe(2);
    expect(update(3)).toBeUndefined(); // afbreken: niets overschrijven
  });

  it('zet de starttijd van puzzels die net vrijkwamen, één keer', async () => {
    getMock.mockResolvedValue({ exists: () => false });
    const vrijgave = { p1: [], p2: ['p1'], p3: ['p1'], p4: ['p2', 'p3'] };
    registreerVrijgaves('VRIJ', {}, vrijgave);
    await wachtEven();
    expect(setMock.mock.calls.map(c => c[0].path)).toEqual(['sessions/VRIJ/stats/p1/start']);

    setMock.mockClear();
    registreerVrijgaves('VRIJ', { p1: true }, vrijgave);
    registreerVrijgaves('VRIJ', { p1: true }, vrijgave); // tweede keer: niets nieuws
    await wachtEven();
    expect(setMock.mock.calls.map(c => c[0].path).sort()).toEqual([
      'sessions/VRIJ/stats/p2/start',
      'sessions/VRIJ/stats/p3/start',
    ]);
  });

  it('koppelt hint-geopend aan puzzel en rol', async () => {
    const stop = luisterNaarHints('ABC', blokId => {
      const puzzel = puzzelUitHintBlok(blokId);
      return puzzel ? { puzzel, rol: 'a' } : null;
    });
    document.dispatchEvent(
      new CustomEvent('hint-geopend', { detail: { blokId: 'hint-p4', stap: 1 } }),
    );
    document.dispatchEvent(
      new CustomEvent('hint-geopend', { detail: { blokId: 'iets-anders', stap: 1 } }),
    );
    stop();
    await wachtEven();
    expect(txMock).toHaveBeenCalledTimes(1);
    expect(txMock.mock.calls[0]?.[0]).toEqual({ path: 'sessions/ABC/stats/p4/hints/a' });
  });
});

describe('puzzelUitHintBlok', () => {
  it.each([
    ['hint-p1', 'p1'],
    ['hint-p3-b', 'p3'],
    ['hint-p4a', 'p4'],
    ['geen-hint', null],
  ])('%s → %s', (blok, verwacht) => {
    expect(puzzelUitHintBlok(blok)).toBe(verwacht);
  });
});

describe('berekeningen', () => {
  const sessies: SessieStats[] = [
    {
      p1: { start: 0, opgelost: 120_000, fout: 2, hints: { a: 1 } },
      p2: { start: 120_000, opgelost: 720_000, bijna: 1 },
    },
    {
      p1: { start: 0, opgelost: 240_000 },
      p2: { start: 240_000, fout: 4, hints: { b: 3 } }, // niet opgelost
    },
  ];

  it('puzzelDuur', () => {
    expect(puzzelDuur({ start: 1000, opgelost: 61_000 })).toBe(60_000);
    expect(puzzelDuur({ start: 1000 })).toBeNull();
    expect(puzzelDuur(undefined)).toBeNull();
  });

  it('hoogsteHint', () => {
    expect(hoogsteHint({ hints: { a: 1, b: 3 } })).toBe(3);
    expect(hoogsteHint({})).toBe(0);
  });

  it('gemiddelden per puzzel', () => {
    const [p1, p2] = berekenGemiddelden(sessies, ['p1', 'p2']);
    expect(p1).toMatchObject({ aantal: 2, gemDuurMs: 180_000, gemFout: 1, aandeelHint: 0.5 });
    // p2: duur enkel van de opgeloste sessie, pogingen over beide sessies
    expect(p2).toMatchObject({
      aantal: 1,
      gemDuurMs: 600_000,
      gemFout: 2,
      gemBijna: 0.5,
      aandeelHint: 0.5,
    });
  });

  it('moeilijkste puzzel = langste gemiddelde tijd', () => {
    expect(moeilijkstePuzzel(berekenGemiddelden(sessies, ['p1', 'p2']))).toBe('p2');
    expect(moeilijkstePuzzel([])).toBeNull();
  });
});

describe('host-stats', () => {
  it('formateerDuur', () => {
    expect(formateerDuur(754_000)).toBe('12:34');
    expect(formateerDuur(5_000)).toBe('0:05');
    expect(formateerDuur(null)).toBe('-');
  });

  it('details tonen tijd, pogingen en hints per rol', () => {
    const html = statsDetailHtml(
      { p1: { start: 0, opgelost: 90_000, fout: 1, bijna: 2, hints: { a: 2 } } },
      ['p1', 'p2'],
      { a: 'A', b: 'B' },
    );
    expect(html).toContain('1:30');
    expect(html).toContain('A: stap 2');
    expect(html).toContain('P2');
  });

  it('details tonen wanneer elke hintstap opende en wat er fout ingetikt werd', () => {
    const html = statsDetailHtml(
      {
        p1: {
          start: 1_000,
          opgelost: 600_000,
          fout: 2,
          hints: { '1934': 2 },
          hintTijd: { '1934': { '2': 331_000, '1': 131_000 } },
          invoer: {
            b: { w: 'KLUIZ', o: 'bijna', t: 20 },
            a: { w: '<b>WACHT</b>', o: 'fout', t: 10 },
          },
        },
      },
      ['p1'],
      { '1934': '1934' },
    );
    expect(html).toContain('1934: stap 2');
    expect(html).toContain('na 2:10 · 5:30');
    // In volgorde van tijd, en altijd ge-escaped.
    expect(html).toContain('&lt;b&gt;WACHT&lt;/b&gt;, KLUIZ (bijna)');
    expect(html).not.toContain('<b>WACHT');
  });

  it('lege speldata geeft een duidelijke melding', () => {
    expect(statsDetailHtml(undefined, ['p1'], {})).toContain('Nog geen speldata');
    expect(gemiddeldenHtml([], ['p1'])).toContain('Nog geen speldata');
  });

  it('markeert de moeilijkste puzzel', () => {
    const html = gemiddeldenHtml(
      [{ p1: { start: 0, opgelost: 60_000 }, p2: { start: 0, opgelost: 600_000 } }],
      ['p1', 'p2'],
    );
    expect(html).toMatch(/P2 <span class="stats-zwaarste">moeilijkst/);
  });
});

describe('speeltijd in het host-paneel', () => {
  const klaar = (duurMs: number, spelers: number, extra: SessieData = {}): SessieData => ({
    timerGestart: 1_000_000,
    rapport: { ingediend: true, tijdstip: 1_000_000 + duurMs },
    spelers: Object.fromEntries(Array.from({ length: spelers }, (_, i) => [`r${i}`, 'bezet'])),
    ...extra,
  });

  it('toont speeltijd en lobby tot einde van één sessie', () => {
    const html = sessieDuurHtml(klaar(18 * 60_000, 2, { geopendOp: 1_000_000 - 3 * 60_000 }));
    expect(html).toContain('Speeltijd: <strong>18:00</strong>');
    expect(html).toContain('lobby tot einde: <strong>21:00</strong>');
  });

  it('zegt "niet afgerond" zonder rapport en "niet gestart" zonder timer', () => {
    expect(sessieDuurHtml({ timerGestart: 5 })).toContain('niet afgerond');
    expect(sessieDuurHtml({})).toContain('niet gestart');
  });

  it('telt spelers via geclaimde rollen, anders het geboekte aantal', () => {
    expect(aantalSpelers({ spelers: { a: 'bezet', b: 'bezet', c: 'bezet' } })).toBe(3);
    expect(aantalSpelers({ aantalSpelers: 4 })).toBe(4);
    expect(aantalSpelers({})).toBeNull();
  });

  it('toont tegels met mediaan, bereik en streefduur, en een tabel per aantal spelers', () => {
    const html = speeltijdOverzichtHtml([
      klaar(20 * 60_000, 2),
      klaar(30 * 60_000, 2),
      klaar(16 * 60_000, 4),
      { timerGestart: 0 }, // gestart, niet afgerond
    ]);
    expect(html).toMatch(/Afgerond<\/div>\s*<div class="stats-tegel-waarde">3<\/div>/);
    expect(html).toContain('van 4 gestart');
    expect(html).toMatch(/Mediaan speeltijd<\/div>\s*<div class="stats-tegel-waarde">20:00/);
    expect(html).toContain('gem. 22:00');
    expect(html).toContain('16:00 – 30:00');
    expect(html).toMatch(/stats-tegel-waarde">1 \/ 3</);
    expect(html).toMatch(
      /<td>2 <span class="stats-sub">weinig data<\/span><\/td>\s*<td>2<\/td>\s*<td>25:00<\/td>/,
    );
    expect(html.indexOf('<td>2 ')).toBeLessThan(html.indexOf('<td>4 '));
  });

  it('dimt alles en zegt het eerlijk bij weinig sessies', () => {
    expect(speeltijdOverzichtHtml([klaar(20 * 60_000, 2)])).toContain('stats-tegels stats-weinig');
    const veel = Array.from({ length: WEINIG_DATA }, () => klaar(25 * 60_000, 2));
    const html = speeltijdOverzichtHtml(veel);
    expect(html).not.toContain('stats-weinig');
    expect(html).not.toContain('eerste indruk');
  });

  it('mediaan is bestand tegen één uitschieter', () => {
    expect(mediaan([8, 22, 23, 24])).toBe(22.5);
    expect(mediaan([8, 22, 23])).toBe(22);
  });

  it('meldt het als er nog geen afgeronde sessies zijn', () => {
    expect(speeltijdOverzichtHtml([{ timerGestart: 0 }])).toContain(
      'Nog geen afgeronde sessies in deze selectie (1 gestart)',
    );
  });

  it('toont de versie bij een sessie', () => {
    expect(sessieDuurHtml(klaar(60_000, 2), 'v3')).toContain(
      '<span class="stats-versie">v3</span>',
    );
  });
});
