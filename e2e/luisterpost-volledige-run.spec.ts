import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { DEUREN, vrijeDeur } from '../experiences/luisterpost/js/luisterpost-regels.ts';

/**
 * De Luisterpost van begin tot einde met 3, 4 en 5 spelers, elk in een eigen
 * tabblad. De nep-Firebase deelt de stand via localStorage.
 */
const DB = 'e2e-firebase-db';
const SPEL = '/experiences/luisterpost/';
const KETENS: Record<number, string[]> = {
  3: ['zolder', 'wolwinkel', 'pastorie'],
  4: ['zolder', 'wolwinkel', 'seinhuis', 'pastorie'],
  5: ['molen', 'zolder', 'wolwinkel', 'seinhuis', 'pastorie'],
};

async function zaai(context: BrowserContext, code: string, aantal: number): Promise<void> {
  await context.addInitScript(
    ([sleutel, c, n]) => {
      if (!location.protocol.startsWith('http') || localStorage.getItem(sleutel as string)) return;
      const puzzels = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`p${i}`, false]));
      const sessie = {
        aangemaakt: Date.now(),
        actief: true,
        ervaringsId: 'luisterpost',
        aantalSpelers: n,
        puzzels,
        rapport: { ingediend: false },
      };
      localStorage.setItem(
        sleutel as string,
        JSON.stringify({ sessions: { [c as string]: sessie } }),
      );
    },
    [DB, code, aantal] as const,
  );
}

/** Zet de klok van de huidige scène vooruit, zodat de test niet hoeft te wachten. */
async function spoel(page: Page, code: string, ms: number): Promise<void> {
  await page.evaluate(
    ([sleutel, c, dt]) => {
      const db = JSON.parse(localStorage.getItem(sleutel as string) ?? '{}');
      const spel = db.sessions[c as string].luisterpost;
      spel.fase.start -= dt as number;
      for (const naam of Object.keys(spel.tijd ?? {})) spel.tijd[naam] -= dt as number;
      localStorage.setItem(sleutel as string, JSON.stringify(db));
      // Een storage-event komt enkel in de andere tabbladen aan, dus hier zelf melden.
      window.dispatchEvent(new StorageEvent('storage', { key: sleutel as string }));
    },
    [DB, code, ms] as const,
  );
}

const lees = (page: Page, code: string, pad: string): Promise<unknown> =>
  page.evaluate(
    ([sleutel, c, p]) =>
      p
        .split('/')
        .reduce((o, k) => o?.[k], JSON.parse(localStorage.getItem(sleutel) ?? '{}').sessions[c]),
    [DB, code, pad] as const,
  );

async function zend(page: Page, reeks: string): Promise<void> {
  const lamp = page.locator('#lamp');
  for (const c of reeks) {
    await lamp.dispatchEvent('pointerdown', { button: 0, pointerId: 1 });
    await page.waitForTimeout(c === 'L' ? 450 : 80);
    await lamp.dispatchEvent('pointerup', { button: 0, pointerId: 1 });
    await page.waitForTimeout(100);
  }
}

const titel = (page: Page, tekst: string) =>
  expect(page.locator('#scherm h1').first()).toHaveText(tekst);

