# Prototype van De Luisterpost

Een kaal prototype van het derde spel: drie tot vijf spelers, grijze vlakken, geen
verhaal. Het staat op een verborgen pagina (`noindex`, nergens gelinkt) en beantwoordt
twee vragen:

1. Is stil zijn spannend?
2. Komt een lichtsein op elk toestel op tijd aan?

## Verloop

De lamp oefenen, even praten, de eerste klik (30 seconden stil), afspreken, de vrije
deur (stil, met elke minuut 15 seconden praten) en een terugblik. Een run duurt ongeveer
5 minuten. De vrije deur is elke sessie anders, dus je kan het vaker spelen.

## Testen op echte toestellen

1. **Rules live zetten.** Kan zonder te mergen: Actions > "Firebase rules deployen" >
   Run workflow, en kies deze branch. De bestaande regels wijzigen niet, er komt alleen
   `luisterpost` bij. Een latere push naar `main` die de rules wijzigt, zet de rules van
   `main` live; draai de workflow dan opnieuw.
2. **Starten.** `pnpm dev --host` toont een adres zoals `http://192.168.0.12:5173`.
3. **Sessie maken.** Open `/experiences/luisterpost/host.html` op dat adres, log in met je
   host-account en kies het aantal spelers.
4. **Spelen.** Open de link op elk toestel. Lokaal moeten ze op dezelfde wifi zitten.
   Test ook eens met iemand op 4G; dat kan pas als de branch gemerged is.

De hostpagina toont live per post: aantal reeksen, onleesbare reeksen, vertraging en het
oordeel van de speler. Later opnieuw bekijken kan met `host.html?sessie=CODE`.

## Wanneer is het geslaagd

| Vraag     | Goed genoeg                                  | Anders                                      |
| --------- | -------------------------------------------- | ------------------------------------------- |
| Spannend  | de meesten kiezen "Spannend", niemand "Saai" | stilte korter maken of het idee herbekijken |
| Op tijd   | meestal onder 300 ms, traagste onder 1000 ms | tempo van de lamp vertragen                 |
| Duidelijk | minder dan 1 op 5 reeksen onleesbaar         | seinkaart of drempel kort/lang aanpassen    |
| Haalbaar  | de deur lukt binnen drie pogingen            | extra tijd om af te spreken                 |

Dit zijn richtwaarden om mee te beginnen, geen gemeten normen.

## Techniek

- `luisterpost-regels.ts`: spelregels zonder Firebase of DOM.
- `luisterpost-lamp.ts`: zenden en ontvangen. Het toestel van de zender bepaalt of een
  flits kort of lang was, dus een trage verbinding kan ze niet verwisselen.
- `luisterpost-sessie.ts`: alles onder `sessions/<code>/luisterpost`.
- Geen toestel is de baas: elk toestel probeert de volgende fase te starten, en een
  transactie laat er één door. Herladen of een post overnemen kan dus altijd.
