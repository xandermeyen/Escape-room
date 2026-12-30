import { describe, it, expect, vi, beforeEach } from 'vitest';
import { controleerAntwoordHash, volgendHint } from '../shared/js/utils.ts';

// ── controleerAntwoordHash ────────────────────────────────────────────────────

describe('controleerAntwoordHash', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <input  id="inp" value="" />
      <div    id="fb"></div>
      <button id="btn"></button>
    `;
  });

  it('roept onJuist aan bij correct antwoord', async () => {
    // SHA-256 van 'hello' = 2cf24dba...
    (document.getElementById('inp') as HTMLInputElement).value = 'hello';

    const hashes = { p1: ['2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'] };
    const onJuist = vi.fn();

    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes,
      onJuist,
      foutTekst: 'Fout',
    });

    expect(onJuist).toHaveBeenCalledOnce();
  });

  it('toont "Juist" feedback bij goed antwoord', async () => {
    (document.getElementById('inp') as HTMLInputElement).value = 'hello';

    const hashes = { p1: ['2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'] };

    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes,
      onJuist: vi.fn(),
      foutTekst: 'Fout',
    });

    expect(document.getElementById('fb')!.textContent).toContain('Juist');
  });

  it('roept onJuist NIET aan bij fout antwoord', async () => {
    (document.getElementById('inp') as HTMLInputElement).value = 'foutantwoord';

    const onJuist = vi.fn();
    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes: { p1: ['abc'] },
      onJuist,
      foutTekst: 'Niet correct.',
    });

    expect(onJuist).not.toHaveBeenCalled();
  });

  it('toont foutTekst bij fout antwoord', async () => {
    (document.getElementById('inp') as HTMLInputElement).value = 'foutantwoord';

    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes: { p1: ['abc'] },
      onJuist: vi.fn(),
      foutTekst: 'Probeer opnieuw.',
    });

    expect(document.getElementById('fb')!.textContent).toBe('Probeer opnieuw.');
  });

  it('doet niets bij leeg invoerveld', async () => {
    (document.getElementById('inp') as HTMLInputElement).value = '   '; // alleen spaties

    const onJuist = vi.fn();
    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes: {},
      onJuist,
      foutTekst: 'Fout',
    });

    expect(onJuist).not.toHaveBeenCalled();
  });

  it('is hoofdletter-onafhankelijk', async () => {
    // 'HELLO' moet matchen met de hash van 'hello'
    (document.getElementById('inp') as HTMLInputElement).value = 'HELLO';

    const hashes = { p1: ['2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'] };
    const onJuist = vi.fn();

    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes,
      onJuist,
      foutTekst: 'Fout',
    });

    expect(onJuist).toHaveBeenCalledOnce();
  });

  it('negeert spaties voor en achter het antwoord', async () => {
    (document.getElementById('inp') as HTMLInputElement).value = '  hello  ';

    const hashes = { p1: ['2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'] };
    const onJuist = vi.fn();

    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes,
      onJuist,
      foutTekst: 'Fout',
    });

    expect(onJuist).toHaveBeenCalledOnce();
  });

  it('accepteert meerdere geldige hashes per puzzel', async () => {
    (document.getElementById('inp') as HTMLInputElement).value = 'world';
    // SHA-256 van 'world' = 486ea46224d1bb4fb680f34f7c9ad96a8f24ec88be73ea8e5a6c65260e9cb8a7
    const hashes = {
      p1: [
        '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824', // hello
        '486ea46224d1bb4fb680f34f7c9ad96a8f24ec88be73ea8e5a6c65260e9cb8a7', // world
      ],
    };
    const onJuist = vi.fn();

    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes,
      onJuist,
      foutTekst: 'Fout',
    });

    expect(onJuist).toHaveBeenCalledOnce();
  });

  it('schakelt de knop uit na correct antwoord', async () => {
    (document.getElementById('inp') as HTMLInputElement).value = 'hello';

    const hashes = { p1: ['2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'] };
    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes,
      onJuist: vi.fn(),
      foutTekst: 'Fout',
    });

    expect((document.getElementById('btn') as HTMLButtonElement).disabled).toBe(true);
  });
});

// ── volgendHint ───────────────────────────────────────────────────────────────

describe('volgendHint', () => {
  it('maakt de eerste verborgen hint zichtbaar', () => {
    document.body.innerHTML = `
      <div id="blok">
        <div class="hint-stap verborgen">Hint 1</div>
        <div class="hint-stap verborgen">Hint 2</div>
        <button class="hint-knop">Hint aanvragen</button>
        <button class="hint-verder verborgen">Volgende aanwijzing</button>
      </div>
    `;

    volgendHint('blok');

    const stappen = document.querySelectorAll('.hint-stap');
    expect(stappen[0]!.classList.contains('verborgen')).toBe(false);
    expect(stappen[1]!.classList.contains('verborgen')).toBe(true);
  });

  it('toont de "volgende"-knop zolang er nog hints zijn', () => {
    document.body.innerHTML = `
      <div id="blok">
        <div class="hint-stap verborgen">Hint 1</div>
        <div class="hint-stap verborgen">Hint 2</div>
        <button class="hint-knop">Hint aanvragen</button>
        <button class="hint-verder verborgen">Volgende aanwijzing</button>
      </div>
    `;

    volgendHint('blok');

    expect(document.querySelector('.hint-verder')!.classList.contains('verborgen')).toBe(false);
  });

  it('verbergt de "volgende"-knop als alle hints getoond zijn', () => {
    document.body.innerHTML = `
      <div id="blok">
        <div class="hint-stap verborgen">Hint 1</div>
        <button class="hint-knop">Hint aanvragen</button>
        <button class="hint-verder verborgen">Volgende aanwijzing</button>
      </div>
    `;

    volgendHint('blok');

    expect(document.querySelector('.hint-verder')!.classList.contains('verborgen')).toBe(true);
  });

  it('verbergt de initiële hint-knop bij de eerste aanvraag', () => {
    document.body.innerHTML = `
      <div id="blok">
        <div class="hint-stap verborgen">Hint 1</div>
        <button class="hint-knop">Hint aanvragen</button>
        <button class="hint-verder verborgen">Volgende aanwijzing</button>
      </div>
    `;

    volgendHint('blok');

    expect(document.querySelector('.hint-knop')!.classList.contains('verborgen')).toBe(true);
  });

  it('gooit geen fout als het element niet bestaat', () => {
    expect(() => volgendHint('niet-bestaand')).not.toThrow();
  });

  it('doet niets als alle hints al getoond zijn', () => {
    document.body.innerHTML = `
      <div id="blok">
        <div class="hint-stap">Hint 1 (al zichtbaar)</div>
        <button class="hint-verder verborgen">Volgende aanwijzing</button>
      </div>
    `;

    // Tweede aanroep moet geen wijzigingen doen
    volgendHint('blok');

    expect(document.querySelector('.hint-stap')!.classList.contains('verborgen')).toBe(false);
  });
});

// ── Haakjes voor speldata en hulpmeldingen ────────────────────────────────────

describe('controleerAntwoordHash: opOordeel', () => {
  beforeEach(() => {
    document.body.innerHTML = `<input id="inp" value="" /><div id="fb"></div><button id="btn"></button>`;
  });

  it('geeft het oordeel door, ook bij een fout antwoord', async () => {
    (document.getElementById('inp') as HTMLInputElement).value = 'fout';
    const opOordeel = vi.fn();
    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes: { p1: ['abc'] },
      onJuist: vi.fn(),
      foutTekst: 'Fout',
      regels: {},
      opOordeel,
    });
    expect(opOordeel).toHaveBeenCalledWith('fout');
  });

  it('roept niets aan bij een lege invoer', async () => {
    const opOordeel = vi.fn();
    await controleerAntwoordHash({
      puzzelNr: 'p1',
      inputId: 'inp',
      feedbackId: 'fb',
      btnId: 'btn',
      hashes: { p1: ['abc'] },
      onJuist: vi.fn(),
      foutTekst: 'Fout',
      regels: {},
      opOordeel,
    });
    expect(opOordeel).not.toHaveBeenCalled();
  });
});

describe('volgendHint: hint-geopend', () => {
  it('meldt welke stap van welk blok geopend werd', () => {
    document.body.innerHTML = `
      <div id="hint-p2-b">
        <button class="hint-knop"></button>
        <div class="hint-stap verborgen">1</div>
        <div class="hint-stap verborgen">2</div>
        <button class="hint-verder verborgen"></button>
      </div>`;
    const gezien: unknown[] = [];
    const luister = (e: Event) => gezien.push((e as CustomEvent).detail);
    document.addEventListener('hint-geopend', luister);
    volgendHint('hint-p2-b');
    volgendHint('hint-p2-b');
    document.removeEventListener('hint-geopend', luister);
    expect(gezien).toEqual([
      { blokId: 'hint-p2-b', stap: 1 },
      { blokId: 'hint-p2-b', stap: 2 },
    ]);
  });
});
