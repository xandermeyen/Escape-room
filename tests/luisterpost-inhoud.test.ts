import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  deelKlopt,
  fouteDelen,
  sha256,
} from '../experiences/luisterpost/js/luisterpost-antwoord.ts';
import {
  LUISTERPOST_PUZZELS,
  LUISTERPOST_VRIJGAVE,
} from '../experiences/luisterpost/js/luisterpost-config.ts';
import {
  HINTS,
  HINTS_MET_DRIE,
  hintsVan,
} from '../experiences/luisterpost/js/luisterpost-hints.ts';
import {
  BLADEN,
  GEZIEN,
  KAMERS,
  REGELS,
  TEKENS,
  TREINEN,
  VERSTOPPEN,
  dingenVoor,
  gesprekken,
  kloppen,
  kopVan,
  regelsVan,
  uurVan,
  winkelUur,
} from '../experiences/luisterpost/js/luisterpost-inhoud.ts';
import { STEMMEN } from '../experiences/luisterpost/js/luisterpost-geluid.ts';
import {
  FASE,
  ketenVoor,
  type Aantal,
  type Post,
} from '../experiences/luisterpost/js/luisterpost-regels.ts';
import { vatStiltesSamen } from '../experiences/luisterpost/js/luisterpost-host.ts';

const AANTALLEN: Aantal[] = [3, 4, 5];
const posten = (n: Aantal) => ketenVoor(n);
const tekstVan = (post: Post, fase: number, n: Aantal, trein = 1) =>
  dingenVoor(post, fase, n, trein)
    .map(d => d.tekst)
    .join(' ');
const alles = (fase: number, n: Aantal) =>
  posten(n)
    .map(p => tekstVan(p, fase, n))
    .join(' ');

describe('antwoordcontrole', () => {
  it('sha256 geeft hetzelfde als node, ook over blokgrenzen heen', () => {
    for (const t of ['', 'abc', 'é'.repeat(40), 'x'.repeat(55), 'x'.repeat(56), 'y'.repeat(200)]) {
      expect(sha256(t)).toBe(createHash('sha256').update(t).digest('hex'));
    }
  });

  it('leeg is nooit juist, en fouteDelen zegt waar het misgaat', () => {
    expect(deelKlopt('p2', '1-uur', '')).toBe(false);
    expect(fouteDelen('p2', { '1-uur': '19u05', '1-aantal': '29' })).toEqual(['1-aantal']);
  });

  it('elke trein is op te lossen met wat de posten te zien krijgen', () => {
    const lading = { gesloten: 'gesloten', zeil: 'kanonnen', rijtuig: 'gewonden' };
    TREINEN.forEach((t, i) => {
      const n = i + 1;
      expect(
        fouteDelen('p2', {
          [`${n}-uur`]: t.uur,
          [`${n}-richting`]: t.richting,
          [`${n}-soort`]: lading[t.vorm],
          [`${n}-aantal`]: String(t.lantaarns * 10 + t.rest),
        }),
      ).toEqual([]);
    });
  });

  it('elke post kan verbergen wat er weg moet, en maar één ding is juist', () => {
    for (const post of Object.keys(VERSTOPPEN) as Post[]) {
      const keuzes = VERSTOPPEN[post].map(id =>
        id === 'klok' && post === 'wolwinkel' ? 'klok-22u10' : id,
      );
      expect(keuzes.filter(k => deelKlopt('p4', post, k))).toHaveLength(1);
      for (const id of VERSTOPPEN[post]) {
        expect(KAMERS[post].dingen.some(d => d.id === id)).toBe(true);
      }
    }
  });

  it('wat elke post in P7 ziet, is het juiste stempel', () => {
    expect(fouteDelen('p7', GEZIEN)).toEqual([]);
  });
});

