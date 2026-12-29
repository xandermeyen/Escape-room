import { test, expect, type Page } from '@playwright/test';

/**
 * Opmaak van de productiebuild (zie e2e/config/playwright.opmaak.config.ts).
 *
 * Geen pixelvergelijking, maar een paar berekende stijlen die eerder stuk
 * gingen zonder dat een andere test het merkte:
 * - .btn-outline en .btn-nav verloren hun rand toen Vite de CSS anders ging bundelen;
 * - het hero-canvas bleef 300 x 150 px in plaats van de hele hero te vullen;
 * - de taalknoppen moeten op elke sitepagina zichtbaar zijn, ook in het Nederlands
 *   (behalve op de 404-pagina, die haar taal zelf kiest).
 */

const SITEPAGINAS = [
  '/',
  '/en/',
  '/kamer-14/',
  '/en/kamer-14/',
  '/dua/',
  '/en/dua/',
  '/luisterpost/',
  '/en/luisterpost/',
  '/privacy.html',
  '/en/privacy.html',
  '/404.html',
];

async function open(page: Page, pad: string): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem(
      'bureaux-cookiekeuze',
      JSON.stringify({ analytics: false, tijdstip: Date.now(), versie: 1 }),
    );
    // Geen taalsuggestie-balk die over de nav valt.
    localStorage.setItem('bureaux-taal', document.documentElement.lang || 'nl');
  });
  await page.goto(pad);
  await page.waitForLoadState('load');
}

for (const pad of SITEPAGINAS) {
  test(`${pad}: knoppen met rand, taalknoppen zichtbaar, geen horizontale scroll`, async ({
    page,
  }) => {
    await open(page, pad);

    const randen = await page
      .locator('.btn-outline:visible, .btn-nav:visible')
      .evaluateAll(els => els.map(e => getComputedStyle(e).borderTopWidth));
    expect(randen.length, 'minstens één omlijnde knop op de pagina').toBeGreaterThan(0);
    for (const rand of randen) expect(rand).not.toBe('0px');

    // De 404-pagina heeft geen taalknop: ze kiest haar taal zelf uit het adres.
    if (pad !== '/404.html') {
      await expect(page.locator('[data-taal="nl"]:visible').first()).toBeVisible();
      await expect(page.locator('[data-taal="en"]:visible').first()).toBeVisible();
    }

    const breedte = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      venster: document.documentElement.clientWidth,
    }));
    expect(breedte.scroll).toBeLessThanOrEqual(breedte.venster);
  });
}

for (const pad of ['/', '/en/']) {
  test(`${pad}: hero-canvas vult de hele hero`, async ({ page }) => {
    await open(page, pad);
    const canvas = page.locator('#hero-canvas');
    await expect(canvas).toBeAttached();
    const hero = await canvas.evaluate(c => {
      const h = (c.parentElement ?? c).getBoundingClientRect();
      const r = c.getBoundingClientRect();
      return { heroB: h.width, heroH: h.height, b: r.width, h: r.height };
    });
    expect(hero.b).toBeGreaterThanOrEqual(hero.heroB - 1);
    expect(hero.h).toBeGreaterThanOrEqual(hero.heroH - 1);
  });
}

test('gsm-breedte: geen horizontale scroll op de homepage', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await open(page, '/');
  const breedte = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    venster: document.documentElement.clientWidth,
  }));
  expect(breedte.scroll).toBeLessThanOrEqual(breedte.venster);
});

for (const pad of ['/', '/kamer-14/', '/dua/', '/en/dua/', '/luisterpost/', '/privacy.html']) {
  test(`${pad}: gsm-menu toont alle links, zonder iets af te knippen`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await open(page, pad);
    await page.locator('#navToggle').click();
    const menu = page.locator('#navLinks');
    await expect(menu).toHaveClass(/open/);
    // Wachten tot de uitklapanimatie klaar is.
    await expect
      .poll(() => menu.evaluate(m => m.scrollHeight - m.clientHeight))
      .toBeLessThanOrEqual(1);
    // Taalknoppen op dezelfde lijn als de andere links.
    const tekstBegin = (selector: string) =>
      menu
        .locator(selector)
        .first()
        .evaluate(
          a => a.getBoundingClientRect().left + parseFloat(getComputedStyle(a).paddingLeft),
        );
    expect(Math.round(await tekstBegin('.nav-taal a'))).toBe(
      Math.round(await tekstBegin(':scope > li > a:not(.btn-nav)')),
    );
  });
}

for (const pad of ['/dua/', '/en/dua/']) {
  test(`${pad} op gsm: niets valt buiten het scherm`, async ({ page }) => {
    // body knipt af (overflow-x: hidden), dus kijk naar de elementen zelf: het
    // dossier stond hier in twee kolommen en was op gsm voor de helft onleesbaar.
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, pad);
    const buiten = await page.evaluate(() =>
      Array.from(document.querySelectorAll('section *, footer *'))
        .filter(e => e.getBoundingClientRect().right > window.innerWidth + 1)
        .map(e => `${e.tagName}.${e.getAttribute('class') ?? ''}`),
    );
    expect(buiten).toEqual([]);
  });
}

// Bootstrap maakt de achtergrond wit. Laadt het na onze eigen stijlen (de volgorde
// hangt af van hoe Vite de build opdeelt), dan mag het toch niet winnen.
for (const pad of [
  '/experiences/kamer-14/',
  '/experiences/kamer-14/tijd-voorbij.html',
  '/experiences/kamer-14/host-panel.html',
  '/experiences/dua/',
  '/experiences/dua/host-panel.html',
  '/experiences/luisterpost/',
  '/experiences/luisterpost/host-panel.html',
]) {
  test(`${pad}: donkere achtergrond, Bootstrap wint niet`, async ({ page }) => {
    // Enkel de html en css: zonder sessie stuurt het script je anders weg.
    await page.route('**/*.js', route => route.abort());
    await page.goto(pad);
    const helderheid = await page.evaluate(() => {
      const [r = 255, g = 255, b = 255] = (
        getComputedStyle(document.body).backgroundColor.match(/\d+/g) ?? []
      ).map(Number);
      return Math.max(r, g, b);
    });
    expect(helderheid).toBeLessThan(100);
  });
}
