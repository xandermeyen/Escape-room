import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Kamer 14, einde: de foute rapporten tellen voor de hele sessie (Firebase,
 * rapport/fouten). Beide spelers hebben samen twee kansen en zien hetzelfde
 * einde, ook wie zelf niets fout indiende.
 */
type Rapport = {
  ingediend?: boolean;
  fouten?: number;
  foutVelden?: Record<string, string>;
  concept?: Record<string, string>;
  inhoud?: { conclusie?: string };
} | null;
let rapportLuisteraars: ((r: Rapport) => void)[] = [];
const diendRapportIn = vi.fn(() => Promise.resolve());
const sluitSessie = vi.fn(() => Promise.resolve());
const registreerFoutRapport = vi.fn((sessie: string) => Promise.resolve(sessie ? 1 : 0));
const zetConcept = vi.fn<(s: string, veld: string, waarde: string) => Promise<void>>(() =>
  Promise.resolve(),
);
const bewaarFoutVelden = vi.fn<(s: string, p: number, v: string[]) => Promise<void>>(() =>
  Promise.resolve(),
);

vi.mock('../shared/js/sentry.ts', () => ({}));
vi.mock('../shared/js/firebase-config.ts', () => ({ db: {}, app: {} }));
vi.mock('../shared/js/auth.ts', () => ({ authReady: Promise.resolve() }));
vi.mock('../shared/js/meet.ts', () => ({ meetSpel: () => {} }));
vi.mock('../shared/js/session.ts', () => ({
  sluitSessie: (...args: unknown[]) => sluitSessie(...(args as [])),
  haalTijden: () => Promise.resolve({}),
}));
vi.mock('../experiences/kamer-14/js/kamer14-rapport.ts', () => ({
  luisterNaarRapport: (_s: string, cb: (r: Rapport) => void) => rapportLuisteraars.push(cb),
  diendRapportIn: (...args: unknown[]) => diendRapportIn(...(args as [])),
  registreerFoutRapport: (s: string) => registreerFoutRapport(s),
  bewaarFoutVelden: (s: string, p: number, v: string[]) => bewaarFoutVelden(s, p, v),
  zetConcept: (s: string, veld: string, waarde: string) => zetConcept(s, veld, waarde),
}));
vi.mock('../shared/js/review-form.ts', () => ({ koppelReviewFormulier: () => {} }));
vi.mock('../shared/js/deel.ts', () => ({ koppelDeelKnop: () => {} }));
vi.mock('../shared/js/verdeling.ts', () => ({
  haalDuren: () => Promise.resolve([]),
  percentielSneller: () => null,
  prestatieTekst: () => null,
}));
vi.mock('../experiences/kamer-14/js/audio.ts', () => ({
  speelStem: () => ({ addEventListener: () => {}, pause: () => {} }),
  hervatAudio: () => {},
}));

const html = readFileSync(resolve(__dirname, '../experiences/kamer-14/einde.html'), 'utf8');
const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/)?.[1] ?? '').replace(
  /<script[\s\S]*?<\/script>/g,
  '',
);

const FOUT = { bestemming: 'Hasselt', wie: 'haar dochter Noor', vervoer: 'bus', tijdstip: '17u51' };
const actief = () => document.querySelector('.einde-scherm.actief')?.id;
const waarschuwingZichtbaar = () =>
  document.getElementById('an-waarschuwing')!.classList.contains('zichtbaar');
const eindeTitel = () => document.getElementById('einde-titel')?.textContent;
const meldRapport = (r: Rapport) => rapportLuisteraars.forEach(cb => cb(r));

let teller = 0;
async function laadPagina(): Promise<void> {
  teller += 1;
  window.history.replaceState({}, '', `/experiences/kamer-14/einde.html?sessie=GED-${teller}`);
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
  document.body.innerHTML = body;
  rapportLuisteraars = [];
  vi.resetModules();
  await import('../experiences/kamer-14/js/einde.ts');
}

async function dienFoutIn(): Promise<void> {
  for (const [id, waarde] of Object.entries(FOUT)) {
    (document.getElementById(`r-${id}`) as HTMLInputElement).value = waarde;
  }
  (document.querySelector('input[name="keuze"][value="morgen"]') as HTMLInputElement).click();
  document.getElementById('btn-indienen')!.click();
  await vi.waitFor(() => expect(registreerFoutRapport).toHaveBeenCalled());
  await new Promise(r => setTimeout(r, 20));
}

