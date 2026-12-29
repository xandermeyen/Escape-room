import { test, expect, type BrowserContext, type Page } from '@playwright/test';

/**
 * Prototype van De Luisterpost: een volledige run met 3, 4 en 5 spelers, elk in
 * een eigen tabblad. De nep-Firebase deelt de stand via localStorage.
 */
const DB = 'e2e-firebase-db';
const SPEL = '/experiences/luisterpost/';
const VRIJ = 3;
const KETENS: Record<number, string[]> = {
  3: ['zolder', 'wolwinkel', 'pastorie'],
  4: ['zolder', 'wolwinkel', 'seinhuis', 'pastorie'],
  5: ['molen', 'zolder', 'wolwinkel', 'seinhuis', 'pastorie'],
};

async function zaai(context: BrowserContext, code: string, aantal: number): Promise<void> {
  await context.addInitScript(
    ([sleutel, c, n, vrij]) => {
      if (!location.protocol.startsWith('http')) return;
      if (localStorage.getItem(sleutel as string)) return;
      const sessie = {
        aangemaakt: Date.now(),
        actief: true,
        ervaringsId: 'luisterpost',
        aantalSpelers: n,
        puzzels: { p0: false, p3: false },
        luisterpost: { vrij, fase: { nr: 0, start: Date.now(), keten: 0 } },
      };
      localStorage.setItem(
        sleutel as string,
        JSON.stringify({ sessions: { [c as string]: sessie } }),
      );
    },
    [DB, code, aantal, VRIJ] as const,
  );
}

async function zend(page: Page, reeks: string): Promise<void> {
  const lamp = page.locator('#lamp');
  for (const c of reeks) {
    await lamp.dispatchEvent('pointerdown', { button: 0, pointerId: 1 });
    await page.waitForTimeout(c === 'L' ? 450 : 80);
    await lamp.dispatchEvent('pointerup', { button: 0, pointerId: 1 });
    await page.waitForTimeout(100);
  }
}

/** Spoelt de huidige fase vooruit, zodat de test niet op de klok moet wachten. */
async function spoel(page: Page, code: string, ms: number): Promise<void> {
  await page.evaluate(
    ([sleutel, c, dt]) => {
      const db = JSON.parse(localStorage.getItem(sleutel as string) ?? '{}');
      db.sessions[c as string].luisterpost.fase.start -= dt as number;
      localStorage.setItem(sleutel as string, JSON.stringify(db));
    },
    [DB, code, ms] as const,
  );
}

const ziet = (page: Page, kant: 'links' | 'rechts', reeks: string) =>
  expect(page.locator(`#buur-${kant} .reeks`)).toHaveAttribute('data-reeks', reeks);

for (const aantal of [3, 4, 5]) {
  test(`volledige run met ${aantal} spelers`, async ({ context }) => {
    test.setTimeout(180_000);
    const code = `LUI-${aantal}`;
    const keten = KETENS[aantal]!;
    await zaai(context, code, aantal);

    const fouten: string[] = [];
    const spelers: Page[] = [];
    for (const post of keten) {
      const page = await context.newPage();
      page.on('pageerror', e => fouten.push(`${post}: ${e.message}`));
      await page.goto(`${SPEL}?sessie=${code}`);
      await page.click(`[data-post="${post}"]`);
      await expect(page).toHaveURL(new RegExp(`post=${post}`));
      spelers.push(page);
    }
    const eerste = spelers[0]!;
    const laatste = spelers.at(-1)!;
    await eerste.click('#btn-start');

    // P0: heen en terug.
    for (const page of spelers) await expect(page.locator('#lamp-titel')).toHaveText('De lamp');
    for (const page of [...spelers, ...spelers.slice(1, -1).reverse()]) {
      await expect(page.locator('#melding')).toContainText('Jij bent aan zet');
      await zend(page, 'LKL');
    }

    // Praten, en dan klikt de lijn vanzelf.
    for (const page of spelers) await expect(page.locator('#scherm-praten')).toBeVisible();
    await spoel(eerste, code, 41_000);
    await expect(eerste.locator('#lamp-titel')).toHaveText('Klik.');
    for (const [i, page] of spelers.entries()) {
      await expect(page.locator('#scherm-lamp')).toBeVisible();
      if (i > 0) await ziet(page, 'links', 'LKL');
      await zend(page, 'LKL');
    }
    await expect(laatste.locator('#melding')).toHaveText('Iedereen is er nog.');
    await spoel(eerste, code, 30_000);

    // Afspreken, en dan de vrije deur.
    await expect(eerste.locator('#praat-titel')).toHaveText('Fons moet weg');
    await eerste.click('#btn-klaar');
    await expect(eerste.locator('#uitgangen .soldaten')).toHaveCount(3);
    await expect(laatste.locator('#uitgangen .soldaten')).toHaveCount(0);
    for (const [i, page] of spelers.slice(0, -1).entries()) {
      await zend(page, 'K'.repeat(VRIJ));
      await ziet(spelers[i + 1]!, 'links', 'K'.repeat(VRIJ));
    }

    // Eerst mis, dan herladen, dan juist.
    await laatste.click('[data-deur="1"]');
    await expect(eerste.locator('#melding')).toContainText('Soldaten bij uitgang 1');
    await expect(laatste.locator('[data-deur="3"]')).toBeDisabled();
    await laatste.reload();
    await ziet(laatste, 'links', 'KKK');
    await expect(laatste.locator('[data-deur="3"]')).toBeEnabled({ timeout: 15_000 });
    await laatste.click('[data-deur="3"]');

    for (const page of spelers) await expect(page.locator('#scherm-klaar')).toBeVisible();
    await expect(eerste.locator('#klaar-tekst')).toContainText('tuinpoort, na 2 pogingen');
    await expect(eerste.locator('#terugblik li')).toHaveCount(aantal);
    await eerste.click('[data-mening="3"]');
    await expect(eerste.locator('#mening-dank')).toHaveText('Genoteerd, bedankt.');
    expect(fouten).toEqual([]);
  });
}

test('zonder geldige code krijg je uitleg', async ({ page }) => {
  await page.goto(`${SPEL}?sessie=BESTAAT-NIET`);
  await expect(page.locator('#scherm-fout')).toBeVisible();
});
