/**
 * Engelse vertaling van de publieke pagina's. De sleutels staan als data-i18n
 * in de Nederlandse HTML. Waarden zijn HTML (inline opmaak blijft behouden).
 * Na een aanpassing: pnpm i18n:bevestig (zie scripts/i18n-paginas.ts).
 */
import type { PaginaWoordenboek } from '../../scripts/i18n-paginas.ts';

const NL_SPEL = 'nl';

const en: PaginaWoordenboek = {
  // ── Home ────────────────────────────────────────────────
  'home.head.title': 'Free online escape rooms based on real Belgian mysteries | Bureau X',
  'home.head.description@content':
    'Bureau X makes online escape rooms based on real places, traditions and stories. Play Kamer 14 (2 players), The Master Heist (2 to 4 players) or De Luisterpost (3 to 5 players) for free, from home in your browser.',
  'home.head.og-title@content': 'Bureau X - Online escape rooms',
  'home.head.og-image@content': 'https://bureau-x.be/assets/img/bureau-x-preview-en.jpg',
  'home.head.og-description@content':
    'Online escape rooms based on real Belgian places and stories. Free to play, from home.',
  'home.jsonld.organization': {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': 'https://bureau-x.be/#organisatie',
    name: 'Bureau X',
    url: 'https://bureau-x.be/',
    logo: 'https://bureau-x.be/assets/img/favicon-192x192.png',
    description: 'Bureau X makes online escape rooms based on real places, traditions and stories.',
    email: 'info@bureau-x.be',
    areaServed: { '@type': 'Country', name: 'Belgium' },
    knowsLanguage: ['nl', 'en'],
    sameAs: ['https://escapetalk.nl/games/bureau-x/'],
  },
  'home.jsonld.website': {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': 'https://bureau-x.be/en/#website',
    name: 'Bureau X',
    url: 'https://bureau-x.be/en/',
    inLanguage: 'en',
    publisher: { '@id': 'https://bureau-x.be/#organisatie' },
  },
  'home.nav.dossiers': 'Case files',
  'home.nav.hoe': 'How it works',
  'home.nav.wie': 'Who makes this?',
  'home.nav.speel': 'Play for free',
  'home.navReviews.a': 'Reviews',
  'home.navbar.nav-toggle@aria-label': 'Menu',
  'home.hero.hero-eyebrow': 'Free online escape rooms',
  'home.hero.hero-title': 'Real mysteries.<br><em>You solve them.</em>',
  'home.hero.sub':
    'Online escape rooms built around real Belgian places and stories. Everyone plays on their own screen, together on a call. Free, no account needed. The Master Heist is in English and Dutch, Kamer 14 in Dutch.',
  'home.hero.speel': 'Play for free',
  'home.hero.wie': 'Who makes this?',
  'home.hero.foto-dua@alt':
    'The Master Heist: the screen of the 1934 team, with the sabotaged typewriter',
  'home.hero.foto-dua': 'The Master Heist · Ghent, 1934',
  'home.hero.foto-k14@alt': 'Kamer 14: the desk of care worker An at the OPZ in Geel',
  'home.hero.foto-k14': 'Kamer 14 · Geel',
  'home.hero.stempel': 'Free',
  'home.dossiers.label': 'The filing cabinet',
  'home.dossiers.heading': 'Three case files are open.',
  'home.dossiers.sub':
    'Each case is built around a real place. Each of you plays a different side of the story.',
  'home.dossiers.k14-tab': 'Case 14 · Geel',
  'home.dossiers.k14-beeld@alt':
    'Kamer 14, player A: An’s desk at the OPZ in Geel, with a computer, a pinboard and a phone',
  'home.dossiers.k14-gsm@alt': 'Kamer 14, player B on a phone: Lena’s room',
  'home.dossiers.k14-stempel': 'Unsolved',
  'home.dossiers.k14-desc':
    'On the morning of Tuesday 6 May, Lena Bogaert vanishes from her room at her host family in Geel. No note, no explanation. One of you sits at her care worker’s desk, the other stands in her room. Together you find out where she went. <strong>The game is in Dutch.</strong>',
  'home.dossiers.k14-spelers': '2 players',
  'home.dossiers.k14-duur': '25 to 45 minutes',
  'home.dossiers.k14-niveau': 'Difficulty: medium',
  'home.dossiers.k14-leeftijd': 'Ages 14 and up',
  'home.dossiers.start': 'Open this case',
  'home.dossiers.k14-meer': 'More about Kamer 14',
  'home.dossiers.dua-tab': 'Case 1934/RR · Ghent',
  'home.dossiers.dua-1934@alt':
    'The Master Heist, team 1934: the tasks of The Writer, with the sabotaged typewriter',
  'home.dossiers.dua-2034@alt':
    'The Master Heist, team 2034: the Bureau X archive with the restoration report',
  'home.dossiers.dua-titel': 'The Master Heist <small>Codename D.U.A.</small>',
  'home.dossiers.dua-stempel': 'Unsolved since 1934',
  'home.dossiers.dua-desc':
    'In 1934 you stole Belgium’s most famous painting, and now you have to hide it. Your fellow player is looking for it a hundred years later. You each see something different, and you can only win together. Based on the real theft of <em>The Just Judges</em>. <strong>Play in English or Dutch.</strong>',
  'home.dossiers.dua-spelers': 'Best with 2, up to 4',
  'home.dossiers.dua-duur': '30 to 60 minutes',
  'home.dossiers.dua-niveau': 'Difficulty: beginner',
  'home.dossiers.dua-leeftijd': 'Ages 12 and up',
  'home.dossiers.start-2': 'Open this case',
  'home.dossiers.dua-meer': 'More about The Master Heist',
  'home.hoe.label': 'How it works',
  'home.hoe.heading': 'Get started in three steps',
  'home.hoe.stap1-titel': 'Choose a case',
  'home.hoe.stap1':
    'Enter your email address. You immediately get one game link for the whole team.',
  'home.hoe.stap2-titel': 'Open your link',
  'home.hoe.stap2':
    'Send the link to your fellow players and agree on a time. Everyone opens it on their own screen and picks a role. No download, no account.',
  'home.hoe.stap3-titel': 'Call and solve it',
  'home.hoe.stap3':
    'Call or video call and tell each other what you see. Stuck? The hints help you step by step.',
  'home.wie.foto@alt': 'Xander, the maker of Bureau X',
  'home.wie.label': 'Who makes this?',
  'home.wie.heading': 'I’m Xander.',
  'home.wie.tekst':
    'I study programming and make Bureau X in my free time. I love stories that really happened and puzzles you can only solve together. It’s a hobby project, not a business. That’s why it’s free, and it will stay that way.',
  'home.wie.mail':
    'Questions or ideas? Email <a href="mailto:info@bureau-x.be">info@bureau-x.be</a>.',
  'home.reviews.label': 'What players say',
  'home.reviews.heading': 'Played. Rated.',
  'home.reviews.reviews-note':
    'Played it yourself? You can leave a review on the final screen of your session. Every review is checked for spam and offensive language, not for its score. Reviews are shown in the language they were written in.',
  'home.faq.label': 'Questions',
  'home.faq.heading': 'What you want to know',
  'home.faq.gratis-v': 'Is Bureau X really free? <span class="faq-arrow">▾</span>',
  'home.faq.gratis-a':
    'Yes. No subscription, no account, no in-game purchases. Bureau X is a hobby project, not a business, so there is no business model behind it.',
  'home.faq.duur-v': 'How long does a session take? <span class="faq-arrow">▾</span>',
  'home.dossiers.lp-tab': 'Case 1917 · Hombeek',
  'home.dossiers.lp-beeld@alt':
    'De Luisterpost: the wool shop, with shelves full of wool and someone knocking on the door',
  'home.dossiers.lp-gsm@alt':
    'De Luisterpost on a phone: a silence, with the neighbours’ windows and a lamp',
  'home.dossiers.lp-stempel': 'New',
  'home.dossiers.lp-desc':
    'Belgium, 1917. You count German trains, each from a different house along the railway. If the line clicks, someone is listening in. Then nobody says another word, and every message travels by light from window to window.',
  'home.dossiers.lp-spelers': '3 to 5 players',
  'home.dossiers.lp-duur': 'About an hour · in Dutch',
  'home.dossiers.lp-niveau': 'Difficulty: advanced',
  'home.dossiers.lp-leeftijd': 'Ages 14 and up',
  'home.dossiers.start-3': 'Start this case',
  'home.dossiers.lp-meer': 'More about De Luisterpost',
  'home.faq.duur-a':
    'Allow 25 to 45 minutes for Kamer 14 and 30 to 60 minutes for The Master Heist. In both games you have one hour at most. De Luisterpost takes about an hour, and there you get 75 minutes.',
  'home.faq.spelers-v': 'How many players do I need? <span class="faq-arrow">▾</span>',
  'home.faq.spelers-a':
    'Kamer 14 is made for exactly 2 players. The Master Heist is also best with 2: one in 1934, one in 2034. Up to 4 can play, then you share an era. De Luisterpost needs 3 to 5 of you.',
  'home.faq.vast-v': 'What if we get stuck? <span class="faq-arrow">▾</span>',
  'home.faq.vast-a':
    'You can ask for hints at every puzzle. They go one step further each time, from a nudge in the right direction to almost the answer.',
  'home.faq.niveau-v': 'How hard is it, and from what age? <span class="faq-arrow">▾</span>',
  'home.faq.niveau-a':
    'The Master Heist is a good first escape room: it starts with a practice round and suits ages 12 and up. Kamer 14 is a bit harder. You compare documents and work with times and amounts. Because of the theme, a missing woman in psychiatric family foster care, we recommend it from age 14. De Luisterpost is the hardest of the three, also from age 14.',
  'home.faq.nodig-v':
    'What do I need, and does it work on a phone? <span class="faq-arrow">▾</span>',
  'home.faq.nodig-a':
    'A browser on your phone, tablet or computer, and a way to call your fellow players. The documents are easier to read on a bigger screen. Turn your sound on: there are voices and sound effects. The Master Heist is available in English; Kamer 14 and De Luisterpost are in Dutch.',
  'home.faq.plek-v': 'Do we need to be in the same place? <span class="faq-arrow">▾</span>',
  'home.faq.plek-a':
    'No. Everyone plays on their own screen, wherever they are. So you can easily play together with friends or family who live further away.',
  'home.faq.mail-v': 'Why do you ask for an email address? <span class="faq-arrow">▾</span>',
  'home.faq.mail-a':
    'So we can also email you the game link and you do not lose it. One address is enough: you send the link to your fellow players yourself. You can read more in our <a href="/privacy.html">privacy policy</a>.',
  'home.faq.echt-v': 'Are the stories real? <span class="faq-arrow">▾</span>',
  'home.faq.echt-a':
    'The settings are. Kamer 14 takes place within Geel’s real family foster care system, run by the psychiatric centre OPZ Geel, but Lena Bogaert and her disappearance are fictional. The Master Heist revolves around the real 1934 theft of The Just Judges from St Bavo’s Cathedral, still unsolved today. The 2034 side is made up. For De Luisterpost we looked at the Belgians who counted trains from their homes during the First World War. The post itself and its characters are invented.',
  'home.cta.titel': 'Which case will you open first?',
  'home.cta.btn': 'Play for free',
  'home.cta-section.cta-footnote':
    'Completely free &nbsp;·&nbsp; No account needed &nbsp;·&nbsp; From home',
  'home.footer.footer-tag':
    'Online escape rooms based on real Belgian stories and unsolved mysteries.',
  'home.footer.dua': 'The Master Heist',
  'home.footer.footer-head': 'Experiences',
  'home.footer.footer-head-2': 'Info',
  'home.footer.a': 'Contact',
  'home.footer.a-2': 'Privacy policy',
  'home.footer.a-3': 'Cookie settings',
  'home.footer.span': '© 2026 Bureau X',

  // ── Kamer 14 ────────────────────────────────────────────
  'kamer14.head.title': 'Kamer 14: free online escape room for 2 players (in Dutch)',
  'kamer14.head.description@content':
    'Free online escape room for 2 players, based on Geel’s family foster care tradition (UNESCO-recognised). Each on your own screen, 25 to 45 minutes, from home. The game is in Dutch.',
  'kamer14.head.og-title@content':
    'Kamer 14 - Escape room about Geel’s family foster care tradition | Bureau X',
  'kamer14.head.og-description@content':
    'Based on Geel’s family foster care tradition (UNESCO-recognised since 2023): play Kamer 14, a free online escape room for two.',
  'kamer14.jsonld.product-game': {
    '@context': 'https://schema.org',
    '@type': ['Product', 'Game'],
    '@id': 'https://bureau-x.be/kamer-14/#spel',
    name: 'Kamer 14',
    brand: { '@type': 'Brand', name: 'Bureau X' },
    description:
      'Online escape room for two players about the disappearance of Lena Bogaert, based on the Geel tradition of family foster care. Usually 25 to 45 minutes, 100% online, free. The game is in Dutch.',
    url: 'https://bureau-x.be/en/kamer-14/',
    sameAs: ['https://escapetalk.nl/games/bureau-x/kamer-14/'],
    image: 'https://bureau-x.be/assets/img/kamer-14-preview.jpg',
    category: 'Online escape room',
    inLanguage: NL_SPEL,
    timeRequired: 'PT45M',
    numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 2 },
    publisher: { '@id': 'https://bureau-x.be/#organisatie' },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
      availability: 'https://schema.org/InStock',
      url: 'https://bureau-x.be/en/kamer-14/#boek',
      areaServed: { '@type': 'Country', name: 'Belgium' },
    },
  },
  'kamer14.jsonld.breadcrumblist': {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Bureau X', item: 'https://bureau-x.be/en/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Kamer 14',
        item: 'https://bureau-x.be/en/kamer-14/',
      },
    ],
  },
  'kamer14.navLinks.a': 'Experiences',
  'kamer14.navLinks.a-2': 'The case',
  'kamer14.navLinks.btn-nav': 'Book Kamer 14',
  'kamer14.navbar.nav-toggle@aria-label': 'Menu',
  'kamer14.hero.hero-eyebrow': 'Free online escape room for 2 · in Dutch · OPZ Geel',
  'kamer14.hero.hero-sub':
    'On the morning of Tuesday 6 May, Lena Bogaert is having breakfast as usual with the Martens-Peeters host family in Geel. Less than an hour later her room is empty. No note, no explanation.<br><br> You sit at the desk of her care worker at the OPZ, Geel’s psychiatric centre. Your fellow player stands in Lena’s room. You each see something different, and no lock opens for one of you alone. You really have to talk to each other to understand what happened.<br><br> Kamer 14 (“Room 14”) is based on Geel’s real tradition of family foster care, in which people have lived with ordinary families as full members of the household for seven centuries. Unique in the world, and still going today. <strong>Please note: the game itself is in Dutch.</strong>',
  'kamer14.hero.btn': 'Book a session →',
  'kamer14.hero.btn-2': 'More about the case',
  'kamer14.hero.hero-stamp': '■&nbsp; Status: unsolved',
  'kamer14.hero.hero-filebox-label': 'OPZ Geel &nbsp;·&nbsp; Boarder case file',
  'kamer14.hero.hero-filebox-stamp': 'Unsolved',
  'kamer14.body.feit-waarde': '25 to 45 min',
  'kamer14.body.feit-label': 'Playing time',
  'kamer14.body.feit-waarde-2': '2 players',
  'kamer14.body.feit-label-2': 'Duo',
  'kamer14.body.feit-label-3': 'Online',
  'kamer14.body.feit-waarde-3': 'Free',
  'kamer14.body.feit-label-4': 'Always',
  'kamer14.body.span':
    '<strong>Best played with sound.</strong> Kamer 14 has recorded voices (in Dutch) and sound. Not required: everything is also written out.',
  'kamer14.verhaal.label': 'The case',
  'kamer14.verhaal.heading': 'Two places, one disappearance',
  'kamer14.verhaal.sub':
    'Lena Bogaert has lived as a boarder with the Martens-Peeters host family in Geel for two years. Her care worker at the OPZ and the host family each know part of the story, and not everyone tells everything. The question is simple, the answer is not: <em>where is she, and why did she leave?</em>',
  'kamer14.verhaal.dossier-rol': 'Player A',
  'kamer14.verhaal.dossier-kop': 'An’s desk',
  'kamer14.verhaal.dossier-txt':
    'You sit at the desk of An Vermeersch, Lena’s care worker at OPZ Geel. Her computer, her notepad, Lena’s file and a phone that is about to ring.',
  'kamer14.verhaal.dossier-tag': 'Official · confidential',
  'kamer14.verhaal.dossier-rol-2': 'Player B',
  'kamer14.verhaal.dossier-kop-2': 'Lena’s room',
  'kamer14.verhaal.dossier-txt-2':
    'You stand in her room at the host family. A wardrobe, a pinboard, an old locked phone and a money box that won’t open. What she left behind, and what she hid.',
  'kamer14.verhaal.dossier-tag-2': 'Personal · locked',
  'kamer14.verhaal.sub-2': 'The solution lies in both. Only together will you find it.',
  'kamer14.section.label': 'How it works',
  'kamer14.section.heading': 'From booking to solution',
  'kamer14.section.step-title': 'Book a session',
  'kamer14.section.step-desc':
    'Enter your email address. Free. You immediately get a game link for the two of you.',
  'kamer14.section.step-title-2': 'Split the roles',
  'kamer14.section.step-desc-2':
    'Send the link to your fellow player. Each of you picks a role and plays in your own browser. No download.',
  'kamer14.section.step-title-3': 'Solve it together',
  'kamer14.section.step-desc-3':
    'Call or video call each other and say what you see. What you need to open a lock is often on the other side.',
  'kamer14.echt.label': 'Based on real history',
  'kamer14.echt.heading': 'Family foster care in Geel',
  'kamer14.echt.p':
    '<strong>Geel, Belgium.</strong> For more than seven centuries, people who need extra care have lived with ordinary families in Geel, as full members of the household. This tradition of family foster care, which grew up around the pilgrimage site of Saint Dymphna, is unique in the world.',
  'kamer14.echt.p-2':
    'Today OPZ Geel still coordinates this care for about two hundred people. They are treated as full members of the household.',
  'kamer14.echt.p-3':
    'Kamer 14 is fictional, but the world around it is real. OPZ Geel exists, the tradition exists, the streets exist. Lena does not, but she could have been there.',
  'kamer14.faq.label': 'Questions',
  'kamer14.faq.heading': 'Frequently asked questions',
  'kamer14.faq.faq-q': 'Is Kamer 14 free? <span class="faq-arrow">▾</span>',
  'kamer14.faq.p':
    'Completely free. No account, no subscription, no in-app purchases. You book, you play.',
  'kamer14.faq.faq-q-2': 'How do we play together online? <span class="faq-arrow">▾</span>',
  'kamer14.faq.p-2':
    'You both open the same game link, each in your own browser and your own place, and each pick a role. Call or video call your fellow player while you play. No download or screen sharing needed.',
  'kamer14.faq.faq-q-3': 'Can I play with more than 2 players? <span class="faq-arrow">▾</span>',
  'kamer14.faq.p-3':
    'Kamer 14 is designed for exactly 2 players, each in their own place. More players is possible, but then some watch along on the same screen. The Master Heist is also best with 2, but there 3 or 4 players can share an era. For groups of 3 to 5 there is De Luisterpost.',
  'kamer14.faq.faq-q-4': 'Do I need sound? <span class="faq-arrow">▾</span>',
  'kamer14.faq.p-4':
    'Kamer 14 has recorded voices (in Dutch) and sound. It’s more intense with headphones, but not required: everything is also written out.',
  'kamer14.faq.faq-q-5': 'How long does it take? <span class="faq-arrow">▾</span>',
  'kamer14.faq.p-5':
    'Usually 25 to 45 minutes, 60 at most. In the story it is four o’clock, and at five An decides whether to report Lena missing.',
  'kamer14.faq.faq-q-6': 'Is the story based on real events? <span class="faq-arrow">▾</span>',
  'kamer14.faq.p-6':
    'The setting is real: the Geel tradition of family foster care and OPZ Geel exist. Lena Bogaert and her disappearance are fictional, but fit into that world.',
  'kamer14.boek.label': 'Free · for two · from home',
  'kamer14.boek.heading': 'Start the investigation',
  'kamer14.boek.sub':
    'Enter your email address and you immediately get a game link to pass on to your fellow player. No account, no download and no fixed time slot: you play whenever it suits you. The game itself is in Dutch; your confirmation email is in English.',
  'kamer14.boekForm.form-label-3': 'Your email address <span class="form-req">*</span>',
  'kamer14.boekForm.form-input@placeholder-2': 'you@email.com',
  'kamer14.boekForm.al-geboekt':
    'Has your fellow player already booked? Don’t book again, just ask for their link.',
  'kamer14.boekForm.boek-btn': 'Start the session',
  'kamer14.boekForm.form-note': 'The link appears here right away and also lands in your inbox.',
  'kamer14.boek-ok.boek-ok-titel': 'Your session is ready',
  'kamer14.boek-ok.mail': 'We also emailed the link to <span data-boek="mail"></span>.',
  'kamer14.boek-ok.stap-1': '1. Send this link to your fellow player',
  'kamer14.boek-ok.stap-1-tekst':
    'You play in the same session, so your fellow player doesn’t need to book.',
  'kamer14.boek-ok.boek-ok-kopieer': 'Copy the link',
  'kamer14.boek-ok.whatsapp': 'Send via WhatsApp',
  'kamer14.boek-ok.stap-2': '2. Call each other and open the game',
  'kamer14.boek-ok.stap-2-tekst': 'Everyone uses the same link, on their own device.',
  'kamer14.boek-ok.boek-btn': 'Open Kamer 14',
  'kamer14.footer.footer-tag':
    'Online escape rooms based on real Belgian stories and unsolved mysteries.',
  'kamer14.footer.dua': 'The Master Heist',
  'kamer14.footer.footer-head': 'Experiences',
  'kamer14.footer.a': 'Back to Bureau X',
  'kamer14.footer.footer-head-2': 'Info',
  'kamer14.footer.a-2': 'Contact',
  'kamer14.footer.a-3': 'Privacy policy',
  'kamer14.footer.a-4': 'Cookie settings',
  'kamer14.footer.span': '© 2026 Bureau X',

  // ── The Master Heist ──────────────────────────────────────────────
  'dua.head.title': 'The Master Heist: online escape room about the theft of The Just Judges',
  'dua.head.description@content':
    'On the night of 10 to 11 April 1934, The Just Judges disappears from St Bavo’s Cathedral in Ghent. One team plays in 1934, another in 2034. Together you solve it, across time.',
  'dua.head.og-title@content':
    'The Master Heist (D.U.A.) - Online escape room, Ghent 1934/2034 | Bureau X',
  'dua.head.og-description@content':
    'A time-split escape room about the unsolved theft of The Just Judges (Ghent, 1934). Available now.',
  'dua.jsonld.product-game': {
    '@context': 'https://schema.org',
    '@type': ['Product', 'Game'],
    '@id': 'https://bureau-x.be/dua/#spel',
    name: 'The Master Heist',
    alternateName: 'D.U.A.',
    brand: { '@type': 'Brand', name: 'Bureau X' },
    description:
      'Online escape room about the unsolved theft of The Just Judges from St Bavo’s Cathedral (Ghent, 1934). Two teams play at the same time, one in 1934 and one in 2034. Together you solve the case, across time. 100% online, free. In English and Dutch.',
    url: 'https://bureau-x.be/en/dua/',
    sameAs: ['https://escapetalk.nl/games/bureau-x/dua/'],
    image: 'https://bureau-x.be/assets/img/dua-preview.jpg',
    category: 'Online escape room',
    inLanguage: ['en', 'nl'],
    timeRequired: 'PT60M',
    numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 4 },
    publisher: { '@id': 'https://bureau-x.be/#organisatie' },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
      availability: 'https://schema.org/InStock',
      url: 'https://bureau-x.be/en/dua/#boek',
      areaServed: { '@type': 'Country', name: 'Belgium' },
    },
  },
  'dua.jsonld.breadcrumblist': {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Bureau X', item: 'https://bureau-x.be/en/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'The Master Heist',
        item: 'https://bureau-x.be/en/dua/',
      },
    ],
  },
  'dua.navLinks.a': 'Experiences',
  'dua.navLinks.a-2': 'The case',
  'dua.navLinks.a-3': 'How it works',
  'dua.navLinks.btn-nav': 'Play for free',
  'dua.navbar.nav-toggle@aria-label': 'Menu',
  'dua.hero.img@alt':
    'Old black and white photo of The Just Judges, the stolen panel of the Ghent Altarpiece',
  'dua.hero.case-stamp': 'Case 1934/RR<small>Ghent, Belgium · Unsolved</small>',
  'dua.hero.dua-over': 'Free online escape room, best with 2 players · in English',
  'dua.hero.titel':
    'The <span class="dua-split-word a">Master</span> <span class="dua-split-word b">Heist</span>',
  'dua.hero.codenaam': 'Codename D.U.A.',
  'dua.hero.dua-kop':
    'In 1934 you stole Belgium’s most famous painting. Your fellow player is looking for it a hundred years later.',
  'dua.hero.btn': 'How it works',
  'dua.hero.btn-2': 'Play for free',
  'dua.spelen.label': 'How The Master Heist works',
  'dua.spelen.heading': 'One hides, the other seeks',
  'dua.spelen.mech-city': 'Ghent · at the time of the theft',
  'dua.spelen.mech-head': 'You are the thieves',
  'dua.spelen.mech-txt':
    'Type the ransom letter, hide the panel and stay out of the hands of the police. Whatever you leave behind, 2034 will find a century later.',
  'dua.spelen.mech-role': 'The Writer',
  'dua.spelen.mech-role-2': 'The Runner',
  'dua.spelen.mech-city-2': 'Ghent · a hundred years later',
  'dua.spelen.mech-head-2': 'All that is left are traces',
  'dua.spelen.mech-txt-2':
    'You have the file, the archive and a century of history. Find out where the panel went, and tell 1934 what they cannot know yet.',
  'dua.spelen.mech-role-3': 'The Archivist',
  'dua.spelen.mech-role-4': 'The Restorer',
  'dua.spelen.span':
    '1934 leaves traces, 2034 knows how it all turned out. Neither side can solve it alone, so keep talking.',
  'dua.brieven.brief-num': 'Letter 1',
  'dua.brieven.brief-datum': '30 April 1934',
  'dua.brieven.brief-txt':
    '"I want to let you know that I am keeping the panels in a safe place..."',
  'dua.brieven.brief-num-2': 'Letter 6',
  'dua.brieven.brief-datum-2': 'June 1934',
  'dua.brieven.brief-txt-2': '"The panel is in good condition. You will get it back when..."',
  'dua.brieven.brief-num-3': 'Letter 11',
  'dua.brieven.brief-datum-3': 'September 1934',
  'dua.brieven.brief-txt-3':
    '"I have waited a long time. Time is running out for you, not for me..."',
  'dua.verhaal.label': 'Based on real events',
  'dua.verhaal.heading': 'The theft of The Just Judges',
  'dua.verhaal.sub':
    'Ghent, April 1934. One of Belgium’s best-known art thefts, and still unsolved.',
  'dua.verhaal.dossier-stamp': 'Unsolved',
  'dua.hero.feit-spelers': 'Best with 2, up to 4',
  'dua.hero.feit-duur': '30 to 60 minutes',
  'dua.hero.feit-leeftijd': 'Ages 12 and up',
  'dua.hero.feit-account': 'No account',
  'dua.hero.foto-paneel': 'Missing',
  'dua.hero.foto-1934': 'Your screen, 1934',
  'dua.hero.foto-2034': 'Their screen, 2034',
  'dua.hero.foto-1934@alt':
    'The screen of the player in 1934: a desk with a typewriter and a view of Ghent',
  'dua.hero.foto-2034@alt':
    'The screen of the player in 2034: the archive of Bureau X, a hundred years later',
  'dua.spelen.stap1-kop': 'Enter your email',
  'dua.spelen.stap1': 'You immediately get one game link for the whole team.',
  'dua.spelen.stap2-kop': 'Choose your time',
  'dua.spelen.stap2':
    'Pass the link on. Everyone opens it on their own screen and chooses 1934 or 2034.',
  'dua.spelen.stap3-kop': 'Call each other',
  'dua.spelen.stap3':
    'Say what you see. What you are missing, the other side has. Stuck? There are hints.',
  'dua.verhaal.tl-jaar': '6 May 1432',
  'dua.verhaal.tl-kop': 'The Ghent Altarpiece is inaugurated',
  'dua.verhaal.tl-txt':
    'The polyptych by the brothers Hubert and Jan van Eyck gets its place in St John’s Church in Ghent, today St Bavo’s Cathedral. <em>The Just Judges</em> is the lower left panel.',
  'dua.verhaal.tl-jaar-2': 'Night of 10 to 11 April 1934',
  'dua.verhaal.tl-kop-2': 'Two panels disappear',
  'dua.verhaal.tl-txt-2':
    '<em>The Just Judges</em> and <em>John the Baptist</em> are stolen from the cathedral. How the thief got in has never been proven.',
  'dua.verhaal.tl-jaar-3': '30 April to 1 October 1934',
  'dua.verhaal.tl-kop-3': 'Thirteen ransom letters',
  'dua.verhaal.tl-txt-3':
    'The Bishop of Ghent receives letters in French, signed D.U.A. The sender demands one million francs. At the end of May he returns <em>John the Baptist</em>, through the luggage office at Brussels North. He keeps the Judges.',
  'dua.verhaal.tl-jaar-4': '25 November 1934',
  'dua.verhaal.tl-kop-4': 'A deathbed in Dendermonde',
  'dua.verhaal.tl-txt-4':
    'Arsène Goedertier, a stockbroker from Wetteren, has a heart attack. He tells his lawyer that he alone knows where the panel is, and dies. Whether he really was D.U.A. has never been proven.',
  'dua.verhaal.tl-jaar-5': '1945 to today',
  'dua.verhaal.tl-kop-5': 'A copy in the empty space',
  'dua.verhaal.tl-txt-5':
    'Jef Van der Veken painted a copy, which hangs in the altarpiece today. The original, which you see in the photo at the top of this page, is still missing.',
  'dua.brieven.noot':
    'The letters are real. These fragments convey their tone, not the literal text.',
  'dua.verhaal.meer-weten':
    'Want to know more? <a href="https://visit.gent.be/en/disappearance-just-judges-panel" target="_blank" rel="noopener">Read the story at Visit Gent</a> or go and see it in <a href="https://sintbaafskathedraal.be" target="_blank" rel="noopener">St Bavo’s Cathedral</a>.',
  'dua.verhaal.foto-bron':
    'Photo of the panel: Jan and Hubert van Eyck, The Just Judges, collection of St Bavo’s Cathedral Ghent, <a href="https://artinflanders.be/en/artwork/just-judges-bw-image-original-stolen-panel-ghent-altarpiece" target="_blank" rel="noopener">artinflanders.be</a>, public domain.',
  'dua.slot.heading': 'Which of you takes 1934?',
  'dua.slot.btn': 'Play for free',
  'dua.faq.label': 'Questions',
  'dua.faq.heading': 'Frequently asked questions',
  'dua.faq.faq-q': 'Is The Master Heist free? <span class="faq-arrow">▾</span>',
  'dua.faq.p':
    'Completely free. No account, no subscription, no in-app purchases. You book, you play.',
  'dua.faq.faq-q-2':
    'How many players do you need for The Master Heist? <span class="faq-arrow">▾</span>',
  'dua.faq.p-2':
    'It is best with 2: one player in 1934 and one in 2034. Up to 4 can play. With more than 2 you share an era, and you both see the same things there.',
  'dua.faq.faq-q-3': 'How do we play together online? <span class="faq-arrow">▾</span>',
  'dua.faq.p-3':
    'You all open the same game link, each in your own browser, and each pick a role. Call or video call each other while you play. No download or installation needed.',
  'dua.faq.faq-q-4': 'How long does it take? <span class="faq-arrow">▾</span>',
  'dua.faq.p-4': 'Allow 30 to 60 minutes. You have one hour at most.',
  'dua.faq.faq-q-5': 'Did this really happen? <span class="faq-arrow">▾</span>',
  'dua.faq.p-5':
    'Yes. On the night of 10 to 11 April 1934, The Just Judges panel of the Ghent Altarpiece was stolen from St Bavo’s Cathedral in Ghent. It has never been found. The 2034 side of the game is fiction.',
  'dua.boek.label': 'Free · best with 2, up to 4 · from home',
  'dua.boek.heading': 'Take the case',
  'dua.boek.sub':
    'Enter your email address and you immediately get a game link to pass on to your team. No download and no fixed time slot: you play whenever it suits you.',
  'dua.boekForm.form-label-3': 'Number of players <span class="form-req">*</span>',
  'dua.emailVelden.form-label': 'Your email address <span class="form-req">*</span>',
  'dua.emailVelden.form-input@placeholder': 'you@email.com',
  'dua.boekForm.al-geboekt':
    'Has someone on your team already booked? Don’t book again, just ask for their link.',
  'dua.boekForm.boek-btn': 'Start the session',
  'dua.boekForm.form-note': 'The link appears here right away and also lands in your inbox.',
  'dua.boek-ok.boek-ok-titel': 'Your session is ready',
  'dua.boek-ok.mail': 'We also emailed the link to <span data-boek="mail"></span>.',
  'dua.boek-ok.stap-1': '1. Send this link to your fellow players',
  'dua.boek-ok.stap-1-tekst': 'You play in the same session, so the others don’t need to book.',
  'dua.boek-ok.boek-ok-kopieer': 'Copy the link',
  'dua.boek-ok.whatsapp': 'Send via WhatsApp',
  'dua.boek-ok.stap-2': '2. Call each other and open the game',
  'dua.boek-ok.stap-2-tekst': 'Everyone uses the same link, on their own device.',
  'dua.boek-ok.boek-btn': 'Open The Master Heist',
  'dua.footer.footer-tag':
    'Online escape rooms based on real Belgian stories and unsolved mysteries.',
  'dua.footer.dua': 'The Master Heist',
  'dua.footer.footer-head': 'Experiences',
  'dua.footer.a': 'Back to Bureau X',
  'dua.footer.footer-head-2': 'The case',
  'dua.footer.a-2': 'St Bavo’s Cathedral',
  'dua.footer.a-3': 'Musea Gent',
  'dua.footer.a-4': 'Privacy policy',
  'dua.footer.a-5': 'Cookie settings',
  'dua.footer.a-6': 'Contact',
  'dua.footer.span': '© 2026 Bureau X',

  // ── De Luisterpost ──────────────────────────────────────
  'luisterpost.head.title': 'De Luisterpost: free online escape room for 3 to 5 players (in Dutch)',
  'luisterpost.head.description@content':
    'Belgium, 1917. You are spies, and sometimes nobody may say another word. Free online escape room for 3 to 5 players, each on their own screen. Played in Dutch.',
  'luisterpost.head.og-title@content': 'De Luisterpost - The enemy is listening | Bureau X',
  'luisterpost.head.og-description@content':
    'Spies in 1917, each in a different house. When the line clicks, you fall silent and talk with your lamp. Free, for 3 to 5 players, in Dutch.',
  'luisterpost.jsonld.product-game': {
    '@context': 'https://schema.org',
    '@type': ['Product', 'Game'],
    '@id': 'https://bureau-x.be/luisterpost/#spel',
    name: 'De Luisterpost',
    brand: { '@type': 'Brand', name: 'Bureau X' },
    description:
      'Online escape room about a spy post in Hombeek, Belgium, in 1917. Every player sits in a different house. When the line is tapped, the group talks with lamps. For 3 to 5 players, free, played in Dutch.',
    url: 'https://bureau-x.be/en/luisterpost/',
    image: 'https://bureau-x.be/assets/img/luisterpost-preview.jpg',
    category: 'Online escape room',
    inLanguage: 'nl',
    timeRequired: 'PT75M',
    numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 3, maxValue: 5 },
    publisher: { '@id': 'https://bureau-x.be/#organisatie' },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
      availability: 'https://schema.org/InStock',
      url: 'https://bureau-x.be/en/luisterpost/#boek',
      areaServed: { '@type': 'Country', name: 'Belgium' },
    },
  },
  'luisterpost.jsonld.breadcrumblist': {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Bureau X', item: 'https://bureau-x.be/en/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'De Luisterpost',
        item: 'https://bureau-x.be/en/luisterpost/',
      },
    ],
  },
  'luisterpost.navLinks.a': 'Experiences',
  'luisterpost.navLinks.a-2': 'How it works',
  'luisterpost.navLinks.a-3': 'The story',
  'luisterpost.navLinks.btn-nav': 'Play for free',
  'luisterpost.navbar.nav-toggle@aria-label': 'Menu',
  'luisterpost.hero.dua-over': 'Free online escape room for 3 to 5 players · in Dutch',
  'luisterpost.hero.dua-kop':
    'Belgium, 1917. You are spies, and the enemy is listening. When the line clicks, nobody says another word.',
  'luisterpost.hero.btn': 'Play for free',
  'luisterpost.hero.btn-2': 'How it works',
  'luisterpost.hero.li': 'Best with 4, works with 3 or 5',
  'luisterpost.hero.li-2': 'About an hour',
  'luisterpost.hero.li-3': 'Ages 14 and up',
  'luisterpost.hero.li-4': 'Advanced',
  'luisterpost.hero.img@alt':
    'The screen of the wool shop: shelves full of wool, a clock and someone knocking on the door',
  'luisterpost.hero.figcaption': 'Your house',
  'luisterpost.hero.img@alt-2':
    'The silence on a phone: two of the neighbours’ windows and a big lamp to press',
  'luisterpost.hero.figcaption-2': 'The silence',
  'luisterpost.spelen.label': 'How De Luisterpost works',
  'luisterpost.spelen.heading': 'Talk, until you no longer can.',
  'luisterpost.spelen.mech-head': 'The line is open',
  'luisterpost.spelen.mech-txt':
    'Everyone sits in a different house along the railway and sees something the others do not. Call each other, say what is there, and work out together what is true.',
  'luisterpost.spelen.mech-head-2': 'The line clicks',
  'luisterpost.spelen.mech-txt-2':
    'Someone is listening in. The screen goes dark and all you have left is a lamp. You only see your neighbours’ windows, so every message travels from house to house.',
  'luisterpost.spelen.lp-seinkaart@aria-label': 'The signal card',
  'luisterpost.spelen.span': 'Long short long: are you there?',
  'luisterpost.spelen.span-2': 'Three times short: a 3',
  'luisterpost.spelen.span-3': 'Long: understood',
  'luisterpost.spelen.span-4': 'Long long: again, I lost you',
  'luisterpost.spelen.stap-kop': 'Gather your group',
  'luisterpost.spelen.stap-txt':
    'Enter your email address. You immediately get one link for everyone.',
  'luisterpost.spelen.stap-kop-2': 'Each choose a post',
  'luisterpost.spelen.stap-txt-2':
    'The attic, the wool shop or the rectory. With four you add the signal box, with five also the mill.',
  'luisterpost.spelen.stap-kop-3': 'Call each other',
  'luisterpost.spelen.stap-txt-3': 'One group call is enough. If you get stuck, there are hints.',
  'luisterpost.boek.label': 'Free · 3 to 5 players · from home',
  'luisterpost.boek.heading': 'Man the post',
  'luisterpost.boek.sub':
    'Enter your email address and you immediately get a game link to pass on to your team. No download and no fixed time slot: you play whenever it suits you. The game itself is in Dutch.',
  'luisterpost.boekForm.form-label': 'Number of players <span class="form-req">*</span>',
  'luisterpost.boekForm.form-note': 'Not sure yet? You can still change this in the lobby.',
  'luisterpost.emailVelden.form-label': 'Your email address <span class="form-req">*</span>',
  'luisterpost.emailVelden.form-input@placeholder': 'you@email.com',
  'luisterpost.boekForm.al-geboekt':
    'Has someone on your team already booked? Don’t book again, just ask for their link.',
  'luisterpost.boekForm.boek-btn': 'Start the session',
  'luisterpost.boekForm.form-note-2':
    'The link appears here right away and also lands in your inbox.',
  'luisterpost.boek-ok.boek-ok-titel': 'Your session is ready',
  'luisterpost.boek-ok.mail': 'We also emailed the link to <span data-boek="mail"></span>.',
  'luisterpost.boek-ok.stap-1': '1. Send this link to your group',
  'luisterpost.boek-ok.stap-1-tekst':
    'You play in the same session, so the others don’t need to book.',
  'luisterpost.boek-ok.boek-ok-kopieer': 'Copy the link',
  'luisterpost.boek-ok.whatsapp': 'Send via WhatsApp',
  'luisterpost.boek-ok.stap-2': '2. Call each other and open the game',
  'luisterpost.boek-ok.stap-2-tekst': 'Everyone uses the same link, on their own device.',
  'luisterpost.boek-ok.boek-btn': 'Open De Luisterpost',
  'luisterpost.verhaal.label': 'Inspired by true events',
  'luisterpost.verhaal.heading': 'Ordinary people who counted trains',
  'luisterpost.verhaal.sub':
    'During the First World War, Belgians watched the railway from their homes. What they saw went to the Allies in secret.',
  'luisterpost.verhaal.tl-jaar': 'From 1916',
  'luisterpost.verhaal.tl-kop': 'La Dame Blanche',
  'luisterpost.verhaal.tl-txt':
    'In Liège a spy network is founded that mainly follows German trains. By the end of the war it counts 1,084 members, more than 300 of them women.',
  'luisterpost.verhaal.tl-jaar-2': '1917, Hombeek',
  'luisterpost.verhaal.tl-kop-2': 'Counting trains from behind the window',
  'luisterpost.verhaal.tl-txt-2':
    'At home, the De Maeyer family writes down which trains pass: the time, the direction, the number of wagons and the cargo.',
  'luisterpost.verhaal.tl-jaar-3': 'From November 1914',
  'luisterpost.verhaal.tl-kop-3': 'Three clocks',
  'luisterpost.verhaal.tl-txt-3':
    'The occupier imposes German time. Many Belgians refuse to follow it. In the Netherlands it is then another forty minutes earlier than in Germany.',
  'luisterpost.verhaal.tl-jaar-4': '1915 to 1918',
  'luisterpost.verhaal.tl-kop-4': 'The Wire of Death',
  'luisterpost.verhaal.tl-txt-4':
    'Along the Dutch border stands an electric fence of about 357 kilometres. Hundreds of people die on it. Even so, messages keep crossing the border.',
  'luisterpost.verhaal.meer-weten':
    'Read more about <a href="https://encyclopedia.1914-1918-online.net/" target="_blank" rel="noopener">the First World War at 1914-1918-online</a>.',
  'luisterpost.faq.label': 'Questions',
  'luisterpost.faq.heading': 'Frequently asked questions',
  'luisterpost.faq.faq-q': 'Is De Luisterpost free? <span class="faq-arrow">▾</span>',
  'luisterpost.faq.p': 'Completely free. No account, no subscription and no download.',
  'luisterpost.faq.faq-q-2': 'Why at least 3 players? <span class="faq-arrow">▾</span>',
  'luisterpost.faq.p-2':
    'A light signal travels from house to house, so you need a chain. With 4 it works as intended, with 5 the silence gets longer and more tense. Are there 2 of you? Then play Kamer 14 or The Master Heist.',
  'luisterpost.faq.faq-q-3': 'Do I need to know Morse code? <span class="faq-arrow">▾</span>',
  'luisterpost.faq.p-3':
    'No. You get a signal card with four signs, and it stays on screen the whole time. You can practise in the lobby.',
  'luisterpost.faq.faq-q-4':
    'Does the game check whether we stay silent? <span class="faq-arrow">▾</span>',
  'luisterpost.faq.p-4':
    'No. There is no microphone involved. Every minute the eavesdropper drops out briefly and you may talk for a moment, so you cannot get stuck.',
  'luisterpost.faq.faq-q-5': 'How long does it take? <span class="faq-arrow">▾</span>',
  'luisterpost.faq.p-5': 'Allow about an hour. You get 75 minutes.',
  'luisterpost.faq.faq-q-6': 'What language is the game in? <span class="faq-arrow">▾</span>',
  'luisterpost.faq.p-6': 'Dutch. There is no English version yet.',
  'luisterpost.faq.faq-q-7': 'Did this really happen? <span class="faq-arrow">▾</span>',
  'luisterpost.faq.p-7':
    'The network La Dame Blanche, the train counting, the electric fence and the different clocks are real. The post in Hombeek, the telephone line, the lamps and the characters are invented. The final screen tells you which is which.',
  'luisterpost.section.heading': 'Can your group stay silent for a minute?',
  'luisterpost.section.btn': 'Play for free',
  'luisterpost.footer.footer-tag':
    'Online escape rooms based on real Belgian stories and unsolved mysteries.',
  'luisterpost.footer.dua': 'The Master Heist',
  'luisterpost.footer.footer-head': 'Experiences',
  'luisterpost.footer.a': 'Back to Bureau X',
  'luisterpost.footer.footer-head-2': 'Practical',
  'luisterpost.footer.a-2': 'Privacy policy',
  'luisterpost.footer.a-3': 'Cookie settings',
  'luisterpost.footer.a-4': 'Contact',
  'luisterpost.footer.span': '© 2026 Bureau X',

  // ── Privacy ─────────────────────────────────────────────
  'privacy.head.title': 'Privacy policy - Bureau X',
  'privacy.head.description@content':
    'Privacy policy of Bureau X. Read how we handle your personal data.',
  'privacy.navLinks.a': 'Experiences',
  'privacy.navLinks.btn-nav': 'Book a session',
  'privacy.navbar.nav-toggle@aria-label': 'Menu',
  'privacy.sectie-donker.dossier-stamp': 'Confidential - GDPR',
  'privacy.sectie-donker.dossier-ref': 'Bureau X - Internal document - REF-PRV-01',
  'privacy.sectie-donker.dossier-title': 'Privacy policy',
  'privacy.sectie-donker.meta-label': 'Controller',
  'privacy.sectie-donker.meta-value': 'Xander Meyen - Bureau X',
  'privacy.sectie-donker.meta-label-2': 'Contact',
  'privacy.sectie-donker.meta-label-3': 'Last updated',
  'privacy.sectie-donker.meta-value-2': '30 December 2026',
  'privacy.sectie-donker.meta-label-4': 'Legal basis',
  'privacy.sectie-donker.meta-value-3': 'GDPR - art. 6.1.a, 6.1.b and 6.1.f',
  'privacy.sectie-donker.artikel-nummer': 'Introduction',
  'privacy.sectie-donker.artikel-titel': 'About this document',
  'privacy.sectie-donker.p':
    'Bureau X cares about protecting your personal data. This privacy policy explains which data we process when you visit the site, book a session or play a game, why we do so, how long we keep it and what rights you have. Bureau X is subject to the European General Data Protection Regulation (GDPR). This is a translation of the Dutch privacy policy; in case of doubt, the <a href="/privacy.html" hreflang="nl" class="link-accent">Dutch version</a> prevails.',
  'privacy.sectie-donker.artikel-nummer-2': 'Article 1',
  'privacy.sectie-donker.artikel-titel-2': 'Controller',
  'privacy.sectie-donker.p-2':
    'Bureau X is a free, non-commercial project. The controller of your personal data is:',
  'privacy.sectie-donker.p-3':
    '<strong>Xander Meyen - Bureau X</strong><br> Belgium<br> <a href="mailto:info@bureau-x.be" class="link-accent">info@bureau-x.be</a>',
  'privacy.sectie-donker.artikel-nummer-3': 'Article 2',
  'privacy.sectie-donker.artikel-titel-3': 'What data do we process?',
  'privacy.sectie-donker.p-4': 'When booking a session, you fill in this data yourself:',
  'privacy.sectie-donker.th': 'Data',
  'privacy.sectie-donker.th-2': 'Purpose',
  'privacy.sectie-donker.td-3': 'Email address',
  'privacy.sectie-donker.td-4': 'Sending the confirmation and the game link',
  'privacy.sectie-donker.td-7': 'Number of players',
  'privacy.sectie-donker.td-8': 'Technical preparation of the session',
  'privacy.sectie-donker.mt-3': 'While you play and on the site, we also process:',
  'privacy.sectie-donker.li':
    '<strong>Game data:</strong> the progress of your session, the time per puzzle, the number of attempts and the hints used. These are linked to a session code and a random, anonymous user ID, not to your name or email address.',
  'privacy.sectie-donker.li-2':
    '<strong>Reviews:</strong> your score, your text and, if you fill it in yourself, a name or nickname.',
  'privacy.sectie-donker.li-3':
    '<strong>Technical data:</strong> when an error occurs on the site, data such as your browser, operating system and the page where the error happened.',
  'privacy.sectie-donker.li-4':
    '<strong>Visitor statistics:</strong> only if you accept analytics cookies, see article 9.',
  'privacy.sectie-donker.p-5': 'We do not collect payment details, passwords or location data.',
  'privacy.sectie-donker.artikel-nummer-4': 'Article 3',
  'privacy.sectie-donker.artikel-titel-4': 'Purposes of processing',
  'privacy.sectie-donker.p-6': 'We only use your data to:',
  'privacy.sectie-donker.li-5': 'Confirm your booking by email',
  'privacy.sectie-donker.li-6': 'Send you the game link',
  'privacy.sectie-donker.li-7': 'Answer questions about your session',
  'privacy.sectie-donker.li-8': 'Make the game work and synchronise your progress between players',
  'privacy.sectie-donker.li-9': 'See which puzzles are too hard or too easy, and improve the game',
  'privacy.sectie-donker.li-10': 'Show reviews on the site, after we have checked them',
  'privacy.sectie-donker.li-11': 'Find and fix technical errors',
  'privacy.sectie-donker.li-12': 'Prevent misuse of the game database',
  'privacy.sectie-donker.p-7':
    'We do <strong>not</strong> use your data for marketing, advertising or profiling, and we do not sell it.',
  'privacy.sectie-donker.artikel-nummer-5': 'Article 4',
  'privacy.sectie-donker.artikel-titel-5': 'Legal basis',
  'privacy.sectie-donker.li-13':
    '<strong>Booking and the game itself:</strong> performance of a contract (art. 6.1.b GDPR). You request a session and we need this data to organise it and make it work.',
  'privacy.sectie-donker.li-14':
    '<strong>Game data for improvement, error reports and preventing misuse:</strong> our legitimate interest (art. 6.1.f GDPR) in offering a working, safe and good game. The data is limited and not linked to your name or email address.',
  'privacy.sectie-donker.li-15':
    '<strong>Reviews and Google Analytics:</strong> your consent (art. 6.1.a GDPR). You can withdraw it at any time, see articles 8 and 9.',
  'privacy.sectie-donker.artikel-nummer-6': 'Article 5',
  'privacy.sectie-donker.artikel-titel-6': 'Retention period',
  'privacy.sectie-donker.th-3': 'Data',
  'privacy.sectie-donker.th-4': 'Retention period',
  'privacy.sectie-donker.td-9': 'Booking data',
  'privacy.sectie-donker.td-10': 'At most 3 months after the booked playing date',
  'privacy.sectie-donker.td-11': 'Game data and session progress',
  'privacy.sectie-donker.td-12': 'At most 12 months after the session',
  'privacy.sectie-donker.td-13': 'Reviews',
  'privacy.sectie-donker.td-14':
    'As long as they are on the site, or until you ask us to remove them',
  'privacy.sectie-donker.td-15': 'Technical error reports (Sentry)',
  'privacy.sectie-donker.td-16': 'At most 90 days',
  'privacy.sectie-donker.td-17': 'Google Analytics',
  'privacy.sectie-donker.td-18': 'Cookies at most 2 years, statistics at most 14 months',
  'privacy.sectie-donker.mt-3-2':
    'After that, the data is deleted. You can always ask us to delete your data sooner, see article 8. Game data and reviews that we delete remain in an encrypted backup for at most 30 more days. For game data, that time is already included in the 12 months.',
  'privacy.sectie-donker.artikel-nummer-7': 'Article 6',
  'privacy.sectie-donker.artikel-titel-7': 'Processors',
  'privacy.sectie-donker.p-8':
    'We do not share your data with other parties. For the technical operation we do rely on these external services, which only process the data on our behalf:',
  'privacy.sectie-donker.li-16':
    '<strong>Make</strong> (Make s.r.o., Celonis group, Czech Republic): processes the data from the booking form and creates the game session, in Make’s EU zone.',
  'privacy.sectie-donker.li-17':
    '<strong>Combell</strong> (Combell nv, Belgium): sends the confirmation emails with the game links from info@bureau-x.be.',
  'privacy.sectie-donker.li-18':
    '<strong>Google Firebase</strong> (Google): stores the game data, session progress and reviews. The database is in the europe-west1 region (Belgium). For the game you get an anonymous user ID through Firebase Authentication.',
  'privacy.sectie-donker.li-github':
    '<strong>GitHub</strong> (GitHub Inc., Microsoft group): stores encrypted backups of the game database, containing the game data, session progress and reviews. They cannot be read without our password.',
  'privacy.sectie-donker.li-19':
    '<strong>Sentry</strong> (Functional Software Inc.): technical error reports, stored on servers in the EU (Germany).',
  'privacy.sectie-donker.li-20':
    '<strong>Google Analytics 4</strong> (Google Ireland Ltd.): only with your consent, see article 9.',
  'privacy.sectie-donker.recaptcha-melding':
    'To prevent misuse of the game database, <strong>Google reCAPTCHA</strong> (through Firebase App Check) checks whether a request comes from a real visitor of this site. For this, Google processes technical data about your browser and device; Google’s <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" class="link-accent">privacy policy</a> and <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer" class="link-accent">terms of service</a> apply.',
  'privacy.sectie-donker.p-github':
    'This site is hosted on <strong>GitHub Pages</strong>. On every visit, GitHub stores your IP address to keep the service secure. GitHub does this itself, and we do not get to see those addresses. You can read more in <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer" class="link-accent">GitHub’s privacy statement</a>.',
  'privacy.sectie-donker.p-9':
    'The fonts on this site are loaded locally, not through Google Fonts. As a result, your IP address is not sent to Google when a page loads.',
  'privacy.sectie-donker.artikel-nummer-8': 'Article 7',
  'privacy.sectie-donker.artikel-titel-8': 'Transfers outside the European Union',
  'privacy.sectie-donker.p-10':
    'Sentry, Google and GitHub are (partly) American companies. As a result, data may end up in the United States. This only happens with appropriate safeguards: on the basis of the EU-US Data Privacy Framework or the standard contractual clauses of the European Commission.',
  'privacy.sectie-donker.artikel-nummer-9': 'Article 8',
  'privacy.sectie-donker.artikel-titel-9': 'Your rights as a data subject',
  'privacy.sectie-donker.p-11':
    'Under the GDPR you have the following rights. You can exercise them through <a href="mailto:info@bureau-x.be" class="link-accent">info@bureau-x.be</a>. We respond within 30 days.',
  'privacy.sectie-donker.recht-naam':
    '<i class="bi bi-eye me-2" style="opacity: 0.5"></i>Right of access',
  'privacy.sectie-donker.recht-omschrijving': 'You can ask which personal data we keep about you.',
  'privacy.sectie-donker.recht-naam-2':
    '<i class="bi bi-pencil me-2" style="opacity: 0.5"></i>Right to rectification',
  'privacy.sectie-donker.recht-omschrijving-2':
    'You can have incorrect or incomplete data corrected.',
  'privacy.sectie-donker.recht-naam-3':
    '<i class="bi bi-trash me-2" style="opacity: 0.5"></i>Right to erasure',
  'privacy.sectie-donker.recht-omschrijving-3': 'You can ask us to delete your data completely.',
  'privacy.sectie-donker.recht-naam-4':
    '<i class="bi bi-pause-circle me-2" style="opacity: 0.5"></i>Right to restriction',
  'privacy.sectie-donker.recht-omschrijving-4':
    'You can ask us to temporarily stop processing your data, for example while we look into a request for correction.',
  'privacy.sectie-donker.recht-naam-5':
    '<i class="bi bi-slash-circle me-2" style="opacity: 0.5"></i>Right to object',
  'privacy.sectie-donker.recht-omschrijving-5':
    'You can object to processing that is based on our legitimate interest.',
  'privacy.sectie-donker.recht-naam-6':
    '<i class="bi bi-box-arrow-right me-2" style="opacity: 0.5"></i>Right to data portability',
  'privacy.sectie-donker.recht-omschrijving-6':
    'You can request your data in a readable, transferable format.',
  'privacy.sectie-donker.recht-naam-7':
    '<i class="bi bi-arrow-counterclockwise me-2" style="opacity: 0.5"></i>Right to withdraw consent',
  'privacy.sectie-donker.recht-omschrijving-7':
    'If you gave consent, you can always withdraw it. This does not affect processing that has already taken place.',
  'privacy.sectie-donker.mt-3-3':
    'We do not make decisions about you based solely on automated processing.',
  'privacy.sectie-donker.artikel-nummer-10': 'Article 9',
  'privacy.sectie-donker.artikel-titel-10': 'Cookies and analytics',
  'privacy.sectie-donker.p-12':
    '<strong>Necessary.</strong> For the site and the game to work, we store some data in your browser, such as your session code, the role you chose, your anonymous game login, your cookie choice and your language choice. These are needed for the site to work and do not require consent.',
  'privacy.sectie-donker.p-13':
    '<strong>Analytics (only with consent).</strong> If you click "Accept", we use Google Analytics 4 to see which pages are visited, how visitors find us and whether the site works well. Google Analytics places the cookies <code>_ga</code> and <code>_ga_*</code> for this, which are kept for at most 2 years. We do not use Google Analytics for advertising, Google signals are turned off and we do not link the data to your name or email address. If you click "Decline", we do not load Google Analytics at all.',
  'privacy.sectie-donker.p-14':
    'We remember your choice for 6 months. After that, we ask again. You can always change your choice or withdraw your consent through <a href="#" data-cookie-instellingen class="link-accent">Cookie settings</a> (also at the bottom of every page).',
  'privacy.sectie-donker.artikel-nummer-11': 'Article 10',
  'privacy.sectie-donker.artikel-titel-11': 'Minors',
  'privacy.sectie-donker.p-15':
    'If you are younger than 13, ask a parent or guardian to book the session for you and to give consent for cookies or a review. If we notice that we have data of a child under 13 without that consent, we delete it.',
  'privacy.sectie-donker.artikel-nummer-12': 'Article 11',
  'privacy.sectie-donker.artikel-titel-12': 'Complaints',
  'privacy.sectie-donker.p-16':
    'Do you have a complaint about how we handle your data? Feel free to contact us first. You can also always turn to the Belgian supervisory authority:',
  'privacy.sectie-donker.p-17':
    '<strong>Data Protection Authority (Gegevensbeschermingsautoriteit, GBA)</strong><br> Drukpersstraat 35 / Rue de la Presse 35, 1000 Brussels<br> <a href="https://www.dataprotectionauthority.be" target="_blank" rel="noopener" class="link-accent">dataprotectionauthority.be</a>',
  'privacy.sectie-donker.artikel-nummer-13': 'Article 12',
  'privacy.sectie-donker.artikel-titel-13': 'Changes to this policy',
  'privacy.sectie-donker.p-18':
    'We may change this privacy policy. The most recent version is always on this page, with the date of the last change in the bar at the top.',
  'privacy.sectie-donker.dossier-footer-note':
    'Bureau X - REF-PRV-01 - Valid under Belgian and European law',
  'privacy.footer.footer-tag':
    'Online escape rooms based on real Belgian stories and unsolved mysteries.',
  'privacy.footer.dua': 'The Master Heist',
  'privacy.footer.footer-head': 'Experiences',
  'privacy.footer.footer-head-2': 'Info',
  'privacy.footer.a': 'Contact',
  'privacy.footer.a-2': 'Privacy policy',
  'privacy.footer.a-3': 'Cookie settings',
  'privacy.footer.span': '© 2026 Bureau X',
};

export default en;