describe('Kamer 14 einde: foute rapporten tellen per sessie', () => {
  beforeEach(() => {
    sessionStorage.clear();
    diendRapportIn.mockClear();
    sluitSessie.mockClear();
    registreerFoutRapport.mockReset();
    bewaarFoutVelden.mockClear();
    zetConcept.mockClear();
  });

  it('eerste fout rapport van de sessie: waarschuwing, geen einde', async () => {
    await laadPagina();
    registreerFoutRapport.mockResolvedValue(1);
    await dienFoutIn();
    expect(waarschuwingZichtbaar()).toBe(true);
    expect(actief()).not.toBe('scherm-einde');
    expect(sluitSessie).not.toHaveBeenCalled();
  });

  it('de andere speler diende al een fout rapport in: één fout van mij is genoeg voor Vermist', async () => {
    await laadPagina();
    registreerFoutRapport.mockResolvedValue(2);
    await dienFoutIn();
    expect(actief()).toBe('scherm-einde');
    expect(eindeTitel()).toBe('Vermist');
    expect(sluitSessie).toHaveBeenCalled();
    expect(diendRapportIn).not.toHaveBeenCalled();
  });

  it('wie zelf niets fout deed, ziet de waarschuwing van An als de ander faalt', async () => {
    await laadPagina();
    meldRapport({ ingediend: false, fouten: 1 });
    expect(waarschuwingZichtbaar()).toBe(true);
    expect(actief()).not.toBe('scherm-einde');
  });

  it('wie zelf niets fout deed, krijgt ook Vermist na twee foute rapporten', async () => {
    await laadPagina();
    meldRapport({ ingediend: false, fouten: 2 });
    expect(actief()).toBe('scherm-einde');
    expect(eindeTitel()).toBe('Vermist');
  });

  it('na Vermist kan deze speler niet alsnog een rapport indienen', async () => {
    await laadPagina();
    meldRapport({ ingediend: false, fouten: 2 });
    document.getElementById('btn-indienen')!.click();
    await new Promise(r => setTimeout(r, 20));
    expect(diendRapportIn).not.toHaveBeenCalled();
    expect(registreerFoutRapport).not.toHaveBeenCalled();
  });

  it('een fout rapport bewaart enkel welke vragen fout waren', async () => {
    await laadPagina();
    registreerFoutRapport.mockResolvedValue(1);
    await dienFoutIn();
    expect(bewaarFoutVelden).toHaveBeenCalledTimes(1);
    const [, poging, velden] = bewaarFoutVelden.mock.calls[0]!;
    expect(poging).toBe(1);
    expect(velden.length).toBeGreaterThan(0);
    velden.forEach(v => expect(['bestemming', 'wie', 'vervoer', 'tijdstip']).toContain(v));
  });

  const gemarkeerd = (veld: string) =>
    document.getElementById(`r-${veld}`)!.classList.contains('fout');

  it('fout rapport van de andere speler: dezelfde vragen worden aangeduid', async () => {
    await laadPagina();
    meldRapport({ ingediend: false, fouten: 1, foutVelden: { 1: 'tijdstip,wie' } });
    expect(waarschuwingZichtbaar()).toBe(true);
    expect(gemarkeerd('tijdstip')).toBe(true);
    expect(gemarkeerd('wie')).toBe(true);
    expect(gemarkeerd('bestemming')).toBe(false);
  });

  it('eigen fout rapport: de eigen aanduiding blijft staan', async () => {
    await laadPagina();
    registreerFoutRapport.mockResolvedValue(1);
    await dienFoutIn();
    const voor = ['bestemming', 'wie', 'vervoer', 'tijdstip'].map(gemarkeerd);
    meldRapport({ ingediend: false, fouten: 1, foutVelden: { 1: 'bestemming' } });
    expect(['bestemming', 'wie', 'vervoer', 'tijdstip'].map(gemarkeerd)).toEqual(voor);
  });

  it('zonder verbinding telt het toestel zelf verder (twee keer fout is Vermist)', async () => {
    await laadPagina();
    registreerFoutRapport.mockRejectedValue(new Error('offline'));
    await dienFoutIn();
    expect(waarschuwingZichtbaar()).toBe(true);
    registreerFoutRapport.mockClear();
    await dienFoutIn();
    expect(eindeTitel()).toBe('Vermist');
  });
});

