import { test, expect, type Page } from '@playwright/test';

/**
 * P8 en P9 lopen door elkaar: de val klapt na 45 seconden dicht, en de groep kan P9 dan al
 * opgelost hebben. Vroeger sprong het spel meteen verder en zag niemand wie het lek was.
 */
const DB = 'e2e-firebase-db';

test('wie P9 snel oplost, ziet het bewijs van de val nog bij het kiezen', async ({ context }) => {
  await context.addInitScript(sleutel => {
    if (!location.protocol.startsWith('http') || localStorage.getItem(sleutel)) return;
    const nu = Date.now();
    const sessie = {
      aangemaakt: nu,
      actief: true,
      ervaringsId: 'luisterpost',
      aantalSpelers: 3,
      timerGestart: nu - 600_000,
      puzzels: {},
      rapport: { ingediend: false },
      luisterpost: {
        // De val klapt over vijf seconden dicht, en P9 is al opgelost.
        fase: { nr: 13, start: nu - 40_000, keten: 0 },
        velden: {
          aantal: '3',
          'ok-p9': '1',
          'lokaas-godelieve': 'brug',
          'lokaas-juul': 'watertoren',
          'lokaas-fons': 'hoeve',
        },
      },
    };
    localStorage.setItem(sleutel, JSON.stringify({ sessions: { 'VAL-1': sessie } }));
  }, DB);

  const open = async (post: string): Promise<Page> => {
    const page = await context.newPage();
    await page.goto(`/experiences/luisterpost/?sessie=VAL-1&post=${post}`);
    return page;
  };
  const zolder = await open('zolder');
  const wolwinkel = await open('wolwinkel');

  await expect(zolder.locator('#scherm h1')).toHaveText('Voor jullie vertrekken');
  await expect(zolder.locator('.blad p')).toHaveText('Soldaten bij de brug. Ze zoeken iets.');
  await expect(wolwinkel.locator('.val')).toContainText('Wie ziet er soldaten, en waar?');
});