for (const aantal of [3, 4, 5]) {
  test(`volledige run met ${aantal} spelers`, async ({ context }) => {
    test.setTimeout(300_000);
    const code = `LUI-${aantal}`;
    const keten = KETENS[aantal]!;
    const vijf = aantal === 5;
    const vrij = vrijeDeur(code);
    await zaai(context, code, aantal);

    const fouten: string[] = [];
    const paginas = new Map<string, Page>();
    for (const post of keten) {
      const page = await context.newPage();
      page.setDefaultTimeout(15_000);
      page.on('pageerror', e => fouten.push(`${post}: ${e.message}`));
      await page.goto(`${SPEL}?sessie=${code}`);
      await page.click(`[data-post="${post}"]`);
      await expect(page).toHaveURL(new RegExp(`post=.*${post}`));
      paginas.set(post, page);
    }
    const spelers = [...paginas.values()];
    const eerste = spelers[0]!;
    const laatste = spelers.at(-1)!;
    const bij = (post: string): Page => paginas.get(post)!;
    // Zonder seinhuis zijn de soldaten en Juul bij de zolder, en de kaart in de pastorie.
    const drie = aantal === 3;
    const soldatenpost = drie ? 'zolder' : 'seinhuis';
    const verzamelpost = drie ? 'pastorie' : 'seinhuis';
    await eerste.click('#btn-start');
    // Iedereen heeft één huis, dus nergens tabbladen.
    for (const page of spelers) await expect(page.locator('[data-tab]')).toHaveCount(0);

    // P0: de lamp, heen en terug.
    for (const page of spelers) await titel(page, 'De lamp');
    for (const page of [...spelers, ...spelers.slice(1, -1).reverse()]) {
      await expect(page.locator('#melding')).toContainText('Jij bent aan zet');
      await zend(page, 'LKL');
    }

    // P1: eerst een foute deur, dan juist.
    for (const page of spelers) await titel(page, 'Wie klopt daar?');
    for (const [post, keuze] of [
      ['wolwinkel', 'open'],
      [soldatenpost, 'open'],
      ['pastorie', 'open'],
    ] as const)
      await bij(post).click(`[data-kies="p1-${post}:${keuze}"]`);
    await eerste.click('#controle-p1');
    await expect(laatste.locator('.uitslag').first()).toContainText('Eén deur is verkeerd');
    await spoel(eerste, code, 16_000);
    await bij(soldatenpost).click(`[data-kies="p1-${soldatenpost}:dicht"]`);
    await eerste.click('#controle-p1');

    // Bezoek, en dan de eerste klik.
    for (const page of spelers) await titel(page, 'Bezoek');
    await spoel(eerste, code, 41_000);
    for (const page of spelers) {
      await titel(page, 'Klik.');
      await zend(page, 'LKL');
    }
    await expect(laatste.locator('#melding')).toHaveText('Iedereen is er nog.');
    await spoel(eerste, code, 30_000);

    // P2: vier treinen.
    for (const page of spelers) {
      await titel(page, 'Wat rijdt daar voorbij?');
      // Het uur is hier het antwoord, dus dat staat niet bovenaan.
      await expect(page.locator('#kop-uur')).toHaveText('Vrijdag');
    }
    const treinen = [
      ['19u05', 'west', 'gesloten', '30'],
      ['19u50', 'west', 'kanonnen', '12'],
      ['20u40', 'oost', 'gewonden', '10'],
      ['21u25', 'west', 'gesloten', '28'],
    ] as const;
    for (const [i, [uur, richting, soort, wagons]] of treinen.entries()) {
      const n = i + 1;
      const page = spelers[i % spelers.length]!;
      await page.selectOption(`[data-veld="p2-${n}-uur"]`, uur);
      await page.selectOption(`[data-veld="p2-${n}-richting"]`, richting);
      await eerste.selectOption(`[data-veld="p2-${n}-soort"]`, soort);
      if (n === 2) {
        await page.fill(`[data-veld="p2-2-aantal"]`, '13');
        await page.click('#controle-p2-2');
        await expect(laatste.locator('.uitslag').first()).toContainText('het aantal wagons');
        await spoel(eerste, code, 16_000);
      }
      await page.fill(`[data-veld="p2-${n}-aantal"]`, wagons);
      await page.click(`#controle-p2-${n}`);
    }

    // Afspreken, en dan de vrije deur. Eerst mis, dan herladen, dan juist.
    for (const page of spelers) await titel(page, 'Fons moet weg');
    for (const page of spelers) await page.click('#btn-klaar');
    await expect(eerste.locator('.uitgangen .soldaten')).toHaveCount(3);
    await expect(laatste.locator('.uitgangen .soldaten')).toHaveCount(0);
    for (const [i, page] of spelers.slice(0, -1).entries()) {
      await zend(page, 'K'.repeat(vrij));
      await expect(spelers[i + 1]!.locator('#buur-links .reeks')).toHaveAttribute(
        'data-reeks',
        'K'.repeat(vrij),
      );
    }
    const mis = vrij === 1 ? 2 : 1;
    await laatste.click(`[data-deur="${mis}"]`);
    await expect(eerste.locator('#melding')).toContainText(`Soldaten bij uitgang ${mis}`);
    await expect(laatste.locator(`[data-deur="${vrij}"]`)).toBeDisabled();
    await laatste.reload();
    await expect(laatste.locator('#buur-links .reeks')).toHaveAttribute(
      'data-reeks',
      'K'.repeat(vrij),
    );
    await spoel(eerste, code, 11_000);
    await laatste.click(`[data-deur="${vrij}"]`);

    // P4: de controle.
    for (const page of spelers) {
      await titel(page, 'Ze zijn in de straat');
      await expect(page.locator('#kop-uur')).toHaveText('Vrijdag');
    }
    await expect(eerste.locator('#nieuws')).toContainText(DEUREN[vrij - 1]!);
    const weg: Record<string, string> = {
      molen: 'verrekijker',
      zolder: 'duivenkorf',
      wolwinkel: 'klok-22u10',
      seinhuis: 'landkaart',
      pastorie: 'krant-links',
    };
    for (const post of keten) await bij(post).click(`[data-kies="p4-${post}:${weg[post]}"]`);
    await eerste.click('#controle-p4');

    // P5: het bord. Elke post hangt zijn eigen regels op.
    for (const page of spelers) await titel(page, 'Vier treinen, vier verhalen');
    const bord: Record<string, string[]> = {
      hombeek: ['h1', 'h2', 'h3', 'h4'],
      haacht: ['j1', 'j2', 'j4', 'j3'],
      muizen: ['niets', 'g1', 'g2', 'g3'],
      londerzeel: ['i1', 'i2', 'i3', 'i4'],
    };
    for (const page of spelers) await page.click('text="Bord"');
    for (const [rij, ids] of Object.entries(bord)) {
      for (const [i, id] of ids.entries()) {
        for (const page of spelers) {
          const regel = page.locator(`[data-regel="${id}"]`);
          if (!(await regel.count())) continue;
          await regel.click();
          await page.click(`[data-cel="${rij}-${i + 1}"]`);
          await expect(regel).toHaveCount(0);
          break;
        }
      }
    }
    await eerste.click('#controle-p5');

    // P6: de sjaal.
    await expect(laatste.locator('text=Het bord klopt.')).toBeVisible();
    for (const [i, n] of ['30', '12', '10', '28'].entries())
      await laatste.fill(`[data-veld="p6-${i + 1}"]`, n);
    await laatste.selectOption('[data-veld="p6-plaats"]', 'offerblok');
    await laatste.click('#controle-p6');

    // P7: de tekens. Eerst twee keer fout, dan valt de afluisteraar weg.
    for (const page of spelers) await titel(page, 'Een trein zonder uur');
    for (const page of spelers) await page.click('#btn-klaar');
    for (const page of spelers) await titel(page, 'Niet praten.');
    const stempelaar = bij(verzamelpost);
    const tekens: Record<string, string> = {
      molen: 'maan',
      zolder: 'toren',
      wolwinkel: 'gans',
      seinhuis: 'wiel',
      pastorie: 'ster',
    };
    for (const post of keten) await stempelaar.selectOption(`[data-stempel="${post}"]`, 'gans');
    await stempelaar.click('#btn-stempel');
    await expect(eerste.locator('#melding')).toContainText('1 van de');
    await stempelaar.click('#btn-stempel');
    await titel(eerste, 'Praten mag even.');
    for (const post of keten)
      await stempelaar.selectOption(`[data-stempel="${post}"]`, tekens[post]!);
    await stempelaar.click('#btn-stempel');

    // P8: het lokaas. Twee keer dezelfde plaats, dus de val bewijst niets.
    for (const page of spelers) await titel(page, 'Er is een lek');
    const vertel = async (post: string, plaats: string) => {
      const page = bij(post);
      await page.click(`[data-plaats="${plaats}"]`);
      await page.click('#zeg-lokaas');
    };
    await vertel('wolwinkel', 'brug');
    await vertel(soldatenpost, 'brug');
    await vertel('pastorie', 'hoeve');
    for (const page of spelers) await titel(page, 'Waar en wanneer?');
    await spoel(eerste, code, 46_000);
    await expect(eerste.locator('.val')).toContainText('Dit bewijst niets');
    await eerste.click('text="Nieuwe berichten"');
    await vertel('wolwinkel', 'hoeve');
    await vertel(soldatenpost, 'brug');
    await vertel('pastorie', 'watertoren');
    await spoel(eerste, code, 46_000);
    await expect(laatste.locator('.val')).toContainText('De val is dichtgeklapt');
    const zolder = bij('zolder');
    await zolder.click('[data-ding="raam"]');
    await expect(zolder.locator('.blad p')).toHaveText('Soldaten bij de hoeve. Ze zoeken iets.');
    if (vijf) {
      await eerste.click('[data-ding="raam"]');
      await expect(eerste.locator('.blad p')).not.toContainText('Soldaten');
    }

    // P9: de kaart in het seinhuis, of met drie in de pastorie.
    const kaart = bij(verzamelpost);
    await kaart.click('[data-stad="ravels"]');
    await kaart.selectOption('[data-veld="p9-uur"]', '2u00');
    await kaart.click('#controle-p9');

    // Het vertrek: wie is het lek, en wie kruipt?
    // Het bewijs van de val blijft staan tot ze gekozen hebben.
    for (const page of spelers) {
      await titel(page, 'Voor jullie vertrekken');
      await expect(page.locator('.val')).toContainText('De val is dichtgeklapt');
    }
    await expect(bij('zolder').locator('.blad p')).toHaveText(
      'Soldaten bij de hoeve. Ze zoeken iets.',
    );
    await eerste.click('[data-kies="lek:godelieve"]');
    await eerste.click('[data-kies="kruiper:wolwinkel"]');
    await eerste.click('#btn-vertrek');

    // P10: de draad. De wachters doen hun lamp aan, en de kruiper gaat als het kan.
    const wol = paginas.get('wolwinkel')!;
    await titel(wol, 'Onder de draad door');
    const wachters = keten.filter(p => p !== 'wolwinkel').map(p => paginas.get(p)!);
    for (const page of wachters) {
      await page.click('#waaklamp');
      await expect(page.locator('#lampstand')).toHaveText('Je lamp brandt: veilig.');
    }
    await expect(wol.locator('.buur .raam.aan')).toHaveCount(wachters.length);
    for (let stap = 1; stap <= 6; stap++) {
      // Zet de ronde telkens terug op het veilige begin.
      const start = (await lees(wol, code, 'luisterpost/fase/start')) as number;
      const nu = await wol.evaluate(() => Date.now());
      await spoel(wol, code, 12_000 - ((nu - start) % 12_000) + 200);
      await wol.click('#btn-kruip');
      await expect(wol.locator('.stapteller')).toHaveText(`Stap ${stap} van 6`);
    }

    // De uitleg, de stemming en het einde.
    for (const page of spelers) await titel(page, 'Het bericht is over de grens');
    await eerste.click('#btn-waarom');
    for (const page of spelers) await titel(page, 'Wat doen jullie met haar?');
    for (const [i, page] of spelers.entries())
      await page.click(`[data-stem="${i === 0 ? 'aangeven' : 'zwijgen'}"]`);
    await expect(eerste.locator('#stem-lijst li')).toHaveCount(aantal);
    await eerste.click('#btn-stem');
    for (const page of spelers) {
      await expect(page.locator('#einde-titel')).toHaveText('De omweg');
      await expect(page.locator('#einde-stemmen li')).toHaveCount(aantal);
    }
    expect(await lees(eerste, code, 'rapport/inhoud/conclusie')).toBe('zwijgen');
    expect(await lees(eerste, code, 'rapport/ingediend')).toBe(true);
    await expect
      .poll(async () => Object.values((await lees(eerste, code, 'puzzels')) as object))
      .toEqual(Array(11).fill(true));

    // Een review achterlaten.
    await eerste.click('.ster[data-waarde="5"]');
    await eerste.click('#btn-review-verstuur');
    await expect(eerste.locator('#review-dank')).toBeVisible();
    expect(fouten).toEqual([]);
  });
}