describe('elke post heeft iets nodigs, met 3, 4 en 5 spelers', () => {
  it.each(AANTALLEN)('P1 met %i: alle vier de kaartjes liggen ergens', n => {
    const t = alles(FASE.KLOPPEN, n);
    for (const stuk of ['Fons klopt', 'Juul klopt', 'Godelieve klopt', 'Soldaten kloppen'])
      expect(t).toContain(stuk);
  });

  it.each(AANTALLEN)('P2 met %i: vorm, lantaarns, uur, kant en wagenblad zijn er', n => {
    const dingen = posten(n).flatMap(p => dingenVoor(p, FASE.TREINEN, n, 1));
    const figuren = dingen.map(d => d.figuur ?? '');
    expect(figuren.some(f => f.startsWith('wagon-'))).toBe(true);
    expect(figuren.some(f => f.startsWith('lantaarns-'))).toBe(true);
    expect(figuren).toContain('wagenblad');
    expect(alles(FASE.TREINEN, n)).toContain('19u05');
    const kant = alles(FASE.TREINEN, n).includes('het westen') || figuren.includes('richting-west');
    expect(kant).toBe(true);
  });

  it.each(AANTALLEN)('P4 met %i: voor elk verboden ding hangt er ergens anders een regel', n => {
    const regels: [string, Post][] = [
      ['Duiven', 'zolder'],
      ['klok wijst de Duitse tijd', 'wolwinkel'],
      ['Kranten', 'pastorie'],
    ];
    if (n > 3) regels.push(['Landkaarten', 'seinhuis']);
    if (n === 5) regels.push(['Verrekijkers', 'molen']);
    for (const [stuk, post] of regels) {
      const bij = posten(n).filter(p => tekstVan(p, FASE.CONTROLE, n).includes(stuk));
      expect(bij.length).toBeGreaterThan(0);
      expect(bij).not.toContain(post);
    }
  });

  it.each(AANTALLEN)('P5 met %i: elke regel zit bij precies één post', n => {
    const ids = posten(n).flatMap(p => regelsVan(p, n).map(r => r.id));
    expect(ids.sort()).toEqual(REGELS.map(r => r.id).sort());
  });

  it.each(AANTALLEN)('P6 en P9 met %i: elk stuk van de sleutel ligt er', n => {
    for (const stuk of ['Winterpatroon', 'Zomerpatroon', 'wintergoed', 'offerblok'])
      expect(alles(FASE.RAPPORTEN, n)).toContain(stuk);
    for (const stuk of ['Weelde: draad', 'Essen: draad', 'Ravels: draad', 'Amsterdam', 'Frieda'])
      expect(alles(FASE.KLOKKEN, n)).toContain(stuk);
  });

  it.each(AANTALLEN)(
    'P1 met %i: de drie deuren zijn op te lossen, en geen kaartje past thuis',
    n => {
      const wie: Record<string, string> = { LKL: 'Godelieve', KKK: 'Soldaten', KKL: 'Fons' };
      const deuren = Object.entries(kloppen(n)) as [Post, string][];
      expect(deuren).toHaveLength(3);
      for (const [post, ritme] of deuren) {
        expect(ketenVoor(n)).toContain(post);
        expect(deelKlopt('p1', post, ritme === 'KKK' ? 'dicht' : 'open')).toBe(true);
        expect(deelKlopt('p1', post, ritme === 'KKK' ? 'open' : 'dicht')).toBe(false);
        expect(tekstVan(post, FASE.KLOPPEN, n)).not.toContain(`${wie[ritme]} klop`);
      }
    },
  );

  it.each(AANTALLEN)('P8 met %i: elk van de drie verdachten zit bij een post die meespeelt', n => {
    const wie = gesprekken(n);
    expect(Object.values(wie).sort()).toEqual(['fons', 'godelieve', 'juul']);
    for (const post of Object.keys(wie)) expect(ketenVoor(n)).toContain(post);
  });

  it('met drie komt er nergens een seinhuis voor', () => {
    const teksten = [
      ...Object.values(FASE).flatMap(f => [alles(f, 3), kopVan(f, 3)?.uitleg ?? '']),
      ...Object.keys(HINTS).flatMap(p => hintsVan(p, 3)),
    ];
    for (const t of teksten) {
      expect(t).not.toContain('seinhuis');
      expect(t).not.toContain('{');
    }
    expect(kopVan(FASE.TEKENS, 4)?.uitleg).toContain('het seinhuis moet weten');
    expect(Object.keys(HINTS)).toEqual(expect.arrayContaining(Object.keys(HINTS_MET_DRIE)));
  });

  it('de bladen van P7 hebben dezelfde zes tekens, maar nooit dezelfde volgorde', () => {
    const bladen = Object.values(BLADEN);
    for (const b of bladen) expect([...b].sort()).toEqual([...TEKENS].sort());
    expect(new Set(bladen.map(b => b.join())).size).toBe(bladen.length);
  });

  it('een bijgelegde tekst verandert het vaste voorwerp niet', () => {
    const raam = dingenVoor('molen', FASE.KLOKKEN, 5, 1).find(d => d.id === 'raam')!;
    raam.tekst = 'Soldaten';
    expect(tekstVan('molen', FASE.KLOKKEN, 5)).not.toContain('Soldaten');
  });

  it('de wandklok loopt een uur achter tot na de controle', () => {
    expect(uurVan(FASE.CONTROLE, 1)).toBe('22u10');
    expect(winkelUur(FASE.CONTROLE, 1)).toBe('21u10');
    expect(winkelUur(FASE.RAPPORTEN, 1)).toBe(uurVan(FASE.RAPPORTEN, 1));
  });
});

