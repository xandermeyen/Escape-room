<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/img/bureau_x_logo_dark.svg" />
  <img src="./assets/img/bureau_x_logo.svg" alt="Bureau X" height="64" />
</picture>

**Gratis online escape rooms voor twee tot vijf spelers, elk op hun eigen scherm.**

[![CI](https://github.com/xandermeyen/Escape-room/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/xandermeyen/Escape-room/actions/workflows/ci.yml)
[![Live](https://img.shields.io/badge/live-bureau--x.be-black)](https://bureau-x.be)

[Speel gratis](https://bureau-x.be) · [Bekijk een demo](#zelf-proberen) · [Hoe het werkt](#architectuur) · [Lokaal draaien](#lokaal-draaien)

</div>

![Homepage van Bureau X](docs/screenshots/home.jpg)

Bij Bureau X speel je samen terwijl je met elkaar belt. Elke speler krijgt een ander dossier
en ziet dus andere stukken van het verhaal. De puzzels los je niet alleen op: je moet
voorlezen, vergelijken en overleggen. De verhalen vertrekken van echte Belgische plaatsen en
geschiedenis.

Ik bouw dit in mijn eentje, naast mijn opleiding Graduaat Programmeren. Het staat live op
[bureau-x.be](https://bureau-x.be): je vult het formulier in en krijgt meteen een link om te
spelen.

> **In English:** Bureau X is a set of free, browser-based co-op escape rooms built around real
> Belgian history. Every player sees different evidence on their own screen, synced in realtime.
> Built solo with TypeScript, Vite and Firebase. The site and The Master Heist (De Meesterroof) are available in
> [English](https://bureau-x.be/en/); the code and docs are in Dutch.

## De drie experiences

|               | Kamer 14   | De Meesterroof       | De Luisterpost |
| ------------- | ---------- | -------------------- | -------------- |
| **Waar**      | Geel       | Gent, 1934 en 2034   | Hombeek, 1917  |
| **Spelers**   | 2          | 2 tot 4              | 3 tot 5        |
| **Speelklok** | 60 min     | 60 min               | 75 min         |
| **Taal**      | Nederlands | Nederlands en Engels | Nederlands     |

### Kamer 14

Kamer 14 speelt zich af in Geel, rond de eeuwenoude gezinsverpleging. Kostgangster Lena
is verdwenen. Speler A heeft het dossier van het psychiatrisch centrum, Speler B het logboek
van het gastgezin en de kamer van Lena. Samen zoeken ze uit waar ze heen ging, bij wie
en hoe, en op een uitgescheurde dagboekbladzijde waarom ze niemand iets zei. Zeven
puzzels (inclusief een opwarmer) en een slot met een keuze: wat vertel je in het
rapport? Daaruit volgt een van de vier eindes, van "De volledige waarheid" tot "Vermist".

| Speler A, het bureau in het OPZ                                             | Speler B op gsm, de kamer van Lena                                                                           |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| ![Kamer 14, het bureau van Speler A](docs/screenshots/kamer14-speler-a.jpg) | <img src="docs/screenshots/kamer14-speler-b-gsm.jpg" alt="Kamer 14, de kamer van Lena op gsm" width="260" /> |

### De Meesterroof

De Meesterroof (codenaam D.U.A., in de code `dua`) gaat over de diefstal van _De Rechtvaardige Rechters_ in 1934. Eén kant speelt in
1934 en verstopt een spoor, de andere kant speelt in 2034 en vindt wat er een eeuw later van
over is. Wat 1934 verknoeit, merkt 2034 pas later. Met drie spelers speelt één speler zijn
tijdperk alleen. Per tijdperk zien alle spelers hetzelfde dossier.

| Het team van 1934                                                         | Het team van 2034                                                     |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| ![De Meesterroof, de schrijftafel in 1934](docs/screenshots/dua-1934.jpg) | ![De Meesterroof, het archief in 2034](docs/screenshots/dua-2034.jpg) |

### De Luisterpost

De Luisterpost speelt in Hombeek in 1917. Drie tot vijf spelers bemannen elk een ander huis
langs het spoor en tellen Duitse treinen. Klikt de lijn, dan mag niemand nog praten en gaat elke
boodschap met een lamp van buur naar buur. Elf puzzels, vier stiltes en
vijf eindes. Meer in [docs/luisterpost.md](docs/luisterpost.md).

| De lobby, elk een eigen post                                                           | Seinen met de lamp, op gsm                                                                                          |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| ![De Luisterpost, een post kiezen in de lobby](docs/screenshots/luisterpost-lobby.jpg) | <img src="docs/screenshots/luisterpost-lamp-gsm.jpg" alt="De Luisterpost, seinen met de lamp op gsm" width="260" /> |

## Zelf proberen

Elke experience heeft een vaste demo-sessie, zodat je het spel alleen kan tonen:

- Kamer 14: [`DEMO-K14`](https://bureau-x.be/experiences/kamer-14/?sessie=DEMO-K14)
- De Meesterroof: [`DEMO-DUA`](https://bureau-x.be/experiences/dua/?sessie=DEMO-DUA)
- De Luisterpost: [`DEMO-LUI`](https://bureau-x.be/experiences/luisterpost/?sessie=DEMO-LUI)

Bij Kamer 14 en De Meesterroof staat in demomodus bovenaan een balk om met één klik van rol te
wisselen (Speler A en B, of 1934 en 2034). Bij De Luisterpost open je elke post in een eigen
tabblad. Demo-sessies tellen niet mee in de statistieken en bewaren geen reviews. De host zet een
demo vanuit het host-paneel met één knop terug naar het begin.

## Technisch interessant

- **Antwoordcontrole op hashes.** Wat je intikt, krijgt eerst een vaste vorm ("Ma, Wo" en "woensdag
  en maandag" zijn hetzelfde) en wordt dan vergeleken als SHA-256-hash.
- **Realtime zonder eigen server.** De browsers praten rechtstreeks met Firebase. De
  database-rules bepalen per veld wat een speler mag, en hebben hun eigen tests.
- **Volledige spelruns in CI.** Playwright speelt elke experience van begin tot einde met
  meerdere spelers tegelijk, tegen een nep-Firebase. Pas daarna gaat de site live.
- **Puzzels bijsturen met data.** Tijd, fouten en hints per puzzel worden anoniem bewaard. Zo is
  puzzel 1 van De Meesterroof herwerkt nadat elke groep er de laatste hint voor nodig had.
- **Meertalig en statisch.** De Engelse pagina's worden bij de build gemaakt, en CI faalt als een
  vertaling ontbreekt of verouderd is.

De uitleg achter deze en andere keuzes staat in [docs/ontwerpkeuzes.md](docs/ontwerpkeuzes.md).

## Architectuur

```
Browser (Vite + TypeScript, statische pagina's)
   │  realtime sync, anonieme login
   ▼
Firebase Realtime Database + Firebase Auth
   ▲
   │  sessie aanmaken (REST, ingelogd als beheerder)
Make.com  ◄── boekingsformulier (webhook, directe link) ── speler
```

| Onderdeel   | Keuze                                                                   |
| ----------- | ----------------------------------------------------------------------- |
| Frontend    | HTML, CSS, TypeScript (strict), Vite, Bootstrap 5 (enkel spelpagina's)  |
| Backend     | Firebase Realtime Database, Firebase Auth (anoniem + e-mail/wachtwoord) |
| Beveiliging | Database-rules per veld, beheerders-lijst                               |
| Hosting     | GitHub Pages met eigen domein, deploy via GitHub Actions                |
| Monitoring  | Sentry (alleen in productie)                                            |
| Analytics   | Google Analytics 4 met Consent Mode, pas na toestemming                 |
| Boekingen   | Make.com-webhook (link meteen op het scherm), Combell SMTP              |
| Kwaliteit   | Vitest, ESLint, Prettier, html-validate, rules-tests met de emulator    |
| Bewaking    | Rookproef elk uur op productie (anonieme login), Sentry-alerts          |

Kamer 14 en De Meesterroof hebben dezelfde opbouw: een lobby (code en rol kiezen), een spelerpagina per
rol, een eindscherm met rapport en review en een tijd-voorbij-scherm. De Luisterpost speelt zich
af op één pagina die de groep samen doorloopt. Het host-paneel staat op
`/host/` en toont alle spellen samen of per spel (`host/js/host-spellen.ts`). De gedeelde logica
staat in `shared/js/` (sessies, timer, antwoordcontrole, speldata, hulp, demomodus,
host-onderdelen), de verhaalspecifieke teksten en configuratie in `experiences/<naam>/js/`.

<details>
<summary>Mappenstructuur</summary>

| Map                                                               | Inhoud                                                                    |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `index.html`, `kamer-14/`, `dua/`, `luisterpost/`, `privacy.html` | Sitepagina's; de map bepaalt de URL. `404.html` voor GitHub Pages         |
| `css/`, `js/`                                                     | Stijl en code van de sitepagina's; gedeelde basis in `css/landing.css`    |
| `experiences/<naam>/`                                             | De spelpagina's, met eigen `css/` en `js/`                                |
| `host/`                                                           | Het host-paneel voor alle spellen                                         |
| `shared/`                                                         | Code en stijl die site en spellen delen                                   |
| `i18n/`, `scripts/`                                               | Vertalingen en de buildscripts die `en/` genereren                        |
| `tests/`, `e2e/`                                                  | Unittests (Vitest) en browsertests (Playwright, configs in `e2e/config/`) |
| `public/`, `assets/`                                              | Bestanden die ongewijzigd meegaan, en afbeeldingen die Vite verwerkt      |
| `firebase/`, `docs/`                                              | Database-rules en documentatie                                            |

</details>

## Lokaal draaien

Je hebt Node 24.12+ en pnpm nodig.

```bash
pnpm install
cp .env.example .env.development   # vul de config van een eigen Firebase-project in
pnpm dev                           # http://localhost:5173
```

| Commando             | Wat het doet                                            |
| -------------------- | ------------------------------------------------------- |
| `pnpm test`          | Vitest-unittests (jsdom)                                |
| `pnpm test:coverage` | Unittests met dekkingsrapport in `coverage/`            |
| `pnpm test:rules`    | Database-rules testen tegen de emulator (Java 21 nodig) |
| `pnpm test:e2e`      | Volledige spelruns en boeken in Playwright (devserver)  |
| `pnpm test:opmaak`   | Opmaak van de productiebuild controleren (Playwright)   |
| `pnpm lint`          | ESLint, met een regel tegen onveilige `innerHTML`       |
| `pnpm lint:html`     | Alle HTML-pagina's valideren                            |
| `pnpm format:check`  | Prettier-controle                                       |
| `pnpm typecheck`     | TypeScript zonder build                                 |
| `pnpm build`         | Productiebuild naar `dist/`                             |
| `pnpm rookproef`     | Anonieme login en demo-sessie op productie controleren  |
| `pnpm backup:open`   | Een versleutelde back-up van de database openen         |

De screenshots in deze README, de promotiebeelden in `docs/promo/` en het deelbeeld van de
homepage maak je opnieuw met `pnpm screenshots`. Dat speelt een verse sessie tegen de nep-Firebase, zonder echte data en
zonder oplossingen in beeld.

CI draait de controles en tests bij elke PR en opnieuw na het mergen naar `main`. Pas als de
volledige CI (kwaliteit, rules-tests en e2e) geslaagd is, gaan eerst de database-rules live en
daarna de site op GitHub Pages. Elk uur controleert een rookproef of spelers op de live site nog
kunnen inloggen. Elke zondag maakt een workflow een versleutelde back-up van de database en telt of
verwijdert hij sessies die te oud zijn.

## Lighthouse

Gemeten op 29 december 2026 met Lighthouse 12 (gsm-profiel) op de productiebuild via
`vite preview`, zonder verbinding met Firebase.

| Pagina                | Performance | Toegankelijkheid | Best practices | SEO |
| --------------------- | ----------- | ---------------- | -------------- | --- |
| Home                  | 96          | 100              | 96             | 100 |
| Kamer 14 (info)       | 99          | 100              | 100            | 100 |
| De Meesterroof (info) | 98          | 100              | 100            | 100 |
| De Luisterpost (info) | 99          | 100              | 100            | 100 |

## Documentatie

- [Ontwerpkeuzes](docs/ontwerpkeuzes.md): waarom het zo gebouwd is
- [Beveiliging](docs/beveiliging.md): rules, beheerders, speldata en een testchecklist
- [De Luisterpost](docs/luisterpost.md): opbouw en bijsturen
- [Boekingen](docs/make-scenario.md): het scenario in Make.com
- [Vertalen](docs/vertalen.md): Nederlandse tekst wijzigen en het Engels bijwerken
- [ADR-001](docs/adr/001-meertaligheid.md): de keuze voor de meertalige opzet
- [Roadmap](ROADMAP.md): wat er nog komt

## Bijdragen en gebruik

Dit is een persoonlijk creatief project, dus ik neem geen pull requests aan. Een fout gevonden of
een idee? Mail naar [info@bureau-x.be](mailto:info@bureau-x.be).

De code staat open om te bekijken, maar er is geen opensourcelicentie: de code, verhalen,
puzzels, beelden en stemmen mag je niet hergebruiken zonder toestemming.

---

Lena Bogaert is een fictief personage. De gezinsverpleging in Geel, de diefstal van
_De Rechtvaardige Rechters_ en de brieven van D.U.A. zijn echt.
