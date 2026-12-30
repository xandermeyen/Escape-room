import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  normaliseerInvoer,
  beoordeelAntwoord,
  eenTypfoutVarianten,
  controleerAntwoordHash,
  BIJNA_TEKST,
} from '../shared/js/utils.ts';
import {
  KAMER14_ANTWOORD_HASHES,
  KAMER14_ANTWOORD_REGELS,
  normaliseerDagen,
  normaliseerCijfers,
  woordVarianten,
  normaliseerTijd,
} from '../experiences/kamer-14/js/kamer14-config.ts';
import { GEVALLEN } from './kamer14-gevallen.ts';

// ── Hulpfunctie ───────────────────────────────────────────────────────────────

function beoordeel(puzzel: string, invoer: string) {
  return beoordeelAntwoord(
    invoer,
    KAMER14_ANTWOORD_HASHES[puzzel] ?? [],
    KAMER14_ANTWOORD_REGELS[puzzel],
  );
}

// ── Per puzzel: alle schrijfwijzen ────────────────────────────────────────────

for (const [puzzel, { juist, bijna, fout }] of Object.entries(GEVALLEN)) {
  describe(`Kamer 14 ${puzzel.toUpperCase()}`, () => {
    it.each(juist)('aanvaardt "%s"', async invoer => {
      expect(await beoordeel(puzzel, invoer)).toBe('juist');
    });

    if (bijna.length) {
      it.each(bijna)('geeft "bijna" voor "%s"', async invoer => {
        expect(await beoordeel(puzzel, invoer)).toBe('bijna');
      });
    }

    it.each(fout)('weigert "%s"', async invoer => {
      expect(await beoordeel(puzzel, invoer)).toBe('fout');
    });

    it('weigert lege invoer en alleen leestekens', async () => {
      expect(await beoordeel(puzzel, '')).toBe('fout');
      expect(await beoordeel(puzzel, ' ?! ')).toBe('fout');
    });
  });
}

// ── Normalisatie ──────────────────────────────────────────────────────────────

describe('normaliseerInvoer', () => {
  it('maakt kleine letters, haalt accenten en leestekens weg en vat spaties samen', () => {
    expect(normaliseerInvoer('  Maandag,   WOENSDAG! ')).toBe('maandag woensdag');
    expect(normaliseerInvoer('Café')).toBe('cafe');
    expect(normaliseerInvoer('7:35')).toBe('7 35');
  });

  it('negeert onzichtbare tekens en harde spaties', () => {
    expect(normaliseerInvoer('ca​fe')).toBe('cafe');
    expect(normaliseerInvoer('jan peeters')).toBe('jan peeters');
  });
});

describe('normalizers per puzzel', () => {
  it('P1 sorteert dagen in weekvolgorde en laat onbekende woorden staan', () => {
    expect(normaliseerDagen('wo en ma')).toBe('maandag woensdag');
    expect(normaliseerDagen('woensdag maandag geel')).toBe('maandag woensdag geel');
  });

  it('cijfersloten houden enkel de cijfers', () => {
    expect(normaliseerCijfers('€ 312')).toBe('312');
    expect(normaliseerCijfers('05/06')).toBe('0506');
    expect(normaliseerCijfers('geen cijfers')).toBe('geen cijfers');
  });

  it('rapport: elk woord van de zin is een kandidaat, met typfouten vanaf vier letters', () => {
    const v = woordVarianten('bij de markt');
    expect(v).toContain('bij');
    expect(v).toContain('markt');
    expect(v).toContain('mark');
    expect(v).not.toContain('bi');
  });

  it('tijden worden uu:mm', () => {
    for (const t of ['8u20', '8 20', '0820', '820', '8h20', 'om 8u20']) {
      expect(normaliseerTijd(normaliseerInvoer(t))).toBe('08:20');
    }
    expect(normaliseerTijd('11')).toBe('11:00');
    expect(normaliseerTijd('25 99')).toBe('25 99');
    expect(normaliseerTijd('kwart over zes')).toBe('06:15');
    expect(normaliseerTijd('half acht')).toBe('07:30');
    expect(normaliseerTijd('kwart voor 12')).toBe('11:45');
  });
});

