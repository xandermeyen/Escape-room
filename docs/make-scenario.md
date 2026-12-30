# Make.com: boekingen via webhook

Eén scenario zet een boeking om in een speelbare sessie, voor alle experiences.

> **De Luisterpost** is live en heeft de derde tak nodig (modules 17 tot 21). Doe na elke
> wijziging in Make een testboeking per spel: zonder tak krijgt de speler een foutmelding.
>
> Het scenario leeft in Make.com. Dit document is het referentiepunt als Make
> wegvalt, je de toegang verliest of het opnieuw moet opbouwen.

> Make-zone `eu1.make.com`, team "My Team".
>
> - Scenario **"Boekingen (webhook)"** (id 8536413)
> - Webhook **"Bureau X boekingen"** (id 4092683):
>   `https://hook.eu1.make.com/i3kal4r1xmikgdfm2cyre7i6acx8j8cx`
>
> De oude scenario's "Mail versturen Kamer 14" (6098475) en "Mail versturen DUA"
> (6199301) lazen om de 2 uur Formspree-mails uit Gmail. Ze zijn vervangen door dit
> scenario en mogen uit blijven.

Connectie-credentials (SMTP-login, wachtwoord van make@bureau-x.be) staan hier
bewust **niet** in.

---

## Waarom een webhook

|                          | Vroeger (Formspree + Gmail-polling)   | Nu (webhook)                         |
| ------------------------ | ------------------------------------- | ------------------------------------ |
| Speler krijgt link       | na maximaal 2 uur, per mail           | meteen op het scherm, plus mail      |
| Plafond                  | 50 boekingen/maand (Formspree free)   | ± 150/maand (1000 Make-credits)      |
| Credits zonder boekingen | ± 940/maand (polling)                 | 0                                    |
| Uitlezen gegevens        | regex op de platte tekst van een mail | gestructureerde formuliervelden      |
| Codebotsing              | `md5(now)`, PUT overschrijft stil     | `uuid`, PUT weigert als code bestaat |

---

## Overzicht

```
1.  Webhooks     : Custom webhook          (Bureau X boekingen)
12. Router
    ├─ filter "Ping (bewaking)" (experience = ping)
    │   11. Webhooks : Webhook response   {"pong":true}
    └─ (alle andere)
        2.  Tools    : Set variables      filter "Geldige boeking"
        3.  HTTP     : POST inloggen als make@bureau-x.be → idToken
        4.  Router
            ├─ filter "Kamer 14"  (experience = kamer-14)
            │   5.  HTTP     : PUT sessie (if-match: null_etag)
            │   6.  Webhooks : Webhook response   {sessieCode, link}
            │   13. Router   "Taal van de mail"
            │       ├─ 7.  Email : Nederlandse mail  (taal ≠ en)
            │       └─ 14. Email : Engelse mail      (taal = en)
            └─ filter "D.U.A."    (experience = dua)
                8.  HTTP     : PUT sessie met aantalSpelers en taal (if-match: null_etag)
                9.  Webhooks : Webhook response   {sessieCode, link}
                15. Router   "Taal van de mail"
                    ├─ 10. Email : Nederlandse mail  (taal ≠ en)
                    └─ 16. Email : Engelse mail      (taal = en)
            └─ filter "De Luisterpost" (experience = luisterpost)
                17. HTTP     : PUT sessie met aantalSpelers (if-match: null_etag)
                18. Webhooks : Webhook response   {sessieCode, link}
                19. Router   "Taal van de mail"
                    ├─ 20. Email : Nederlandse mail  (taal ≠ en)
                    └─ 21. Email : Engelse mail      (taal = en)
```

Scheduling: **Immediately** (instant trigger). Een boeking kost ongeveer 6 credits,
een ping 2.

De volledige blueprint (zonder wachtwoord) staat in
[make-boekingen.blueprint.json](make-boekingen.blueprint.json).
`tests/make-contract.test.ts` controleert die tegen de site: veldnamen in de
formulieren, de vorm van het antwoord, de puzzels per experience en de ping.

---

## Wat de website stuurt

Het formulier op `/kamer-14/`, `/dua/` en `/luisterpost/` post naar de webhook-URL (staat in het
`action`-attribuut van `#boekForm`). Zie `koppelBoekformulier` in `js/landing.ts`.

- Type: `application/x-www-form-urlencoded`, zonder eigen headers. Zo is het een
  CORS "simple request" en is er geen preflight nodig.
- Velden:

| Veld                      | Voorbeeld                          | Opmerking                                                                             |
| ------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------- |
| `experience`              | `kamer-14`, `dua` of `luisterpost` | verborgen veld                                                                        |
| `datumTekst`              | (leeg)                             | het formulier vraagt geen datum meer                                                  |
| `email_speler_1`          | `a@b.be`                           | het enige adres dat het formulier vraagt                                              |
| `email_speler_2` t/m `_4` | `a@b.be`                           | zelfde adres, één per speler, anders leeg                                             |
| `_gotcha`                 | (leeg)                             | honeypot: ingevuld = spam                                                             |
| `aantal_spelers`          | `2`                                | D.U.A.: informatief (module 8). De Luisterpost: 3, 4 of 5, wordt gebruikt (module 17) |
| `taal`                    | `nl` of `en`                       | taal van de pagina, dus van de mail (browser)                                         |
| `speltaal`                | `nl` of `en`                       | taal van het spel, komt in de sessie (browser)                                        |

`email_speler_2` t/m `_4`, `datumTekst`, `taal` en `speltaal` voegt de browser toe (`vulBoekingAan` in
`js/landing.ts`). De speltaal is die van de pagina als de experience in die taal
bestaat (`SPELTALEN_PER_EXPERIENCE` in `shared/js/speltaal.ts`), anders `nl`.

De website rekent een boeking pas als gelukt als het antwoord JSON is met een
geldige `sessieCode` en een `link` die begint met
`https://bureau-x.be/experiences/`. Al het andere toont de foutmelding met
info@bureau-x.be.

---

## Module 2: Set variables (met filter "Geldige boeking")

Filter, drie OF-groepen:

- **Kamer 14**: `_gotcha` is leeg, `experience` = `kamer-14`, e-mail 1 en 2
  voldoen aan `^[^@\s]+@[^@\s]+\.[^@\s]+$`.
- **D.U.A.**: `_gotcha` is leeg, `experience` = `dua`, e-mail 1 en 2 geldig,
  e-mail 3 en 4 leeg of geldig.

- **De Luisterpost**: `_gotcha` is leeg, `experience` = `luisterpost`, e-mail 1
  geldig, `aantal_spelers` voldoet aan `^[345]$`.

Faalt het filter, dan stopt de run zonder sessie en zonder response. Make
antwoordt dan zelf met "Accepted", wat de website als fout behandelt.

Variabelen (levensduur: one cycle):

| Naam              | Waarde                                                                                              |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `sessieCode`      | `{{upper(substring(replace(uuid; "-"; emptystring); 0; 8))}}` (8 hex-tekens)                        |
| `ontvangersTekst` | `{{1.email_speler_1}},{{1.email_speler_2}},{{1.email_speler_3}},{{1.email_speler_4}}`               |
| `datumTekst`      | `{{ifempty(1.datumTekst; if(1.taal = "en"; "whenever you are ready"; "zodra jullie klaar zijn"))}}` |
| `taal`            | `{{if(1.taal = "en"; "en"; "nl")}}`                                                                 |
| `speltaal`        | `{{if(1.speltaal = "en"; "en"; "nl")}}`                                                             |

`taal` en `speltaal` worden zo altijd `nl` of `en`. Een oude pagina zonder die
velden, of een rare waarde, geeft gewoon Nederlands, en de database-rules
weigeren nooit een boeking op een onbekende taal.

De code voldoet aan de validatie in `session.ts` en de database-rules
(`^[A-Z0-9-]{3,20}$`).

## Module 3: inloggen

`POST https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=<VITE_FIREBASE_API_KEY>`
met body `{ "email": "make@bureau-x.be", "password": "<wachtwoord>", "returnSecureToken": true }`.
Het antwoord bevat `idToken` (een uur geldig). make@bureau-x.be staat in
`beheerders/<uid>`, dus enkel dit account mag sessies aanmaken.

> Het wachtwoord staat als platte tekst in deze module. Behandel een
> blueprint-export als gevoelig en wijzig het wachtwoord (in Firebase én hier) als
> het ergens publiek terechtkomt.

## Modules 5 en 8: sessie aanmaken

`PUT https://bureau-x-default-rtdb.europe-west1.firebasedatabase.app/sessions/{{2.sessieCode}}.json?auth={{3.data.idToken}}`

- Header `if-match: null_etag`: Firebase schrijft enkel als er op die plek nog
  niets staat. Bestaat de code al, dan antwoordt Firebase met 412 en stopt de run
  in plaats van een lopende sessie te overschrijven.
- Kamer 14:

```json
{
  "aangemaakt": { ".sv": "timestamp" },
  "actief": true,
  "ervaringsId": "kamer-14",
  "puzzels": {
    "p0": false,
    "p1": false,
    "p2": false,
    "p3": false,
    "p4": false,
    "p5": false,
    "p6": false
  },
  "rapport": { "ingediend": false, "inhoud": {} },
  "timerGestart": null
}
```

- D.U.A.: zelfde vorm met `"ervaringsId": "dua"`, `"taal": "{{2.speltaal}}"`,
  puzzels `p0` t/m `p5` en
  `"aantalSpelers": {{length(remove(split(2.ontvangersTekst; ","); emptystring))}}`.
  Het spel leest de taal uit de sessie (`bepaalSpeltaal` in `shared/js/session.ts`).
  Het aantal spelers telt dus de ingevulde e-mailadressen, niet het verborgen veld.