describe('Kamer 14 einde: wat geen kans kost', () => {
  const JUIST = { ...FOUT, bestemming: 'Diest' };
  const dienIn = async (velden: Record<string, string>): Promise<void> => {
    for (const [id, waarde] of Object.entries(velden)) {
      (document.getElementById(`r-${id}`) as HTMLInputElement).value = waarde;
    }
    (document.querySelector('input[name="keuze"][value="morgen"]') as HTMLInputElement).click();
    document.getElementById('btn-indienen')!.click();
    await new Promise(r => setTimeout(r, 60));
  };
  const hulp = (veld: string) => document.getElementById(`fout-${veld}`)!;

  beforeEach(async () => {
    sessionStorage.clear();
    registreerFoutRapport.mockReset();
    registreerFoutRapport.mockResolvedValue(1);
    diendRapportIn.mockClear();
    await laadPagina();
  });

  it('een lege vraag', async () => {
    await dienIn({ ...JUIST, vervoer: '' });
    expect(registreerFoutRapport).not.toHaveBeenCalled();
    expect(diendRapportIn).not.toHaveBeenCalled();
    expect(hulp('vervoer').textContent).toContain('nog leeg');
    expect(waarschuwingZichtbaar()).toBe(false);
  });

  it.each([
    ['bestemming', 'Grote Markt', 'welke stad'],
    ['wie', 'Marie', 'jarig'],
  ])('bijna juist bij %s: een gerichte tip', async (veld, invoer, tip) => {
    await dienIn({ ...JUIST, [veld]: invoer });
    expect(registreerFoutRapport).not.toHaveBeenCalled();
    expect(diendRapportIn).not.toHaveBeenCalled();
    expect(hulp(veld).classList).toContain('zichtbaar');
    expect(hulp(veld).textContent).toContain(tip);

    // Daarna gewoon juist: het rapport gaat door.
    await dienIn(JUIST);
    expect(diendRapportIn).toHaveBeenCalledTimes(1);
  });

  it('bijna juist naast een echte fout kost wel een kans', async () => {
    await dienIn({ ...JUIST, wie: 'Marie', vervoer: 'trein' });
    expect(registreerFoutRapport).toHaveBeenCalledTimes(1);
  });
});

describe('Kamer 14 einde: terug naar de kamer', () => {
  it('met een rol in de URL is er een link terug, zonder rol niet', async () => {
    await laadPagina();
    const link = () => document.getElementById('rapport-terug') as HTMLAnchorElement;
    expect(link().hidden).toBe(true);
    window.history.replaceState({}, '', '/experiences/kamer-14/einde.html?sessie=GED-R&rol=b');
    document.body.innerHTML = body;
    vi.resetModules();
    await import('../experiences/kamer-14/js/einde.ts');
    expect(link().hidden).toBe(false);
    expect(link().getAttribute('href')).toBe('speler-b.html?sessie=GED-R');
  });
});

describe('Kamer 14 einde: één gezamenlijk rapport', () => {
  const veld = (id: string) => document.getElementById(`r-${id}`) as HTMLInputElement;
  const keuze = (w: string) =>
    document.querySelector(`input[name="keuze"][value="${w}"]`) as HTMLInputElement;

  beforeEach(() => {
    sessionStorage.clear();
    zetConcept.mockClear();
  });

  it('wat je typt, wordt gedeeld (na een korte pauze)', async () => {
    await laadPagina();
    veld('wie').value = 'iemand';
    veld('wie').dispatchEvent(new Event('input'));
    expect(zetConcept).not.toHaveBeenCalled();
    await vi.waitFor(() =>
      expect(zetConcept).toHaveBeenCalledWith(expect.any(String), 'wie', 'iemand'),
    );
  });

  it('een veld verlaten verstuurt meteen', async () => {
    await laadPagina();
    veld('vervoer').value = 'fiets';
    veld('vervoer').dispatchEvent(new Event('input'));
    veld('vervoer').dispatchEvent(new Event('blur'));
    expect(zetConcept).toHaveBeenCalledWith(expect.any(String), 'vervoer', 'fiets');
  });

  it('de keuze wordt gedeeld', async () => {
    await laadPagina();
    keuze('niets').click();
    expect(zetConcept).toHaveBeenCalledWith(expect.any(String), 'conclusie', 'niets');
  });

  it('wat de ander typt en kiest, verschijnt hier', async () => {
    await laadPagina();
    meldRapport({ ingediend: false, concept: { bestemming: 'ergens', conclusie: 'alles' } });
    expect(veld('bestemming').value).toBe('ergens');
    expect(keuze('alles').checked).toBe(true);
  });

  it('een veld waarin je zelf typt, wordt niet overschreven', async () => {
    await laadPagina();
    veld('tijdstip').focus();
    veld('tijdstip').value = '12:00';
    meldRapport({ ingediend: false, concept: { tijdstip: '13:00', wie: 'iemand' } });
    expect(veld('tijdstip').value).toBe('12:00');
    expect(veld('wie').value).toBe('iemand');
  });
});