test('is de klok om, dan zie je de bel en het hele verhaal', async ({ context }) => {
  await zaai(context, 'LUI-BEL', 3);
  const page = await context.newPage();
  await page.goto(`${SPEL}?sessie=LUI-BEL&post=zolder`);
  await expect(page.locator('#scherm-lobby')).toBeVisible();
  await page.evaluate(sleutel => {
    const db = JSON.parse(localStorage.getItem(sleutel) ?? '{}');
    const sessie = db.sessions['LUI-BEL'];
    sessie.timerGestart = Date.now() - 76 * 60_000;
    sessie.luisterpost.fase = { nr: 5, start: Date.now(), keten: 0 };
    localStorage.setItem(sleutel, JSON.stringify(db));
  }, DB);
  await page.reload();
  await expect(page.locator('#einde-titel')).toHaveText('De bel');
  await expect(page.locator('#oplossing-lijst li')).toHaveCount(3);
});

test('valt er iemand weg, dan neem je zijn post over', async ({ context }) => {
  await zaai(context, 'LUI-WEG', 4);
  const page = await context.newPage();
  await page.goto(`${SPEL}?sessie=LUI-WEG&post=zolder`);
  await expect(page.locator('#scherm-lobby')).toBeVisible();
  await page.evaluate(sleutel => {
    const db = JSON.parse(localStorage.getItem(sleutel) ?? '{}');
    db.sessions['LUI-WEG'].luisterpost.fase = { nr: 5, start: Date.now(), keten: 0 };
    localStorage.setItem(sleutel, JSON.stringify(db));
  }, DB);
  await page.reload();
  await page.click('#btn-hulp');
  await page.click('[data-overnemen="seinhuis"]');
  await page.click('[data-tab="seinhuis"]');
  await expect(page.locator('.blad p')).toHaveText('Het is 19u05 op de stationsklok, Duitse tijd.');
  await expect(page).toHaveURL(/post=zolder(%2C|,)seinhuis/);
});