- De Luisterpost (module 17): `"ervaringsId": "luisterpost"`, puzzels `p0` t/m `p10`
  en `"aantalSpelers": {{1.aantal_spelers}}`. Vijf spelers passen niet in de vier
  adresvelden, dus hier telt het veld uit het formulier. De rest van de beginstand
  zet het eerste toestel dat de link opent.

## Modules 6, 9 en 18: Webhook response

- Status 200
- Body: `{"sessieCode":"{{2.sessieCode}}","link":"https://bureau-x.be/experiences/<kamer-14|dua|luisterpost>/?sessie={{2.sessieCode}}"}`
- D.U.A. zet achter de link `{{if(2.speltaal = "en"; "&taal=en"; emptystring)}}`:
  een hint voor het spel als de sessie niet te lezen is. De mail gebruikt dezelfde link.
- Headers: `Content-Type: application/json`, `Access-Control-Allow-Origin: *`

De response komt **vóór** de mail, zodat de speler niet op de SMTP-server wacht.

## Modules 7, 10, 14, 16, 20 en 21: mail

- Connectie: Others (SMTP), info@bureau-x.be (Combell)
- Per experience kiest een router (13, 15, 19) de mail op `{{2.taal}}`: 7, 10 en 20 zijn
  Nederlands (filter `taal ≠ en`), 14, 16 en 21 Engels (filter `taal = en`). Precies
  één van de twee loopt.
- Engels: `Your game link for Kamer 14` (met de melding dat Kamer 14 in het
  Nederlands gespeeld wordt) en `Your assignment from Bureau X: D.U.A.` (met
  dezelfde melding zolang `speltaal` `nl` is).
- Kamer 14: onderwerp `Jouw spellink voor Kamer 14`, aan speler 1 en 2, link
  `https://bureau-x.be/experiences/kamer-14/?sessie={{2.sessieCode}}`.
- D.U.A.: onderwerp `Jouw opdracht van Bureau X: D.U.A.`, aan
  `{{remove(split(2.ontvangersTekst; ","); emptystring)}}`. De tekst
  legt de rolverdeling uit voor 2, 3 en 4 spelers samen.
- De Luisterpost: onderwerp `Jullie post staat klaar: De Luisterpost`, één mail naar
  `{{1.email_speler_1}}`.
- Elke mail zet het doorsturen van de link voorop, met een knop die WhatsApp opent met de
  link al ingevuld: het formulier vraagt één adres, en wie apart boekt, zit in een andere
  sessie. De beelden (`mail-*.jpg` en `mail-logo.png`) laden van `bureau-x.be` en staan in
  `public/assets/img/`. Verwijder of hernoem ze niet zolang Make ze gebruikt.
- De mails van Kamer 14 en D.U.A. eindigen met een regel die na afloop naar de pagina van de game op
  escapetalk.nl verwijst. Op het eindscherm staat dezelfde uitnodiging (zie
  `ESCAPETALK` in `shared/js/review-form.ts`).

---

## Aandachtspunten

- **Gratis plan**: maximaal 2 actieve scenario's en 1000 credits per maand.
  Credits staan in Make onder Organization > Subscription.
- **Fouten en bewaking**: na 3 opeenvolgende fouten zet Make het scenario uit
  (`maxErrors`). De site weigert dan elke boeking netjes met de foutmelding. De
  workflow **"Boekingen bewaken"** (`.github/workflows/boeking-ping.yml`) stuurt
  elke ochtend `experience=ping` en faalt als er geen `{"pong":true}` terugkomt;
  GitHub mailt je dan. Zet het scenario in dat geval meteen terug aan.
- **Spam**: de webhook-URL is publiek. Het filter en de honeypot vangen simpele
  bots. Komt er toch spam, voeg dan Cloudflare Turnstile toe (gratis, zonder
  cookies) en controleer het token in een extra HTTP-module vóór module 2.
- **Opruimen**: Make ruimt sessies nooit op. Voltooide sessies gaan in de app op
  `actief: false`, en het host-paneel heeft een knop "Verlopen sessies sluiten".
- **App Check** staat uit (zie [beveiliging.md](beveiliging.md#7-app-check-optioneel-staat-uit)).
  Zou je enforcement ooit aanzetten, dan weigert Firebase de PUT-calls.

## Blueprint bewaren

Pas je het scenario aan in Make, exporteer het dan opnieuw: scenario openen,
**Edit**, onderaan **More**, **Export Blueprint**. Overschrijf
`docs/make-boekingen.blueprint.json` en vervang eerst het wachtwoord in module 3
door `<wachtwoord>` (de contracttest faalt anders). Draai daarna `pnpm test`.
