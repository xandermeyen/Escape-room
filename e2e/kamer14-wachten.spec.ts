import { test, expect, type BrowserContext, type Page } from '@playwright/test';

/**
 * Het wachtscherm van Kamer 14: twee spelers die elk apart boekten, moeten in dezelfde
 * sessie raken voor de klok loopt. Zie experiences/kamer-14/js/wachten.ts.
 */
const K14 = '/experiences/kamer-14';
const EEN = 'AAAA1111';
const TWEE = 'BBBB2222';
const DUA = 'CCCC3333';

const sessie = (ervaringsId: string) => ({
  aangemaakt: Date.now(),
  actief: true,
  ervaringsId,
  puzzels: { p0: false },
  rapport: { ingediend: false },
});

async function zaai(context: BrowserContext): Promise<void> {
  await context.addInitScript(
    data => {
      if (!localStorage.getItem('e2e-firebase-db')) {
        localStorage.setItem('e2e-firebase-db', JSON.stringify(data));
      }
    },
    {
      sessions: {
        [EEN]: sessie('kamer-14'),
        [TWEE]: sessie('kamer-14'),
        [DUA]: { ...sessie('dua'), spelers: { loper: 'bezet' } },
      },
    },
  );
}

async function kies(page: Page, code: string, rol: 'a' | 'b'): Promise<void> {
  await page.goto(`${K14}/?sessie=${code}`);
  await page.click('#btn-naar-briefing');
  await page.click('#btn-begin');
  await page.click(`#rol-kaart-${rol}`);
  await expect(page.locator('#wacht-alleen')).toBeVisible();
}

const stapOver = async (page: Page, invoer: string): Promise<void> => {
  await page.getByLabel('Code van je medespeler').fill(invoer);
  await page.getByRole('button', { name: 'Stap over' }).click();
};

const db = (page: Page, code: string): Promise<Record<string, unknown>> =>
  page.evaluate(c => JSON.parse(localStorage.getItem('e2e-firebase-db')!).sessions[c], code);

test.beforeEach(async ({ context }) => zaai(context));

test('apart geboekt: één speler stapt over met de link, daarna start het spel', async ({
  context,
}) => {
  const a = await context.newPage();
  const b = await context.newPage();
  await kies(a, EEN, 'a');
  await kies(b, TWEE, 'b');

  await stapOver(b, `https://bureau-x.be/experiences/kamer-14/?sessie=${EEN.toLowerCase()}`);
  await expect(a.locator('#btn-start')).toBeVisible();
  await expect(b.locator('#btn-start')).toBeVisible();
  expect(b.url()).toContain(EEN);
  expect((await db(a, TWEE))['spelers']).toBeUndefined();
  expect((await db(a, EEN))['timerGestart']).toBeUndefined();

  await a.click('#btn-start');
  await a.waitForURL(new RegExp(`speler-a\\.html\\?sessie=${EEN}`));
  await b.waitForURL(new RegExp(`speler-b\\.html\\?sessie=${EEN}`));
});

test('apart geboekt en allebei dezelfde rol: de overstapper kiest opnieuw', async ({ context }) => {
  const a = await context.newPage();
  const b = await context.newPage();
  await kies(a, EEN, 'a');
  await kies(b, TWEE, 'a');
  await stapOver(b, EEN);
  await expect(b.locator('#rol-kaart-a')).toHaveClass(/rol-bezet/);
  await b.click('#rol-kaart-b');
  await expect(a.locator('#btn-start')).toBeVisible();
});

test('verkeerde codes: uitleg, en de speler blijft in zijn eigen sessie', async ({ context }) => {
  const a = await context.newPage();
  await kies(a, EEN, 'a');
  for (const [invoer, melding] of [
    ['', 'werkt niet'],
    ['ONZIN999', 'werkt niet'],
    [EEN, 'je eigen code'],
    [DUA, 'ander spel'],
    [TWEE, 'zit niemand'], // zo wisselen ze niet van plaats als ze allebei overstappen
  ] as const) {
    await stapOver(a, invoer);
    await expect(a.getByRole('alert')).toContainText(melding);
  }
  expect((await db(a, EEN))['spelers']).toEqual({ a: 'bezet' });

  // Komt de ander binnen, dan is de oude melding weg.
  const b = await context.newPage();
  await b.goto(`${K14}/?sessie=${EEN}`);
  await b.click('#btn-naar-briefing');
  await b.click('#btn-begin');
  await b.click('#rol-kaart-b');
  await expect(a.locator('#btn-start')).toBeVisible();
  await expect(a.locator('#wacht-fout')).toBeHidden();
});

test('andere rol kiezen, en herladen tijdens het wachten', async ({ context }) => {
  const a = await context.newPage();
  await kies(a, EEN, 'a');
  await a.reload();
  await expect(a.getByRole('heading', { name: 'Wachten op Speler B' })).toBeVisible();

  await a.click('#wacht-los');
  await expect(a.locator('#scherm-rol')).toBeVisible();
  await expect(a.locator('#rol-kaart-a')).not.toHaveClass(/rol-bezet/);
  await a.click('#rol-kaart-b');
  await expect(a.getByRole('heading', { name: 'Wachten op Speler A' })).toBeVisible();
  expect((await db(a, EEN))['spelers']).toEqual({ b: 'bezet' });
});

test('loopt de klok al, dan ga je meteen door', async ({ context }) => {
  const a = await context.newPage();
  const b = await context.newPage();
  await kies(a, EEN, 'a');
  await a.evaluate(code => {
    const boom = JSON.parse(localStorage.getItem('e2e-firebase-db')!);
    boom.sessions[code].timerGestart = Date.now();
    localStorage.setItem('e2e-firebase-db', JSON.stringify(boom));
  }, EEN);
  await b.goto(`${K14}/?sessie=${EEN}`);
  await b.click('#btn-naar-briefing');
  await b.click('#btn-begin');
  await b.click('#rol-kaart-b');
  await b.waitForURL(/speler-b\.html/);
});
