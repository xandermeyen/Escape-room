# De Luisterpost

Het derde spel: drie tot vijf spelers, elk in een ander huis langs het spoor. Klikt de
lijn, dan praat niemand meer en gaat elke boodschap met een lamp van buur naar buur.

De oplossingen staan bewust niet in dit bestand. Ze staan in het conceptdocument, en als
laatste hintstap in `luisterpost-hints.ts`.

## Live zetten, in deze volgorde

1. **CI groen** op de branch, ook "Database rules".
2. **Rules.** Actions > "Firebase rules deployen" > Run workflow op deze branch. Een push
   naar `main` doet dat daarna vanzelf.
3. **Make.** Zet de derde tak in het scenario (zie [make-scenario.md](make-scenario.md)).
   Zonder die tak krijgt elke boeking een foutmelding.
4. **Zelf spelen.** Maak in `/experiences/luisterpost/host-panel.html` een sessie en speel
   ze eens met een echte groep. Lokaal kan dat met `pnpm dev --host`, iedereen op dezelfde wifi.
5. **Mergen naar `main`.** De pagina staat dan op de homepage en in de sitemap.

## Hoe het werkt

- Alles staat op één pagina (`experiences/luisterpost/index.html`). De groep zit samen in
  een fase (0 tot 18, zie `FASE` in `luisterpost-regels.ts`).
- Geen toestel is de baas. Elk toestel probeert de volgende fase te starten zodra ze klaar
  is, en een transactie laat er één door. Herladen, een ander toestel nemen of een post
  overnemen (knop Hulp) kan dus altijd.
- Met drie bemant de pastorie ook het seinhuis, met een tabblad per post. Met vijf komt de
  molen erbij. Het aantal is in de lobby nog aan te passen.
- De vrije uitgang van P3 volgt uit de sessiecode en is dus telkens anders.
- Een fout antwoord zegt waar het misgaat en kost 15 seconden.

| Bestand                   | Wat                                                     |
| ------------------------- | ------------------------------------------------------- |
| `luisterpost.ts`          | Lobby, scènes en de lus die de groep vooruit brengt     |
| `luisterpost-regels.ts`   | Spelregels, zonder scherm of database                   |
| `luisterpost-inhoud.ts`   | Alles wat er in de kamers ligt, per scène en post       |
| `luisterpost-puzzels.ts`  | Wat je invult of kiest                                  |
| `luisterpost-stilte.ts`   | Het scherm met de lamp                                  |
| `luisterpost-draad.ts`    | De laatste stilte                                       |
| `luisterpost-antwoord.ts` | Antwoordcontrole met hashes uit `luisterpost-config.ts` |
| `luisterpost-hints.ts`    | Drie hints per puzzel                                   |
| `luisterpost-slot.ts`     | De ontknoping en de vijf eindes                         |
| `luisterpost-geluid.ts`   | Effecten, sfeer, stemmen en ondertitels                 |

## Bijsturen na de eerste groepen

Het host-paneel toont tijd, fouten en hints per puzzel. Het kaartje "De stiltes en het
einde" toont waar groepen stoppen, hoeveel lichtreeksen onleesbaar waren en of ze snapten
waarom het lek het deed.

| Wat je ziet                        | Waar je het aanpast                                     |
| ---------------------------------- | ------------------------------------------------------- |
| Een puzzel duurt te lang           | tekst of hint in `luisterpost-inhoud.ts` en `-hints.ts` |
| Meer dan 1 op 5 reeksen onleesbaar | `LANG_VANAF_MS` en `SLUIT_NA_MS`                        |
| Een stilte is te zwaar             | `ZWIJG_MS` korter of `PRAAT_MS` langer                  |
| De draad is te moeilijk            | `RONDE_MS` langer                                       |
| Groepen halen de klok niet         | `SPEELTIJD_MS`                                          |

Pas je iets aan dat de speeltijd verandert, voeg dan een regel toe aan
`LUISTERPOST_VERSIES`, zodat het host-paneel voor en na uit elkaar houdt.

## Geluid

Klikken, kloppen en stempels maakt de browser zelf. De opnames staan in
`public/audio/luisterpost` en komen uit ElevenLabs, flow "De Luisterpost audio".

- `sfeer/`: `nacht`, `draad`, `trein`, `laarzen`, `deur`
- `stemmen/nl/`: `begin`, `bezoek`, `fons`, `controle`, `lokaas`, `niets`, `waarom`, `bel`
- Tante Wies is de stem Cristina (`okbmjAK8NioUeD7rgItA`), Godelieve is Elke
  (`7hSjFLTqJTvdLPxYg8Mj`), allebei met `eleven_v4`.

De tekst staat in `STEMMEN`. Wijzig je een zin, maak dan ook de opname opnieuw. Ontbreekt een
bestand, dan toont het spel enkel de ondertitel.

## Nog na te kijken

- Welke verboden er in november 1917 in de streek van Mechelen golden (kranten, duiven,
  landkaarten, verrekijkers). In het spel zijn dat nu spelelementen.
- Een Engelse versie bestaat nog niet. De teksten staan daarvoor al bij elkaar.
