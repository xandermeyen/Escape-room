# Ontwerpkeuzes

Waarom het spel technisch in elkaar zit zoals het zit. Beslissingen met grote gevolgen staan
apart in [adr/](adr/001-meertaligheid.md).

**Gehashte antwoorden.** De antwoordcontrole bevat geen antwoorden, alleen SHA-256-hashes.
De oplossing voor het tijd-voorbij-scherm staat gecodeerd in de bundel en verschijnt enkel als de sessie gesloten is.

**Normalisatie vóór het hashen.** Spelers typen "maandag en woensdag", "Ma, Wo" of
"woensdag maandag". Een normalisatiestap per puzzel maakt daar één vaste vorm van (dagen in
weekvolgorde, "drie weken" wordt 3, "9u20" en "09.20" worden 09:20), en pas die vorm wordt gehasht. Zo is de controle soepel zonder
leesbaar antwoord in de controle. Eén typfout in een naam mag ook: de varianten van de invoer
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
niet zomaar elk account met een wachtwoord. Zie [beveiliging.md](beveiliging.md).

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

**Kamer 14 start pas met twee.** Elke speler heeft sloten die alleen de ander kan openen. Twee
spelers die elk apart boekten, bleven daardoor allebei steken op 2 van de 7 puzzels, terwijl
ze dachten samen te spelen. Na de rolkeuze komt daarom een wachtscherm: de link om door te
sturen, en een veld om over te stappen naar de sessie van de ander. De klok start pas als
beide rollen gekozen zijn en iemand op start klikt. We tonen niet of iemand nog online is,
want een gsm die even naar WhatsApp wisselt, lijkt dan weg.

**FAQ-schema uit de zichtbare FAQ.** Een kleine Vite-plugin (`scripts/vite-faq-schema.ts`)
maakt het FAQPage-schema bij de build uit de zichtbare vragen. Schema en tekst kunnen zo
nooit uit elkaar lopen, en een handgeschreven schema laat de build falen.

**Toegankelijkheid.** Tabs, kamerzones, rolkaarten, de typemachine en de stadsplannen werken
met het toetsenbord (Tab, Enter/spatie, pijltjes, Escape). Kleuren halen minstens 4,5:1
contrast. Klikdoelen op gsm zijn minstens 44 px.
