/**
 * Engelse teksten van de D.U.A.-game. Zelfde vorm als nl.ts (TypeScript bewaakt dat).
 * Wordt pas geladen als een sessie Engels is (dua-tekst.ts).
 */
import type { DuaTeksten } from './nl.ts';

export const en: DuaTeksten = {
  kop: {
    sysCase: 'D.U.A. · File 1934/RR · Session {sessie}',
    eindCase: 'D.U.A. · final report · Session {sessie}',
    rol: {
      schrijver: 'The Writer',
      loper: 'The Runner',
      archivaris: 'The Archivist',
      restaurateur: 'The Restorer',
    },
  },

  ui: {
    tienMinuten: '10 minutes left. The line between 1934 and 2034 is getting weaker.',
    straf: 'The police nearly stepped in. You went into hiding: 5 MINUTES lost.',
    andereAfwezig:
      'Nobody has arrived in {era} yet. Send your teammate the session code {sessie} and call each other. The clock only starts after the handshake.',
    andereApart:
      'Does your teammate see a message like this too? Then you are each in a different session. Agree who opens the other one’s link. The other just keeps waiting.',
    kopieerLink: 'Copy the link',
    stuurWhatsapp: 'Send via WhatsApp',
    stukOpen: 'Look again',
    stukDicht: 'Fold away',
    geluidAan: '♪ on',
    geluidUit: '♪ off',
    insigne: 'Badge found: {naam}',
    insignes: {
      'door-u-aangesteld': 'Duly Appointed',
      'anno-verwisseld': 'Eras Swapped',
      'de-dertiende-brief': 'The Thirteenth Letter',
      'het-lam-waakt': 'The Lamb Keeps Watch',
      'groeten-uit-geel': 'Greetings from Geel',
    },
    telefoon:
      'A crackling voice: "The Judges do not travel. They have been looking down on you for years."',
  },

  plekken: {
    kast: 'Cupboard',
    bureau: 'Desk',
    vensterbank: 'Windowsill',
    schouw: 'Fireplace',
    boekenrek: 'Bookshelf',
    vloerplank: 'Loose floorboard',
    sintbaafs: "St Bavo's Cathedral",
    belfort: 'Belfry',
    station: "St Peter's Station",
    gravensteen: 'Gravensteen',
    leie: 'The Leie',
  },

  s1934: {
    zegelGezet:
      'The seal is set. Ask 2034 what just appeared on their side. The handshake is only complete once they confirm it.',
    hamerStatus: 'Letter XII can only be typed once the machine is repaired.',
    hamerHersteld: 'Mechanism repaired. The machine is waiting for the Writer.',
    machineWeer: 'The typewriter works again.',
    wachtOpBevestiging:
      'Wait until 2034 confirms they see the seal (practice round ⓪). Only then does the machine work.',
    eerstHanddruk:
      'Do the handshake first (practice round ⓪): that is how you learn how time works.',
    vak: 'slot {nr}',
    hamerLabel: 'Type bar {letter} in slot {nr}',
    machineStuk: 'The typewriter is broken. Repair the type bars first.',
    briefVerstuurd: 'Carbon copy sent. In 2034 there is now a letter in the archive.',
    nogLetters: '{aantal} letters left to choose.',
    allesGekozen: '{Aantal} letters chosen. Strike when you are sure.',
    eerstMachine: 'Repair the machine first.',
    precies: '{Aantal} letters. No more, no less.',
    doorslagGemaakt: 'Carbon copy made. 2034 can now find the letter in their archive.',
    doorslagFout:
      'The carbon copy spells "{woord}". That is not what the Runner asked for. Take a new sheet and check the code with 2034 again.',
    briefGelezen: '2034 has already read the letter. A new sheet is no longer needed.',
    eerstBrief: 'The letter first (P1): without a promise on paper, a locker makes no sense.',
    alInKluis: 'The panel is already in locker {nummer}.',
    tweeCijfers: 'Two digits.',
    kluisFout:
      'That number does not match the promise in the letter. How many letters did the bishop really get in his hands?',
    betrapt: '⚠ The platform guard saw you fiddling with the lockers. Suspicion +15%',
    betraptStatus: 'Caught. Wait until he is really out of sight (at the far right of his round).',
    gedeponeerd: 'Panel deposited in locker {nummer}. The ticket travels to 2034, half illegible.',
    kluisStatus: 'Panel deposited in locker {nummer}. Now it is up to 2034.',
    kamerStatus: 'Find the key first.',
    alVerstopt: 'The folder is already hidden ({plek}). Now it is up to 2034.',
    sleutelGevonden:
      'The key, in the late sunlight. Now choose the hiding place for the folder. Choose well: one chance.',
    niets: 'Nothing. The seconds are ticking. "Where the light falls..."',
    geenBergplaats: 'That is where the key was. Not a hiding place.',
    kamerVerzegeld: 'The study is sealed in time. 2034 can search now.',
    pinVerloren:
      '2034 found the place, but nothing survived there. Choose a place that survives the century.',
    mapjeVerstopt: 'Folder hidden: {plek}. Now we wait a hundred years.',
    nieuweRonde: 'Find the key first. "Where the light falls."',
    inBeslag:
      '2034 found the folder in a place the police searched: it was seized. Go back inside and choose a safer place.',
    politie: '⚠ The police are at the door. Get out, without hiding anything. Suspicion +10%',
    keuzeGemaakt: 'The choice is made. Ask 2034 to search.',
    nogNiet: 'Not yet. First the folder (P4) has to make it safely through the century.',
    paneelVerstopt: 'The panel is hidden. Speak of it to no one. Except in riddles.',
    pinStatus: 'The panel is hidden. 2034 must point to the same place, without you naming it.',
    meerWoorden: 'A letter that has to survive a hundred years deserves more words.',
    plekGevonden: '2034 has found the place. Write the fourteenth letter.',
  },

  s2034: {
    zegelTekst: 'Suddenly, on the yellowed sheet, a hundred years old and yet crisp:',
    handdruk:
      'The handshake is complete. That is how this game works: what 1934 does, you find. Get to work.',
    nogNiets: 'Nothing here yet. In 1934 the letter has not been typed…',
    geenDoorslag: 'There is no carbon copy yet. 1934 has to type first.',
    woordBijna: 'You are very close. Look at the struck letters one by one.',
    woordFout: 'That is not what it says. Look more closely at the struck letters.',
    p1Opgelost: 'P1 solved: the letters point to a LOCKER. P2 and P3 are open.',
    doorslagFout:
      'The carbon copy spells "{woord}". That is not the word from the Runner\'s note. Check the code together on the code card (RR-12); 1934 takes a new sheet.',
    geenTicket: 'Exhibit 7 (locker ticket) has not been found yet.',
    ticket: 'BRUSSELS NORTH STATION · LUGGAGE LOCKER No.',
    ticketUitleg:
      'The second digit has faded. 1934 chose this number, and you worked it out together.',
    p2Opgelost: 'P2 solved: the locker swings open. John the Baptist, unharmed.',
    slotWeigert: 'The lock refuses. Wrong locker.',
    eerstP1: 'P1 first: without the letter, nobody knows what to look for.',
    p3Opgelost: 'P3 solved: sacristy, ambulatory, Vijd Chapel, side door. The neighbour lied.',
    routeFout:
      'That route is not right. Put every line from 1934 next to the floor plan. And which witness cannot possibly have seen that?',
    nietsVerstopt: '1934 has not hidden anything yet. Literally nothing to find.',
    nietsOnderStof: 'Nothing under the dust. Ask 1934 where they left it.',
    inBeslag:
      'The report did not lie: this is where the police searched in December 1934. The folder was seized back then. 1934 has to try again, in a safer place. Suspicion +15%',
    p4Opgelost:
      'P4 solved: the folder survived the search. Carbon copies of thirteen letters and one last note.',
    nogNietVerstopt: '1934 has not hidden the panel yet. There is nothing to find.',
    nietHier: 'Not here. Ask 1934 better questions, without letting them give the place away.',
    verloren:
      'You found the place, but nothing survived there. Put the conditions from 1934 next to the record cards again. 1934 has to choose a better place. Suspicion +15%',
    gevonden: 'Found. A hundred years later, exactly where it was meant to be. In plain sight.',
    briefVervaagd:
      'The ink on the letter from the box has faded so badly that only the name D.U.A. can still be read. 1934 is writing it right now. The clock has stopped.',
    briefTerug:
      'The ink is coming back. This is the letter from the box, and 1934 has just written it:',
    briefTraag: '1934 is still writing. One sentence can already be read:',
    briefZin: 'You were the voice on the line. Without you there would have been no D.U.A.',
    meerZinnen: 'A conclusion from Bureau X takes at least a few sentences.',
    verbinding: 'Connection error. Please try again.',
    verslagOpgedoken:
      '1934 is in the study. The search report has just turned up in the police archive.',
    codekaart: 'Document RR-12 found: the code card of D.U.A.',
    geenCodekaart: 'No code card with this document: it belongs with letter XII.',
    geenStuk: 'No document found under that number.',
  },

  bijna: {
    route: 'The right places, but not in the right order. Ask 1934 in which order they saw it.',
    kluis:
      'You are one off. Go through the letters together, one by one: which arrived, which did not?',
  },

  hints: {
    'hint-p1a': [
      '» What you are missing is in 2034. For the type bars: ask for their restoration report on the typewriter. For the note that comes next: read them the numbers, because their archive has a copy of the code card.',
      '» Each number is a row and a column on the code card: first the row, then the column. Let 2034 look up the letters. The word fits your next task (②).',
      '» The type bars, from slot 1 to 6: T, K, S, U, N, R. The word is LOCKER: click L, O, C, K, E and R in reading order and send.',
    ],
    'hint-p2a': [
      '» Your post book says what was sent, not what arrived. 2034 has the inventory of the diocese.',
      '» Put the post book and the inventory side by side and go through them line by line. What the diocese never received does not count. Neither does letter XIII.',
      '» Two of the twelve letters never arrived: VIII and X. So the diocese counts ten, and the locker is one more. Wait to deposit until the guard is all the way to the right.',
    ],
    'hint-p4a': [
      '» "Where the light falls." Where does light come into a room?',
      '» The key is on the windowsill. After that, do NOT hide the folder where the police will search; 2034 has the report.',
      '» The key lies where the sunlight comes in. Hide the folder in a place that is not in the search report of 2034.',
    ],
    'hint-p5a': [
      '» You have conditions, 2034 has the history of each building. Read them to each other.',
      '» Go through the buildings one by one. Where was the floor opened? Where does it shake? Three of the four drop out.',
      '» The floor was opened in the Gravensteen and in the station. The Belfry holds the carillon. One building is left: that is where it all began, in April 1934.',
    ],
    'hint-p1': [
      '» 1934 is stuck with a broken typewriter and a note in code. You have the restoration report, and the archive has the code card. Tell them what you see.',
      '» Search RR-12 in the archive finder (12 is the number of the letter). Let 1934 read out the numbers and look up each letter: first the row, then the column.',
      '» The word is LOCKER. As soon as 1934 strikes those six letters harder and sends, you will read it here on the carbon copy. If it says something else, 1934 takes a new sheet.',
    ],
    'hint-p2': [
      '» Two lines in the inventory cannot be read. 1934 knows what happened to those letters.',
      '» Read out to 1934 which letters certainly arrived, and ask about V and VIII. Watch out for X: 1934 thinks it simply arrived.',
      '» V was handed in at the gate and counts. VIII and X never arrived. So the diocese counts ten, and the locker is one more. Turn to each digit and confirm it separately.',
    ],
    'hint-p3': [
      '» 1934 wrote down four things, each with a time. For each line, find the place on the floor plan that fits. Look at the windows and doors in the key.',
      '» Two places have a barred window, but the sexton rules one of them out. And the neighbour saw everything clearly by a full moon: ask 1934 how dark it was.',
      '» The neighbour is lying, so the west portal drops out. The route: the barred window of the sacristy, the curve of the ambulatory, the altarpiece in the Vijd Chapel, and the small side door. Enter the numbers in that order.',
    ],
    'hint-p4b': [
      '» As soon as 1934 is inside, you get the search report. Wherever the police searched, the folder is not (or no longer) there.',
      '» Ask 1934 straight out where they left the folder. Talking is allowed, this is no secret.',
      '» Click the same place 1934 chose. If 1934 chose a place from the search report, the folder is gone and 1934 has to go back inside.',
    ],
    'hint-p5': [
      '» The record cards do not say which place is right. Ask 1934 what a hiding place has to meet.',
      '» Put every condition next to every card. Digging or breaking up is bad for a floor, bells make a tower shake.',
      '» The Gravensteen, the station and the Belfry drop out. Click the building that is left: the place where it all began.',
    ],
  },

  hulp: {
    stem1934: 'A voice from the box',
    notitie2034: 'Bureau X note',
    inactief: {
      '1934': {
        p0: 'Press the seal. Nothing more needs to happen. Then ask 2034 what they see.',
        p1: "The slots only have a number and the Runner's note is in code. What you are missing is in 2034: their restoration report and the code card in their archive.",
        p2: 'Your post book says what was sent. What reached the diocese, 2034 knows.',
        p3: 'Your notebook has no names of rooms, but the floor plan in 2034 does. Read out what you saw and heard, line by line.',
        p4: 'Go inside and keep talking. Once you are in the room, 2034 will find out where the police searched in December.',
        p5: 'Read the three conditions to 2034 and ask what happened to each building. Do not name the place itself.',
      },
      '2034': {
        p0: 'The sheet stays blank as long as 1934 does nothing. Ask them to press the seal.',
        p1: '1934 is stuck with a broken typewriter and a note in code. You have the restoration report, and the code card is in the archive with letter XII.',
        p2: 'Two lines in the inventory cannot be read. Ask 1934 what happened to those letters, and tell them which one never arrived.',
        p3: '1934 only saw windows and only heard doors. Find where that fits on the floor plan, and ask how dark it was that night.',
        p4: 'Where did 1934 leave the folder? Just ask. If it is in a place from the search report, tell them.',
        p5: 'Ask 1934 for the three conditions and put them next to the record cards. Three buildings drop out.',
      },
    },
    nieuw: 'The line crackles',
    gevondenTitel: 'Found',
    gevonden1934: 'Now write the fourteenth letter. 2034 is waiting for it.',
    gevonden2034: '1934 is now writing the last letter. Stay on the line.',
    p4_1934: 'The folder survived the search. Now choose the hiding place on the city map (⑤).',
    p4_2034:
      'The city map is open (⑤). 1934 chooses the place; you find it without them naming it.',
    werkkamer1934: 'The study in Wetteren is open (④). Tell 2034 you are going in.',
    werkkamer2034:
      'The museum study is open (④). 1934 still has to hide the folder there: stay on the line.',
    goedBezig: 'Well done',
    nogRoute: 'Just the route (③) to go, then the study opens (④).',
    nogKluis: 'Just the locker (②) to go, then the study opens (④).',
    p1_1934:
      '2034 read the letter. Two things are open now: the locker at North Station (②) and the route of the carriers (③).',
    p1_2034:
      'Now open: the letters and the luggage locker (②) and the witnesses (③). 1934 has the other half of both.',
    handdrukTitel: 'The handshake worked',
    p0_1934:
      'Now repair the typewriter and type letter XII (①). What you do not know, 2034 knows. The clock is running: you have 60 minutes.',
    p0_2034:
      '1934 now has to repair the typewriter and type letter XII (①). What they need for that is with you: the restoration report and the code card in the archive. The clock is running: you have 60 minutes.',
    html: `
  <h2 id="hulp-titel">Need help?</h2>
  <h3>How The Master Heist works</h3>
  <ul>
    <li>You play in two eras. 1934 does things, 2034 finds what is left of them a hundred years later.</li>
    <li>Call or video call and say out loud what you do and see. What 1934 ruins, 2034 only notices later.</li>
    <li>Two of you? One era each. With three, one player takes an era alone. The role is a label: whoever is in the same era sees the same file.</li>
    <li>The suspicion meter rises when you take risks. At 100% you go into hiding and lose 5 minutes.</li>
  </ul>
  <h3>Stuck?</h3>
  <ul>
    <li>Each puzzle has an <strong>Ask for a hint</strong> button. The hints go further step by step.</li>
    <li>Ask the other side: the other era often has the missing piece.</li>
    <li>"You are very close" means: almost, talk it over a bit more.</li>
  </ul>
  <h3>Technical problem?</h3>
  <p>Reload the page: your progress is saved. If that does not help, email
    <a href="mailto:info@bureau-x.be?subject=Help%20with%20The%20Master%20Heist">info@bureau-x.be</a>
    with your session code.</p>
`,
  },

  lobby: {
    rol: {
      schrijver: 'The Writer (1934)',
      loper: 'The Runner (1934)',
      archivaris: 'The Archivist (2034)',
      restaurateur: 'The Restorer (2034)',
    },
    vol: 'All places in this session are already taken.',
    houdVrij: 'Keep this place free: there must be at least one player in {era}.',
  },

  einde: {
    nogBezig: 'The other side is still busy. You can read on in the meantime and leave a review.',
    wacht1934: 'Waiting for 1934: the fourteenth letter has not been sealed yet…',
    wacht2034: '2034 is reading the letter and writing the report…',
    samen: 'The letter from 1934 and the report from 2034 lie side by side.',
    kop: 'You were D.U.A.',
    uitleg:
      '1934 wrote the letters and hid the panel. 2034 knew where the police would search and which place would survive the century. Neither could have done it alone.',
    resttijd: 'Time left',
    hints: 'Hints used',
    verdenking: 'Final suspicion',
    insignes: 'Badges',
    deelMetTijd:
      'We cracked The Master Heist with {tijd} to spare and {badges}/{totaal} badges 🕰️ Free online escape room about The Just Judges: {url}',
    deel: 'We cracked The Master Heist 🕰️ Free online escape room about The Just Judges: {url}',
    url: 'https://bureau-x.be/en/dua/',
  },
};
