import { test, expect, type BrowserContext, type Page } from '@playwright/test';

/** Eén host-paneel voor alle spellen: overzicht, wisselen, sessies en reviews. */
const HOST_EMAIL = 'host@bureau-x.be';
const MIN = 60_000;

async function zaai(context: BrowserContext, extra: Record<string, unknown> = {}): Promise<void> {
  const nu = Date.now();
  const sessie = (ervaringsId: string | undefined, meer: object) => ({
    aangemaakt: nu - 30 * MIN,
    actief: true,
    ...(ervaringsId ? { ervaringsId } : {}),
    rapport: { ingediend: false },
    ...meer,
  });
  await context.addInitScript(
    d => {
      if (!localStorage.getItem('e2e-firebase-db')) {
        localStorage.setItem('e2e-firebase-db', JSON.stringify(d));
      }
    },
    {
      beheerders: { [`host-${HOST_EMAIL}`]: true },
      sessions: {
        // Van voor de tijd dat sessies een ervaringsId hadden
        'OUD-222': sessie(undefined, { puzzels: { p0: false } }),
        'DUA-AAA-222': sessie('dua', {
          aantalSpelers: 3,
          geopendOp: nu - 25 * MIN,
          timerGestart: nu - 20 * MIN,
          spelers: { schrijver: 'x', archivaris: 'y' },
          puzzels: { p0: true, p1: true, p2: true, p3: false, p4: false, p5: false },
        }),
        'LUI-AAA-222': sessie('luisterpost', { aantalSpelers: 5, puzzels: { p0: false } }),
        ...extra,
      },
      reviews: {
        r1: {
          ervaring: 'dua',
          rating: 5,
          tekst: '<b>Top</b>',
          goedgekeurd: false,
          tijdstip: nu,
        },
        r2: { ervaring: 'kamer-14', rating: 4, tekst: 'Fijn', goedgekeurd: true, tijdstip: nu },
      },
    },
  );
}

async function logIn(context: BrowserContext, pad: string): Promise<[Page, string[]]> {
  const page = await context.newPage();
  const fouten: string[] = [];
  page.on('pageerror', e => fouten.push(e.message));
  page.on('dialog', d => void d.accept());
  await page.goto(pad);
  await page.fill('#email-invoer', HOST_EMAIL);
  await page.fill('#ww-invoer', 'geheim');
  await page.click('#login-knop');
  await expect(page.locator('#lijst-vak')).toBeVisible();
  return [page, fouten];
}

const codes = (page: Page) => page.locator('#sessie-tabel .code-tekst');
const kies = (page: Page, naam: string) =>
  page.getByRole('navigation').getByRole('link', { name: naam, exact: true }).click();
const dbSessie = (page: Page, code: string) =>
  page.evaluate(c => JSON.parse(localStorage.getItem('e2e-firebase-db') ?? '{}').sessions[c], code);

test('host-paneel: alles samen, en per spel dezelfde lijst met enkel dat spel', async ({
  context,
}) => {
  await zaai(context);
  const [page, fouten] = await logIn(context, '/host/');
  await expect(codes(page)).toHaveCount(3);
  await expect(page.locator('#nu-bezig')).toHaveText('1 groep speelt nu');
  await expect(page.locator('#reviews-open')).toHaveText('1 review nog niet goedgekeurd');
  await expect(page.locator('#sessie-tabel thead')).toContainText('Spel');
  // Speldata over alle spellen samen zegt niets, dus die staat hier niet
  await expect(page.locator('#titel-speldata')).toBeHidden();
  await expect(page.locator('.review-kaart')).toHaveCount(1);
  await expect(page.locator('.review-kaart')).toContainText('De Meesterroof');
  await expect(page.locator('.review-kaart')).toContainText('<b>Top</b>');

  await kies(page, 'De Meesterroof');
  await expect(page).toHaveURL(/\/host\/\?spel=dua$/);
  await expect(codes(page)).toHaveText(['DUA-AAA-222']);
  await expect(page.locator('#titel-speldata')).toBeVisible();
  await expect(page.locator('#kaart-extra')).toBeHidden();
  await expect(page.locator('#demo-code')).toHaveText('DEMO-DUA');

  await kies(page, 'Kamer 14');
  await expect(codes(page)).toHaveText(['OUD-222']);
  await expect(page.locator('#sessie-tabel thead')).toContainText('Rapport');
  await expect(page.locator('#nu-bezig')).toHaveText('Niemand speelt nu');
  await expect(page.locator('.review-kaart')).toContainText('Fijn');

  await kies(page, 'De Luisterpost');
  await expect(codes(page)).toHaveText(['LUI-AAA-222']);
  await expect(page.locator('#kaart-extra')).toBeVisible();

  // De vorige-knop volgt de spelkeuze
  await page.goBack();
  await expect(codes(page)).toHaveText(['OUD-222']);
  await expect(page.locator('nav [aria-current="page"]')).toHaveText('Kamer 14');

  // Filteren werkt ook na het wisselen
  await kies(page, 'Alles');
  await page.getByRole('button', { name: 'Nu bezig' }).click();
  await expect(codes(page)).toHaveText(['DUA-AAA-222']);
  expect(fouten).toEqual([]);
});