test('wissel je van post in de lobby, dan komt de vorige vrij', async ({ context }) => {
  await zaai(context, 'LUI-WIS', 4);
  const spelers = (page: Page) => lees(page, 'LUI-WIS', 'spelers');
  const a = await context.newPage();
  await a.goto(`${SPEL}?sessie=LUI-WIS`);
  for (const post of ['zolder', 'wolwinkel', 'seinhuis', 'pastorie', 'zolder']) {
    await a.click(`[data-post="${post}"]`);
    await expect(a.locator(`[data-post="${post}"]`)).toHaveText('Jouw post');
    await expect(a.locator('#lobby-stand')).toContainText('1 van de 4 posten is bezet.');
    await expect(a.locator('#btn-start')).toBeDisabled();
  }
  expect(await spelers(a)).toEqual({ zolder: 'bezet' });

  // B neemt de zolder over. Wisselt A daarna, dan blijft de zolder van B.
  const b = await context.newPage();
  await b.goto(`${SPEL}?sessie=LUI-WIS`);
  await expect(b.locator('[data-post="zolder"]')).toHaveText('Bezet, overnemen');
  await b.click('[data-post="zolder"]');
  await a.click('[data-post="wolwinkel"]');
  await expect(a.locator('#lobby-stand')).toContainText('2 van de 4 posten zijn bezet.');
  await expect(b.locator('[data-post="zolder"]')).toHaveText('Jouw post');
  await expect.poll(() => spelers(b)).toEqual({ zolder: 'bezet', wolwinkel: 'bezet' });

  // Met vijf komt de molen erbij. Terug naar vier: de molen blijft niet bezet achter.
  await a.click('[data-aantal="5"]');
  await a.click('[data-post="molen"]');
  await a.click('[data-aantal="4"]');
  await expect.poll(() => spelers(a)).toEqual({ zolder: 'bezet' });
});

test('zonder geldige code krijg je uitleg', async ({ page }) => {
  await page.goto(`${SPEL}?sessie=BESTAAT-NIET`);
  await expect(page.locator('#scherm-fout')).toBeVisible();
});
