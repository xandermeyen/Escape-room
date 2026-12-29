import { test, expect } from '@playwright/test';

/** Het host-paneel van De Luisterpost: inloggen, een sessie maken en de demo openen. */
test('host-paneel: sessie met 5 spelers aanmaken en de demo starten', async ({ context }) => {
  await context.addInitScript(() => {
    if (localStorage.getItem('e2e-firebase-db')) return;
    localStorage.setItem(
      'e2e-firebase-db',
      JSON.stringify({ beheerders: { 'host-host@voorbeeld.be': true } }),
    );
  });
  const page = await context.newPage();
  const fouten: string[] = [];
  page.on('pageerror', e => fouten.push(e.message));
  await page.goto('/host/?spel=luisterpost');
  await page.fill('#email-invoer', 'host@voorbeeld.be');
  await page.fill('#ww-invoer', 'geheim');
  await page.click('#login-knop');
  await expect(page.locator('#admin-inhoud')).toBeVisible();
  await page.click('#btn-nieuw');
  await expect(page.locator('#select-spel')).toHaveValue('luisterpost');
  await page.selectOption('#select-spelers', '5');
  await page.click('#btn-aanmaken');
  await expect(page.locator('#nieuw-klaar')).toContainText('De Luisterpost staat klaar');
  await expect(page.locator('#sessie-tabel .code-tekst').first()).toContainText('LUI-');
  await expect(page.locator('#sessie-tabel')).toContainText('0 / 5');
  await expect(page.locator('#extra-inhoud')).toContainText('Lobby geopend, nooit gestart');

  page.on('dialog', d => void d.accept());
  await page.click('#btn-demo-reset');
  await expect(page.locator('#status-demo')).toContainText('DEMO-LUI');
  const open = async (post: string) => {
    const tab = await context.newPage();
    await tab.goto(`/experiences/luisterpost/?sessie=DEMO-LUI&post=${post}`);
    await expect(tab.locator('#scherm-lobby')).toBeVisible();
    return tab;
  };
  const zolder = await open('zolder');
  await open('wolwinkel');
  const pastorie = await open('pastorie');
  await expect(zolder.locator('#btn-start')).toBeEnabled();
  await zolder.click('#btn-start');
  await expect(pastorie.locator('#lamp-titel')).toHaveText('De lamp');
  expect(fouten).toEqual([]);
});
