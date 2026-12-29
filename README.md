<div align="center">

<img src="./assets/img/bureau_x_logo.svg" alt="Bureau X" height="48" />

**Online escape rooms voor twee tot vier spelers, elk op hun eigen scherm.**

[![CI](https://github.com/xandermeyen/Escape-room/actions/workflows/ci.yml/badge.svg)](https://github.com/xandermeyen/Escape-room/actions/workflows/ci.yml)
[![Live](https://img.shields.io/badge/live-bureau--x.be-black)](https://bureau-x.be)

</div>

Bureau X is een online escape room die je met z'n tweeën (of met vier) speelt, terwijl je
met elkaar belt. Elke speler krijgt een ander dossier en ziet dus andere stukken van het
verhaal. Geen enkele puzzel los je alleen op: je moet voorlezen, vergelijken en overleggen.

Ik bouwde dit naast mijn opleiding Graduaat Programmeren. Het draait live op
[bureau-x.be](https://bureau-x.be) en wordt gespeeld door echte groepen, die via een
boekingsformulier een sessiecode krijgen.

| Homepage                                                     | Homepage in het Engels (`/en/`)                                         |
| ------------------------------------------------------------ | ----------------------------------------------------------------------- |
| ![Homepage](docs/screenshots/home.jpg)                       | ![Engelse homepage](docs/screenshots/home-en.jpg)                       |
| **Kamer 14, Speler A (met hint)**                            | **Kamer 14, Speler B op gsm (390 px)**                                  |
| ![Kamer 14, Speler A](docs/screenshots/kamer14-speler-a.jpg) | ![Kamer 14, Speler B op gsm](docs/screenshots/kamer14-speler-b-gsm.jpg) |
| **D.U.A., het tijdperk 1934**                                | **D.U.A., het tijdperk 2034**                                           |
| ![D.U.A. 1934](docs/screenshots/dua-1934.jpg)                | ![D.U.A. 2034](docs/screenshots/dua-2034.jpg)                           |

De screenshots en de promotiebeelden voor overzichtssites (`docs/promo/`) maak je opnieuw met
`pnpm screenshots`. Dat speelt een verse sessie tegen de nep-Firebase, zonder echte data, en
toont geen oplossingen (het enige antwoord dat in beeld komt, wordt vervaagd).

## De drie experiences

**Kamer 14** speelt zich af in Geel, rond de eeuwenoude gezinsverpleging. Kostgangster Lena
is verdwenen. Speler A heeft het dossier van het psychiatrisch centrum, Speler B het logboek
van het gastgezin en de kamer van Lena. Samen zoeken ze uit waar ze heen ging, bij wie, en
met welke bus, en op een uitgescheurde dagboekbladzijde waarom ze niemand iets zei. Zeven
puzzels (inclusief een opwarmer), 60 minuten, en een slot met een keuze: wat vertel je in het
rapport? Daaruit volgt een van de vier eindes, van "De volledige waarheid" tot "Vermist".

**D.U.A.** gaat over de diefstal van _De Rechtvaardige Rechters_ in 1934. Eén kant speelt in
1934 en verstopt een spoor, de andere kant speelt in 2034 en vindt wat er een eeuw later van
over is. Wat 1934 verknoeit, merkt 2034 pas later. Twee tot vier spelers; met drie speelt één speler zijn tijdperk alleen. De rollen zijn een label, per tijdperk zien alle spelers hetzelfde dossier.

**De Luisterpost** speelt in Hombeek in 1917. Drie tot vijf spelers bemannen elk een ander huis
langs het spoor en tellen Duitse treinen. Klikt de lijn, dan mag niemand nog praten en gaat elke
boodschap met een lamp van buur naar buur. Elf puzzels, vier stiltes, een klok van 75 minuten en
vijf eindes. Meer in [docs/luisterpost.md](docs/luisterpost.md).

## Zelf proberen (demo)

Elke experience heeft een vaste demo-sessie, zodat je het spel alleen kan tonen:

- Kamer 14: [`DEMO-K14`](https://bureau-x.be/experiences/kamer-14/?sessie=DEMO-K14)
- D.U.A.: [`DEMO-DUA`](https://bureau-x.be/experiences/dua/?sessie=DEMO-DUA)
- De Luisterpost: [`DEMO-LUI`](https://bureau-x.be/experiences/luisterpost/?sessie=DEMO-LUI)

Bij Kamer 14 en D.U.A. staat in demomodus bovenaan een balk om met één klik van rol te wisselen (Speler A en B, of
1934 en 2034). Demo-sessies tellen niet mee in de statistieken en bewaren geen reviews. De
host zet een demo vanuit het host-paneel met één knop terug naar het begin.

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

Elke experience heeft dezelfde opbouw: een lobby (code en rol kiezen), een spelerpagina per
rol, een eindscherm met rapport en review en een tijd-voorbij-scherm. Het host-paneel staat op
`/host/` en toont alle spellen samen of per spel (`host/js/host-spellen.ts`). De gedeelde logica staat in `shared/js/` (sessies, timer, antwoordcontrole, speldata, hulp,
demomodus, host-onderdelen), de verhaalspecifieke teksten en configuratie in
`experiences/<naam>/js/`.

| Map                                                               | Inhoud                                                                    |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `index.html`, `kamer-14/`, `dua/`, `luisterpost/`, `privacy.html` | Sitepagina's; de map bepaalt de URL. `404.html` voor GitHub Pages         |
| `css/`, `js/`                                                     | Stijl en code van de sitepagina's; gedeelde basis in `css/landing.css`    |
| `experiences/<naam>/`                                             | De spelpagina's, met eigen `css/` en `js/`                                |
| `shared/`                                                         | Code en stijl die site en spellen delen                                   |
| `i18n/`, `scripts/`                                               | Vertalingen en de buildscripts die `en/` genereren                        |
| `tests/`, `e2e/`                                                  | Unittests (Vitest) en browsertests (Playwright, configs in `e2e/config/`) |
| `public/`, `assets/`                                              | Bestanden die ongewijzigd meegaan, en afbeeldingen die Vite verwerkt      |
| `firebase/`, `docs/`                                              | Database-rules en documentatie                                            |

## Ontwerpkeuzes

**Gehashte antwoorden.** In de broncode staan geen antwoorden, alleen SHA-256-hashes. Wie de
ontwikkelaarstools opent, vindt niets bruikbaars. De oplossing voor het tijd-voorbij-scherm
staat gecodeerd in de bundel en verschijnt enkel als de sessie gesloten is.

**Normalisatie vóór het hashen.** Spelers typen "dinsdag en donderdag", "Di, Do" of
"donderdag dinsdag". Een normalisatiestap per puzzel maakt daar één vaste vorm van (dagen in
weekvolgorde, "vijf weken" wordt 5, "7u35" en "07.35" worden 07:35, "met de bus van De Lijn"
wordt een vervoermiddel), en pas die vorm wordt gehasht. Zo is de controle soepel zonder dat
er een antwoord in de code staat. Eén typfout in een naam mag ook: de varianten van de invoer
worden gehasht, niet die van het antwoord.

**Bijna-meldingen.** Een gedeeltelijk juist antwoord (één van de twee dagen, het juiste uur
met verkeerde minuten, de juiste plekken in de verkeerde volgorde) krijgt "Je zit dicht bij
het antwoord". Ook die controle gebeurt op hashes van de deelvormen.

**Nooit vastzitten.** Na twee mislukte pogingen licht de hintknop op. Na acht minuten zonder
voortgang verschijnt een korte verhaalmelding die richting geeft. Na elke opgeloste puzzel
staat er wat er vrijkwam en wat de andere speler nu heeft. De hints lopen op: de eerste stap
stuurt je naar je teamgenoot, de laatste geeft het antwoord zo goed als weg. En er is altijd
een knop "Hulp nodig?".

**Database-rules als echte beveiliging.** Spelers loggen anoniem in. Ze mogen enkel bestaande
sessies aanpassen, en per veld enkel wat het spel nodig heeft: een puzzel van `false` naar
`true`, een rol één keer claimen, een rapport één keer indienen, tellers enkel met +1.
Aanmaken, resetten en alle sessies lezen kan alleen een beheerder uit `beheerders/<uid>`,
niet zomaar elk account met een wachtwoord. Zie [docs/beveiliging.md](docs/beveiliging.md).

**Speldata zonder persoonsgegevens.** Per puzzel worden de tijd, de foute en bijna-pogingen
(met wat er ingetikt werd) en de gebruikte hintstappen (met wanneer ze opengingen) bewaard,
enkel gekoppeld aan de sessiecode. Het host-paneel toont dat per sessie, plus gemiddelden per
puzzel met de moeilijkste gemarkeerd. Zo werd D.U.A.-puzzel 1 herwerkt nadat elke groep er de
laatste hint voor nodig had. Spelers zien op het eindscherm "sneller dan
X% van de groepen", op basis van een anonieme lijst met tijden die alleen een beheerder kan
schrijven.

**Eerlijke reviews.** Een lage score wordt gewoon bewaard. Bij 1 tot 3 sterren vraagt het
formulier kort wat beter kan; dat ziet alleen de host.

**Toestemming voor cookies.** Google Analytics laadt pas na "Accepteren" (Consent Mode v2).
Wie weigert, laadt het script helemaal niet.

**Boeken zonder wachten.** Het formulier post naar een Make-webhook. Make maakt de sessie
aan, antwoordt meteen met de code en de link, en mailt pas daarna. De speler kan dus direct
beginnen. De site rekent een boeking enkel als gelukt bij een geldige code en een link naar
bureau-x.be zelf.

**FAQ-schema uit de zichtbare FAQ.** Een kleine Vite-plugin (`scripts/vite-faq-schema.ts`)
maakt het FAQPage-schema bij de build uit de zichtbare vragen. Schema en tekst kunnen zo
nooit uit elkaar lopen, en een handgeschreven schema laat de build falen.

**Toegankelijkheid.** Tabs, kamerzones, rolkaarten, de typemachine en de stadsplannen werken
met het toetsenbord (Tab, Enter/spatie, pijltjes, Escape). Kleuren halen minstens 4,5:1
contrast. Klikdoelen op gsm zijn minstens 44 px.

## Lighthouse

Gemeten met Lighthouse 12 (gsm-profiel, gesimuleerde vertraging) op de productiebuild via
`vite preview`. Firebase en Google Fonts waren in die testomgeving niet bereikbaar, wat de
"best practices" (consolefouten) iets drukt.

| Pagina            | Performance | Toegankelijkheid | Best practices | SEO |
| ----------------- | ----------- | ---------------- | -------------- | --- |
| Home              | 94          | 100              | 96             | 100 |
| Kamer 14 (info)   | 100         | 100              | 96             | 100 |
| Kamer 14 Speler A | 84          | 100              | 96             | 54  |

De spelerpagina's staan bewust op `noindex`; daar komt de lage SEO-score vandaan. Ook de
lobby's, de tweede spelerpagina, de eindschermen, alle D.U.A.-pagina's, het privacybeleid en
het host-paneel halen 100 op toegankelijkheid.

## Lokaal draaien

Je hebt Node 22+ en pnpm nodig.

```bash
pnpm install
cp .env.example .env.development   # vul je eigen Firebase-config in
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

CI draait dit allemaal bij elke push. Op `main` deployt de site pas naar GitHub Pages
als de volledige CI (kwaliteit, rules-tests en e2e) geslaagd is. Wijzigen de database-rules, dan test en deployt de workflow "Firebase rules
deployen" ze automatisch. Elk uur controleert een rookproef of spelers op de live site
nog kunnen inloggen.

## Talen

De site bestaat in het Nederlands (bron, op de root) en het Engels (`/en/`). De Engelse pagina's worden gegenereerd uit de Nederlandse HTML en `i18n/paginas/en.ts`; zie [ADR-001](docs/adr/001-meertaligheid.md).

- Nieuwe of gewijzigde Nederlandse tekst: `pnpm i18n:sleutels` (nieuwe tekst krijgt een sleutel), daarna de vertaling aanvullen in `i18n/paginas/en.ts` en `pnpm i18n:bevestig <sleutel>` voor de sleutels die je bijwerkte. Een kopie van een element met `data-i18n` geeft een fout: verwijder het attribuut en draai `pnpm i18n:sleutels`.
- `pnpm i18n:controle` faalt bij ontbrekende of verouderde vertalingen (draait ook in CI).
- `pnpm dev`, `pnpm build` en `pnpm lint:html` genereren de Engelse pagina's eerst zelf.

## Meer documentatie

- [docs/beveiliging.md](docs/beveiliging.md): rules, beheerders, speldata en een testchecklist
- [docs/make-scenario.md](docs/make-scenario.md): het boekingsscenario (webhook) in Make.com

---

Lena Bogaert is een fictief personage. De gezinsverpleging in Geel, de diefstal van
_De Rechtvaardige Rechters_ en de brieven van D.U.A. zijn echt.
