import { test, expect, type BrowserContext } from '@playwright/test';

/**
 * Knoppen die vroeger via onclick="..." en window-functies liepen en nu via
 * data-actie (shared/js/acties.ts): hints in D.U.A. Het host-paneel staat in
 * host.spec.ts.
 */
async function zaai(context: BrowserContext, data: Record<string, unknown>): Promise<void> {
  await context.addInitScript(d => {
    if (!localStorage.getItem('e2e-firebase-db')) {
      localStorage.setItem('e2e-firebase-db', JSON.stringify(d));
    }
  }, data);
}

test('D.U.A.: een hint opvragen werkt', async ({ context }) => {
  await zaai(context, {
    sessions: {
      'DUA-001': {
        aangemaakt: Date.now(),
        actief: true,
        ervaringsId: 'dua',
        aantalSpelers: 2,
        puzzels: { p0: true, p1: false, p2: false, p3: false, p4: false, p5: false },
        rapport: { ingediend: false, inhoud: {} },
      },
    },
  });
  const page = await context.newPage();
  const fouten: string[] = [];
  page.on('pageerror', e => fouten.push(e.message));
  await page.goto('/experiences/dua/speler-1934.html?sessie=DUA-001');

  const blok = page.locator('#hint-p1a');
  await blok.scrollIntoViewIfNeeded();
  await blok.getByRole('button', { name: 'Hint vragen' }).click();
  await expect(blok.locator('.hint-stap').first()).toBeVisible();
  expect(fouten).toEqual([]);
});
