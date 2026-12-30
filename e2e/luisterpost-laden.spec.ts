import { test, expect, type BrowserContext, type Page } from '@playwright/test';

/**
 * Het slot van De Luisterpost (luisterpost-slot.ts) laadt pas op het einde. Valt het
 * internet net dan weg, dan moet de pagina blijven werken, het zelf opnieuw proberen
 * en de spelers zeggen wat er aan de hand is.
 */
const DB = 'e2e-firebase-db';
const SLOT = '**/luisterpost-slot.ts*';
const FASE_WAAROM = 16;

async function zaai(
  context: BrowserContext,
  code: string,
  extra: { fase: number; gestart: number },
): Promise<void> {
  await context.addInitScript(
    ([sleutel, c, e]) => {
      if (!location.protocol.startsWith('http') || localStorage.getItem(sleutel)) return;
      const sessie = {
        aangemaakt: Date.now(),
        actief: true,
        ervaringsId: 'luisterpost',
        aantalSpelers: 3,
        timerGestart: Date.now() - e.gestart,
        rapport: { ingediend: false },
        luisterpost: { fase: { nr: e.fase, start: Date.now(), keten: 0 } },
      };
      localStorage.setItem(sleutel, JSON.stringify({ sessions: { [c]: sessie } }));
    },
    [DB, code, extra] as const,
  );
}

/** Houdt het slotbestand tegen en telt hoe vaak de pagina het probeert te laden. */
async function blokkeerSlot(page: Page): Promise<() => number> {
  let pogingen = 0;
  await page.route(SLOT, route => {
    pogingen++;
    return route.abort();
  });
  return () => pogingen;
}

const open = (page: Page, code: string) =>
  page.goto(`/experiences/luisterpost/?sessie=${code}&post=zolder`);

test('laadt de uitleg niet, dan blijft de pagina werken en komt ze later toch', async ({
  context,
}) => {
  await zaai(context, 'LUI-NET', { fase: FASE_WAAROM, gestart: 60_000 });
  const page = await context.newPage();
  const pogingen = await blokkeerSlot(page);
  await open(page, 'LUI-NET');

  await expect(page.locator('#nieuws')).toContainText('laadt niet');
  await page.waitForTimeout(3000);
  expect(pogingen()).toBeLessThan(5);
  await page.click('#btn-hulp');
  await expect(page.locator('#hulp')).toBeVisible();
  await page.click('#hulp-sluit');

  await page.unroute(SLOT);
  await expect(page.locator('#scherm h1').first()).toHaveText('Jullie zijn erdoor', {
    timeout: 15_000,
  });
});

test('laadt het einde niet als de klok om is, dan komt het later toch', async ({ context }) => {
  await zaai(context, 'LUI-OM', { fase: 5, gestart: 76 * 60_000 });
  const page = await context.newPage();
  await blokkeerSlot(page);
  await open(page, 'LUI-OM');

  await expect(page.locator('#nieuws')).toContainText('laadt niet');
  await page.unroute(SLOT);
  await expect(page.locator('#einde-titel')).toHaveText('De bel', { timeout: 15_000 });
});