describe('eenTypfoutVarianten', () => {
  it('bevat weglating, invoeging, vervanging en omwisseling', () => {
    const v = eenTypfoutVarianten('abc', 'abcx');
    expect(v).toContain('ab'); // weglating
    expect(v).toContain('abxc'); // invoeging
    expect(v).toContain('axc'); // vervanging
    expect(v).toContain('bac'); // omwisseling
    expect(v).not.toContain('abc');
  });
});

// ── Geen antwoorden in de broncode ────────────────────────────────────────────

describe('broncode', () => {
  it('bevat geen plain-text antwoorden', () => {
    const bestanden = [
      '../experiences/kamer-14/js/kamer14-config.ts',
      '../experiences/kamer-14/js/einde.ts',
      '../experiences/kamer-14/js/speler-a.ts',
      '../experiences/kamer-14/js/speler-b.ts',
      '../experiences/kamer-14/js/kamer14-speler.ts',
      '../experiences/kamer-14/js/kamer14-puzzels.ts',
      '../experiences/kamer-14/js/kamer14-geluid.ts',
    ];
    // De vaste schrijfwijzen; losse cijfers zoals een uur staan ook gewoon elders in de code.
    const verboden = ['p0', 'p1', 'p2', 'p4', 'p5', 'bestemming'].map(p =>
      GEVALLEN[p]!.juist[0]!.toLowerCase(),
    );
    verboden.push(GEVALLEN.p5!.juist[1]!);
    for (const bestand of bestanden) {
      const bron = readFileSync(resolve(__dirname, bestand), 'utf8').toLowerCase();
      for (const antwoord of verboden) {
        expect(bron.includes(antwoord), `${bestand} bevat "${antwoord}"`).toBe(false);
      }
    }
  });

  it('heeft één hash per puzzel; enkel de rapportvelden aanvaarden meerdere woorden', () => {
    const verwacht: Record<string, number> = { terug: 3, wie: 7 };
    for (const [sleutel, hashes] of Object.entries(KAMER14_ANTWOORD_HASHES)) {
      expect(hashes, sleutel).toHaveLength(verwacht[sleutel] ?? 1);
    }
  });
});

// ── Melding in de UI ──────────────────────────────────────────────────────────

describe('controleerAntwoordHash met regels', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <input  id="inp" value="" />
      <div    id="fb"></div>
      <button id="btn"></button>
    `;
  });

  async function controleer(invoer: string, onJuist = vi.fn()) {
    (document.getElementById('inp') as HTMLInputElement).value = invoer;
    await controleerAntwoordHash({
      puzzelNr: 'p5',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes: KAMER14_ANTWOORD_HASHES,
      onJuist,
      foutTekst: 'Niet correct.',
      regels: KAMER14_ANTWOORD_REGELS,
    });
    return onJuist;
  }

  it('aanvaardt een andere tijdnotatie', async () => {
    expect(await controleer(GEVALLEN.p5!.juist[4]!)).toHaveBeenCalledOnce();
  });

  it('toont de bijna-melding bij het juiste uur met verkeerde minuten', async () => {
    const onJuist = await controleer(GEVALLEN.p5!.bijna[0]!);
    expect(onJuist).not.toHaveBeenCalled();
    expect(document.getElementById('fb')!.textContent).toBe(BIJNA_TEKST);
    expect(BIJNA_TEKST).toBe('Je zit dicht bij het antwoord. Overleg nog eens.');
  });

  it('toont de gewone fouttekst bij een duidelijk fout antwoord', async () => {
    await controleer('09:12');
    expect(document.getElementById('fb')!.textContent).toBe('Niet correct.');
  });
});
