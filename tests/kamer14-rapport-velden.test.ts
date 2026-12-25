import { describe, it, expect } from 'vitest';
import {
  eindeVanSessie,
  foutVeldenBijPoging,
  foutVeldenDetailsHtml,
  foutVeldenVanSessie,
  leesVelden,
  rapportOverzichtHtml,
} from '../experiences/kamer-14/js/rapport-velden.ts';

const gestart = { timerGestart: 1 };

describe('Kamer 14: foute vragen in het rapport', () => {
  it('leest enkel bekende veldnamen', () => {
    expect(leesVelden('tijdstip,wie')).toEqual(['tijdstip', 'wie']);
    expect(leesVelden('wie,iets,<b>')).toEqual(['wie']);
    expect(leesVelden(undefined)).toEqual([]);
    expect(leesVelden(3)).toEqual([]);
  });

  it('per poging en per sessie', () => {
    const rapport = { fouten: 2, foutVelden: { 1: 'tijdstip', 2: 'tijdstip,wie' } };
    expect(foutVeldenBijPoging(rapport, 2)).toEqual(['tijdstip', 'wie']);
    expect(foutVeldenBijPoging(rapport, 3)).toEqual([]);
    expect(foutVeldenBijPoging(undefined, 1)).toEqual([]);
    expect(foutVeldenVanSessie({ rapport })).toEqual([['tijdstip'], ['tijdstip', 'wie']]);
  });

  it('korte tekst voor het host-paneel', () => {
    const html = foutVeldenDetailsHtml({
      rapport: { foutVelden: { 1: 'tijdstip,wie', 2: 'wie' } },
    });
    expect(html).toContain('<summary>3 fouten</summary>');
    expect(html).toContain('Poging 1: terug om, voor wie');
    expect(html).toContain('Poging 2: voor wie');
    expect(foutVeldenDetailsHtml({ rapport: { foutVelden: { 1: 'wie' } } })).toContain(
      '<summary>1 fout</summary>',
    );
    expect(foutVeldenDetailsHtml({ rapport: {} })).toBe('');
  });
});

describe('Kamer 14: einde per sessie', () => {
  it('ingediend: de keuze, onbekende keuze wordt "morgen"', () => {
    expect(eindeVanSessie({ rapport: { ingediend: true, inhoud: { conclusie: 'alles' } } })).toBe(
      'alles',
    );
    expect(eindeVanSessie({ rapport: { ingediend: true, inhoud: {} } })).toBe('morgen');
  });

  it('twee keer fout is vermist, één keer fout nog geen einde', () => {
    expect(eindeVanSessie({ rapport: { fouten: 2 } })).toBe('vermist');
    expect(eindeVanSessie({ rapport: { fouten: 1 } })).toBeNull();
    expect(eindeVanSessie({})).toBeNull();
  });
});

describe('Kamer 14: rapportoverzicht in de speldata', () => {
  it('telt vermist mee als uitgespeeld en toont de eindes', () => {
    const html = rapportOverzichtHtml([
      { ...gestart, rapport: { ingediend: true, inhoud: { conclusie: 'niets' } } },
      { ...gestart, rapport: { fouten: 2, foutVelden: { 1: 'tijdstip', 2: 'tijdstip,wie' } } },
      { ...gestart, rapport: { fouten: 2, foutVelden: { 1: 'vervoer' } } },
      { ...gestart },
    ]);
    expect(html).toContain('Uitgespeeld: <strong>3</strong> van 4 gestart');
    expect(html).toContain('1 met een goed rapport, 2 vermist');
    expect(html).toContain('Een dag voor Lena: <strong>1</strong>');
    expect(html).toContain('Vermist: <strong>2</strong>');
    expect(html).toContain('Fout in het rapport (3 pogingen)');
    // Meest foute vraag eerst.
    expect(html.indexOf('terug om')).toBeLessThan(html.indexOf('vervoer'));
  });

  it('niets zolang niemand uitspeelde', () => {
    expect(rapportOverzichtHtml([gestart, { rapport: { fouten: 1 } }])).toBe('');
  });
});
