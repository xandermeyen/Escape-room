import { test, expect } from '@playwright/test';

/**
 * De intro begint zodra de pagina opent. De ondertitel mag de knop van de handdruk
 * dan niet bedekken: dat is het eerste wat een groep moet doen.
 */
const CODE = 'DUA-STEM-01';

for (const [naam, viewport] of [
  ['laptop', { width: 1280, height: 720 }],
  ['gsm', { width: 390, height: 740 }],
] as const) {
  test(`de handdruk is te bedienen terwijl de stem loopt (${naam})`, async ({ context }) => {
    await context.addInitScript(code => {
      if (localStorage.getItem('e2e-firebase-db')) return;
      const puzzels = { p0: false, p1: false, p2: false, p3: false, p4: false, p5: false };
      const sessie = {
        aangemaakt: Date.now(),
        actief: true,
        ervaringsId: 'dua',
        aantalSpelers: 2,
        puzzels,
        rapport: { ingediend: false, inhoud: {} },
        dua: { p0zegel: false, meta: { verdenking: 0, strafMs: 0, hints: 0 } },
      };
      localStorage.setItem('e2e-firebase-db', JSON.stringify({ sessions: { [code]: sessie } }));
    }, CODE);
    const p1934 = await context.newPage();
    const p2034 = await context.newPage();
    for (const [p, era] of [
      [p1934, '1934'],
      [p2034, '2034'],
    ] as const) {
      await p.setViewportSize(viewport);
      await p.goto(`/experiences/dua/speler-${era}.html?sessie=${CODE}`);
      await expect(p.locator('#stem-ondertitel')).toBeVisible();
    }
    await p1934.click('#zegelknop', { timeout: 3000 });
    await p2034.click('#btn-zegel-bevestig', { timeout: 3000 });
    await expect(p1934.locator('#s-hamers')).toBeVisible();
    await expect(p1934.locator('#stem-ondertitel')).toBeVisible(); // de stem loopt nog
  });
}
