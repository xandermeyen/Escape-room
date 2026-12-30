import { test, expect, type Page, type Request } from '@playwright/test';

/**
 * Het boekingsformulier op /kamer-14/ en /dua/, met een nagebootste
 * Make-webhook (page.route). Er gaat dus niets naar Make en er komt geen echte
 * sessie of mail. Wat Make zelf doet, staat in docs/make-scenario.md en wordt
 * tegen de blueprint gecontroleerd in tests/make-contract.test.ts.
 */
const HOOK = 'https://hook.eu1.make.com/**';

async function zonderCookiebanner(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem(
      'bureaux-cookiekeuze',
      JSON.stringify({ analytics: false, tijdstip: Date.now(), versie: 1 }),
    );
  });
}

/** Laat de webhook antwoorden en onthoudt het request. */
async function mockWebhook(
  page: Page,
  antwoord: { status?: number; body: string; contentType?: string },
): Promise<Request[]> {
  const requests: Request[] = [];
  await page.route(HOOK, route => {
    requests.push(route.request());
    return route.fulfill({
      status: antwoord.status ?? 200,
      contentType: antwoord.contentType ?? 'application/json',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: antwoord.body,
    });
  });
  return requests;
}

/** Het enige request naar de webhook (faalt als er geen of meerdere waren). */
function enig(requests: Request[]): Request {
  expect(requests).toHaveLength(1);
  return requests[0] as Request;
}

function velden(req: Request): URLSearchParams {
  return new URLSearchParams(req.postData() ?? '');
}

test.beforeEach(async ({ page }) => {
  await zonderCookiebanner(page);
});

test('Kamer 14: boeken toont meteen de link om door te sturen', async ({ page }) => {
  const fouten: string[] = [];
  page.on('pageerror', e => fouten.push(e.message));
  const link = 'https://bureau-x.be/experiences/kamer-14/?sessie=K14TEST1';
  const requests = await mockWebhook(page, {
    body: JSON.stringify({ sessieCode: 'K14TEST1', link }),
  });

  await page.goto('/kamer-14/');
  await page.fill('#boek-email_speler_1', 'jan@voorbeeld.be');
  await page.getByRole('button', { name: 'Start de sessie' }).click();

  const ok = page.locator('#boek-ok');
  await expect(ok).toBeVisible();
  await expect(ok.locator('[data-boek="linktekst"]')).toHaveText(link);
  await expect(ok).toContainText('jan@voorbeeld.be');
  await expect(ok.getByRole('link', { name: 'Stuur via WhatsApp' })).toHaveAttribute(
    'href',
    new RegExp(encodeURIComponent(link).replace(/[.?]/g, '\\$&')),
  );
  await expect(ok.getByRole('link', { name: 'Open Kamer 14' })).toHaveAttribute('href', link);
  await expect(page.locator('#boekForm')).toBeHidden();
  await expect(ok.getByRole('heading', { name: 'Jullie sessie staat klaar' })).toBeInViewport();

  const req = enig(requests);
  // Simple request: geen preflight richting Make.
  expect(req.method()).toBe('POST');
  expect(req.headers()['content-type']).toContain('application/x-www-form-urlencoded');
  const v = velden(req);
  expect(v.get('experience')).toBe('kamer-14');
  expect(v.get('email_speler_1')).toBe('jan@voorbeeld.be');
  expect(v.get('email_speler_2')).toBe('jan@voorbeeld.be'); // één adres, per speler herhaald
  expect(v.get('_gotcha')).toBe('');
  expect(v.get('datumTekst')).toBe('');
  expect(fouten).toEqual([]);
});

test('D.U.A. met 3 spelers: één adres, en Make telt er drie', async ({ page }) => {
  const requests = await mockWebhook(page, {
    body: JSON.stringify({
      sessieCode: 'DUATEST3',
      link: 'https://bureau-x.be/experiences/dua/?sessie=DUATEST3',
    }),
  });
  await page.goto('/dua/');
  await expect(page.locator('#boekForm input[type="email"]')).toHaveCount(1);
  await page.locator('.speler-btn[data-n="4"]').click();
  await page.locator('.speler-btn[data-n="3"]').click();

  // Zonder adres houdt de browser het formulier tegen: er gaat niets naar Make.
  await page.getByRole('button', { name: 'Start de sessie' }).click();
  expect(requests).toHaveLength(0);

  await page.fill('#boek-email_speler_1', 'een@voorbeeld.be');
  await page.getByRole('button', { name: 'Start de sessie' }).click();
  await expect(page.locator('#boek-ok [data-boek="linktekst"]')).toContainText('DUATEST3');

  const v = velden(enig(requests));
  expect(v.get('experience')).toBe('dua');
  expect(v.get('email_speler_3')).toBe('een@voorbeeld.be');
  expect(v.get('email_speler_4')).toBe('');
  expect(v.get('aantal_spelers')).toBe('3');
});

for (const geval of [
  { naam: 'serverfout', status: 500, body: '{}' },
  { naam: 'Make weigert (filter of scenario uit)', body: 'Accepted', contentType: 'text/plain' },
  {
    naam: 'link naar een andere site',
    body: JSON.stringify({ sessieCode: 'K14TEST9', link: 'https://elders.be/' }),
  },
]) {
  test(`mislukt (${geval.naam}): foutmelding, formulier blijft bruikbaar`, async ({ page }) => {
    await mockWebhook(page, geval);
    await page.goto('/kamer-14/');
    await page.fill('#boek-email_speler_1', 'jan@voorbeeld.be');
    const knop = page.getByRole('button', { name: 'Start de sessie' });
    await knop.click();

    await expect(page.locator('#boek-fout')).toBeVisible();
    await expect(page.locator('#boek-fout')).toContainText('info@bureau-x.be');
    await expect(page.locator('#boek-ok')).toBeHidden();
    await expect(knop).toBeEnabled();
  });
}

test('De Luisterpost: het gekozen aantal gaat mee, ook met 5', async ({ page }) => {
  const link = 'https://bureau-x.be/experiences/luisterpost/?sessie=LUITEST1';
  const requests = await mockWebhook(page, {
    body: JSON.stringify({ sessieCode: 'LUITEST1', link }),
  });
  await page.goto('/luisterpost/');
  await page.click('.speler-btn[data-n="5"]');
  await page.fill('#boek-email_speler_1', 'a@voorbeeld.be');
  await page.click('#boekForm button[type="submit"]');
  await expect(page.locator('[data-boek="link"]')).toHaveAttribute('href', link);
  const v = velden(enig(requests));
  expect(v.get('experience')).toBe('luisterpost');
  expect(v.get('aantal_spelers')).toBe('5');
  expect(v.get('email_speler_1')).toBe('a@voorbeeld.be');
});