test('host-paneel: nieuwe sessie vraagt eerst welk spel', async ({ context }) => {
  await zaai(context);
  const [page, fouten] = await logIn(context, '/host/');
  await page.click('#btn-nieuw');
  await page.click('#btn-aanmaken');
  await expect(page.locator('#status-aanmaken')).toContainText('Kies eerst een spel');
  await expect(codes(page)).toHaveCount(3);

  // Kamer 14 speel je altijd met twee: geen keuze
  await page.selectOption('#select-spel', 'kamer-14');
  await expect(page.locator('#veld-spelers')).toBeHidden();
  await page.fill('#eigen-code', 'demo-k14');
  await page.click('#btn-aanmaken');
  await expect(page.locator('#status-aanmaken')).toContainText('Ongeldige code');
  await page.fill('#eigen-code', 'test-14');
  await page.click('#btn-aanmaken');
  await expect(page.locator('#nieuw-klaar')).toContainText('Kamer 14 staat klaar met code TEST-14');
  await expect(codes(page)).toHaveCount(4);
  const k14 = await dbSessie(page, 'TEST-14');
  expect(k14.ervaringsId).toBe('kamer-14');
  expect(k14.aantalSpelers).toBeUndefined();
  expect(Object.keys(k14.puzzels)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6']);

  await page.selectOption('#select-spel', 'dua');
  await page.selectOption('#select-spelers', '2');
  await page.click('#btn-aanmaken');
  await expect(page.locator('#nieuw-code')).toHaveText(/^DUA-[A-Z]{3}-\d{3}$/);
  const code = (await page.locator('#nieuw-code').textContent()) ?? '';
  const dua = await dbSessie(page, code);
  expect(dua.ervaringsId).toBe('dua');
  expect(dua.aantalSpelers).toBe(2);
  await expect(page.locator('#nieuw-link a')).toHaveAttribute(
    'href',
    new RegExp(`/experiences/dua/\\?sessie=${code}$`),
  );
  expect(fouten).toEqual([]);
});

test('host-paneel: knoppen in de rij, review goedkeuren en uitloggen', async ({ context }) => {
  await zaai(context);
  const [page, fouten] = await logIn(context, '/host/');
  const detail = page.locator('[data-actie="toon-details"][data-code="DUA-AAA-222"]');
  await detail.click();
  await expect(detail).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#detail-DUA-AAA-222')).toBeVisible();

  await page.click('[data-actie="rollen-vrij"][data-code="DUA-AAA-222"]');
  await expect.poll(async () => (await dbSessie(page, 'DUA-AAA-222')).spelers ?? null).toBeNull();
  await page.click('[data-actie="deactiveer"][data-code="DUA-AAA-222"]');
  await expect.poll(async () => (await dbSessie(page, 'DUA-AAA-222')).actief).toBe(false);
  await expect(page.locator('#nu-bezig')).toHaveText('Niemand speelt nu');

  await page.getByRole('button', { name: 'Goedkeuren' }).click();
  await expect(page.locator('#geen-reviews')).toHaveText('Alle reviews zijn goedgekeurd.');
  await expect(page.locator('#reviews-open')).toHaveText('Geen open reviews');

  await page.click('[data-actie="uitloggen"]');
  await expect(page.locator('#admin-inhoud')).toBeHidden();
  expect(fouten).toEqual([]);
});

test('host-paneel: een kapotte sessie breekt de rest niet', async ({ context }) => {
  await zaai(context, {
    'LUI-STUK-1': {
      aangemaakt: Date.now(),
      actief: true,
      ervaringsId: 'luisterpost',
      stats: { p1: 'onzin', p2: { hints: 5, invoer: 'x' } },
      luisterpost: { fase: { nr: 4 }, lamp: { zolder: null }, velden: 'x' },
    },
    'VREEMD-1': { aangemaakt: Date.now(), actief: true, ervaringsId: 'bestaat-niet' },
  });
  const [page, fouten] = await logIn(context, '/host/');
  await expect(codes(page).filter({ hasText: 'DUA-AAA-222' })).toBeVisible();
  await expect(page.locator('.review-kaart')).toHaveCount(1);
  await kies(page, 'De Luisterpost');
  await expect(codes(page).filter({ hasText: 'LUI-AAA-222' })).toBeVisible();
  await expect(page.locator('#demo-code')).toHaveText('DEMO-LUI');
  await kies(page, 'De Meesterroof');
  await expect(codes(page)).toHaveText(['DUA-AAA-222']);
  await expect(page.locator('#stats-samenvatting')).not.toBeEmpty();
  expect(fouten).toEqual([]);
});

for (const spel of ['kamer-14', 'dua', 'luisterpost']) {
  test(`oud adres van het host-paneel (${spel}) stuurt door`, async ({ page }) => {
    await page.goto(`/experiences/${spel}/host-panel.html`);
    await expect(page).toHaveURL(new RegExp(`/host/\\?spel=${spel}$`));
    await expect(page.locator('#login-scherm')).toBeVisible();
  });
}

test('host-paneel: wie geen beheerder is, komt er niet in', async ({ page }) => {
  await page.goto('/host/');
  await page.fill('#email-invoer', 'iemand@voorbeeld.be');
  await page.fill('#ww-invoer', 'geheim');
  await page.press('#ww-invoer', 'Enter');
  await expect(page.locator('#login-fout')).toContainText('geen beheerdersrechten');
  await expect(page.locator('#admin-inhoud')).toBeHidden();
});