describe('volledigheid', () => {
  it('elke puzzel heeft drie hints en een plaats in de vrijgave', () => {
    expect(Object.keys(HINTS)).toEqual(LUISTERPOST_PUZZELS);
    expect(Object.keys(LUISTERPOST_VRIJGAVE)).toEqual(LUISTERPOST_PUZZELS);
  });

  it('teksten bevatten geen lang streepje', () => {
    const map = resolve(__dirname, '../experiences/luisterpost/js');
    for (const f of ['inhoud', 'hints', 'slot', 'geluid', 'puzzels'])
      expect(readFileSync(`${map}/luisterpost-${f}.ts`, 'utf8')).not.toMatch(/[\u2013\u2014]/);
  });

  it('elke stem heeft een ondertitel', () => {
    for (const s of Object.values(STEMMEN)) expect(s.tekst.length).toBeGreaterThan(20);
  });
});

describe('host-paneel', () => {
  it('telt lobby, stiltes en eindes', () => {
    const lamp = { r: 'K', n: 10, dicht: true, t: 1, cijfer: 1, onleesbaar: 2 };
    const rijen = new Map(
      vatStiltesSamen([
        { geopendOp: 1, luisterpost: { fase: { nr: 0, start: 1, keten: 0 } } },
        {
          aantalSpelers: 4,
          luisterpost: {
            fase: { nr: 18, start: 1, keten: 0 },
            lamp: { zolder: lamp },
            meting: { zolder: { n: 3, mediaan: 120, max: 300 } },
            velden: { 'snap-zolder': 'beetje' },
          },
          rapport: { inhoud: { conclusie: 'zwijgen' } },
        },
      ]),
    );
    expect(rijen.get('Lobby geopend, nooit gestart')).toBe('1');
    expect(rijen.get('Met hoeveel gespeeld')).toBe('4 spelers: 1');
    expect(rijen.get('Lichtreeksen')).toBe('10, waarvan 20% onleesbaar');
    expect(rijen.get('Hoe snel het licht aankomt')).toBe('meestal 120 ms');
    expect(rijen.get('Eindes')).toBe('De omweg: 1');
    expect(rijen.get('Snapten ze waarom')).toBe('een beetje: 1');
  });
});
