/**
 * luisterpost.ts: De Luisterpost, het hele spel op één pagina.
 *
 * De stand komt volledig uit Firebase. Geen toestel is de baas: elk toestel
 * probeert de volgende scène te starten zodra ze klaar is, en een transactie
 * laat er één door. Herladen, een ander toestel nemen of een post overnemen kan
 * dus op elk moment.
 *
 * Hier staan het opstarten en de lus. Wat er in een scène gebeurt, staat in
 * luisterpost-scenes.ts.
 */
import '../../../shared/js/sentry.ts';
import * as Sentry from '@sentry/browser';
import { requireEl } from '../../../shared/js/utils.ts';
import { authReady } from '../../../shared/js/auth.ts';
import { koppelServerTijd, serverNu, zorgStartTijd } from '../../../shared/js/timer.ts';
import {
  bewaakSessieGesloten,
  haalAantalSpelers,
  luisterNaarRollen,
  luisterNaarStatus,
  markeerGeopend,
  normaliseerSessieCode,
  puzzelVoltooid,
  valideerSessie,
} from '../../../shared/js/session.ts';
import { registreerVrijgaves } from '../../../shared/js/speldata.ts';
import { meetSpel } from '../../../shared/js/meet.ts';
import { LUISTERPOST_PUZZELS, LUISTERPOST_VRIJGAVE } from './luisterpost-config.ts';
import {
  houdSchermWakker,
  klokTekst,
  knop,
  maak,
  sluitMelding,
  toonMelding,
  zetTekst,
} from './luisterpost-dom.ts';
import { toonEinde } from './luisterpost-einde.ts';
import { isGedempt, spreekEens, stopStem, wisselGeluid, zetSfeer } from './luisterpost-geluid.ts';
import { bouwHints } from './luisterpost-hintblok.ts';
import { dagVan, uurVan } from './luisterpost-inhoud.ts';
import { bouwLobby } from './luisterpost-lobby.ts';
import {
  neemPosten,
  stemPostenAf,
  werkAantalBij,
  zetGeboektAantal,
  zetRollen,
} from './luisterpost-posten.ts';
import {
  FASE,
  POST_NAMEN,
  SPEELTIJD_MS,
  isPost,
  isStil,
  schakelVan,
  speeltMee,
  type Post,
} from './luisterpost-regels.ts';
import { SCENES, type Scene, type SceneNr } from './luisterpost-scenes.ts';
import {
  haalStand,
  luisterNaarFase,
  luisterNaarLamp,
  luisterNaarTijden,
  luisterNaarVelden,
  naarVolgendeFase,
} from './luisterpost-sessie.ts';
import { isKlaar, postNaam, spel, treinNu, zet, type Deel } from './luisterpost-spel.ts';
import { seinkaart } from './luisterpost-stilte.ts';

const TIK_MS = 250;
/** Zo lang tussen twee pogingen om naar de volgende scène te gaan. */
const TUSSEN_STARTS_MS = 1500;
/** Laadt een stuk spel niet, dan wachten we even voor we het opnieuw proberen. */
const NA_LAADFOUT_MS = 3000;
/** Kom je later dan dit in een scène binnen, dan was het een herlaad en geen begin. */
const NET_BEGONNEN_MS = 8000;
/** Lukt het starten van de klok niet, dan proberen we het na deze tijd opnieuw. */
const KLOK_OPNIEUW_MS = 15_000;
/** Startte de klok net, dan telt dit als een nieuw spel in de statistieken. */
const NET_GESTART_MS = 5000;
/** Zo lang krijgt het toestel dat een puzzel oploste om dat zelf te bewaren. */
const HERSTEL_NA_MS = 2000;

const scherm = requireEl('scherm');

function toonFout(tekst: string): void {
  scherm.replaceChildren(
    maak(
      'section',
      { id: 'scherm-fout', class: 'midden' },
      maak('h1', {}, 'Deze link werkt niet'),
      maak('p', {}, tekst),
      maak('a', { class: 'knop', href: '/luisterpost/' }, 'Naar De Luisterpost'),
    ),
  );
}

// ── Starten ───────────────────────────────────────────────
async function start(): Promise<void> {
  const params = new URLSearchParams(location.search);
  spel.code = normaliseerSessieCode(params.get('sessie') ?? '');
  if (!spel.code)
    return toonFout(
      'Vraag de link opnieuw aan wie geboekt heeft. De code hoort in de link te staan.',
    );
  await authReady;
  if (!(await valideerSessie(spel.code)))
    return toonFout('Deze sessie bestaat niet of is gesloten.');
  const stand = await haalStand(spel.code);
  if (!stand) return toonFout('Deze code hoort bij een ander spel van Bureau X.');
  void markeerGeopend(spel.code);
  await koppelServerTijd();
  zetGeboektAantal(await haalAantalSpelers(spel.code));
  spel.velden = stand.velden ?? {};
  spel.tijd = stand.tijd ?? {};
  spel.fase = stand.fase;
  spel.lampen = stand.lamp ?? {};
  werkAantalBij();

  const gevraagd = (params.get('post') ?? '')
    .split(',')
    .filter(isPost)
    .filter(p => speeltMee(spel.keten, p));
  if (gevraagd.length) neemPosten(gevraagd);

  houdSchermWakker();
  luister();
  setInterval(tik, TIK_MS);
  tik();
}

let puzzelStatus: Record<string, boolean> | null = null;
const hersteld = new Set<string>();

/** Viel de verbinding net weg toen een puzzel opgelost werd? Dan meldt een ander toestel hem. */
function herstelPuzzels(): void {
  if (!puzzelStatus) return;
  for (const puzzel of LUISTERPOST_PUZZELS) {
    if (!isKlaar(puzzel) || puzzelStatus[puzzel] || hersteld.has(puzzel)) continue;
    hersteld.add(puzzel);
    setTimeout(() => {
      if (!puzzelStatus?.[puzzel]) void puzzelVoltooid(spel.code, Number(puzzel.slice(1)));
      hersteld.delete(puzzel);
    }, HERSTEL_NA_MS);
  }
}

function luister(): void {
  const { code } = spel;
  luisterNaarFase(code, fase => {
    if (!fase) return;
    spel.fase = fase;
    tik();
  });
  luisterNaarVelden(code, velden => {
    spel.velden = velden ?? {};
    werkAantalBij();
    stemPostenAf();
    tik();
  });
  luisterNaarTijden(code, tijden => {
    spel.tijd = tijden ?? {};
    tik();
  });
  for (const post of Object.keys(POST_NAMEN) as Post[]) {
    luisterNaarLamp(code, post, lamp => {
      if (lamp) spel.lampen[post] = lamp;
      schermDeel?.ontvangLamp?.(post, lamp);
    });
  }
  luisterNaarRollen(code, rollen => {
    zetRollen(rollen);
    stemPostenAf();
    tik();
  });
  luisterNaarStatus(code, status => {
    puzzelStatus = status;
    registreerVrijgaves(code, status, LUISTERPOST_VRIJGAVE);
  });
  bewaakSessieGesloten(code, () => {
    if (spel.fase.nr < FASE.EINDE) toonFout('De sessie is gesloten door de host.');
  });
}

// ── Laden, met een nieuwe poging als het misgaat ──────────
let isBezigMetLaden = false;
let volgendePoging = 0;
let isLaadfoutGemeld = false;

/**
 * Voert `taak` uit als er niets anders laadt. Mislukt ze (het netwerk viel weg), dan
 * weten de spelers dat en mag de lus het na een pauze opnieuw proberen.
 */
async function laad(taak: () => Promise<void>): Promise<void> {
  if (isBezigMetLaden || Date.now() < volgendePoging) return;
  isBezigMetLaden = true;
  try {
    await taak();
    if (isLaadfoutGemeld) sluitMelding();
    isLaadfoutGemeld = false;
  } catch (err) {
    volgendePoging = Date.now() + NA_LAADFOUT_MS;
    meldLaadfout(err);
  } finally {
    isBezigMetLaden = false;
  }
}

function meldLaadfout(err: unknown): void {
  if (isLaadfoutGemeld) return;
  isLaadfoutGemeld = true;
  console.error('Luisterpost, scène laden mislukt:', err);
  Sentry.captureException(err, { tags: { context: 'luisterpost-scene' } });
  toonMelding(
    'Het vervolg laadt niet.',
    'Kijk je internet na. We proberen het opnieuw. Blijft dit staan, herlaad dan de pagina: je verliest niets.',
  );
}

// ── De scène op het scherm ────────────────────────────────
let schermDeel: Deel | null = null;
let schermSleutel = '';
let vorigeFase: number | null = null;

const sceneVan = (nr: number): Scene => SCENES[nr as SceneNr];

function wisScherm(): void {
  schermDeel?.ruimOp?.();
  schermDeel = null;
}

function toonLobby(): void {
  if (schermSleutel !== 'lobby') {
    wisScherm();
    schermSleutel = 'lobby';
    schermDeel = bouwLobby(tik);
    scherm.replaceChildren(schermDeel.el);
  }
  schermDeel?.ververs?.();
}

async function toonScene(sleutel: string): Promise<void> {
  const { nr } = spel.fase;
  const scene = sceneVan(nr);
  const deel = await scene.bouw(bouwHints(scene.hints ?? []));
  wisScherm();
  schermDeel = deel;
  schermSleutel = sleutel;
  document.body.classList.toggle('stil', isStil(nr));
  scherm.replaceChildren(deel.el);
  if (vorigeFase === nr) return;
  openScene(nr);
  vorigeFase = nr;
  scrollTo(0, 0);
  const titel = deel.el.querySelector<HTMLElement>('h1');
  titel?.setAttribute('tabindex', '-1');
  titel?.focus({ preventScroll: true });
}

function sfeerVan(nr: number): 'draad' | 'nacht' | null {
  if (nr === FASE.DRAAD) return 'draad';
  return isStil(nr) ? null : 'nacht';
}

function openScene(nr: number): void {
  const isHerladen = vorigeFase === null && serverNu() - spel.fase.start > NET_BEGONNEN_MS;
  if (vorigeFase !== null) stopStem();
  zetSfeer(sfeerVan(nr));
  // Na herladen val je midden in een scène: dan geen meldingen meer.
  if (!isHerladen) sceneVan(nr).opening?.();
}

// ── De kop ────────────────────────────────────────────────
/** Heb je meer dan een post, dan wissel je daar met tabbladen tussen. */
function tekenTabs(): void {
  const { nr } = spel.fase;
  // Met de lamp telt de schakel in de keten: met drie zijn seinhuis en pastorie er één.
  const inKeten = isStil(nr) || nr === FASE.LAMP || nr === FASE.STEMMING;
  const naarTab = (post: Post): Post => (inKeten ? schakelVan(spel.keten, post) : post);
  const tabs = [...new Set(spel.mijn.map(naarTab))];
  const el = requireEl('kop-tabs');
  const stand = `${tabs.join()}/${spel.ik}`;
  if (el.dataset.stand === stand) return;
  el.dataset.stand = stand;
  if (tabs.length < 2) return el.replaceChildren();
  el.replaceChildren(
    ...tabs.map(post => {
      const tab = knop(inKeten ? postNaam(post) : POST_NAMEN[post], () => {
        spel.ik = post;
        tik();
      });
      tab.dataset.tab = post;
      tab.setAttribute('aria-pressed', String(naarTab(spel.ik) === post));
      return tab;
    }),
  );
}

function uurTekst(nr: number): string {
  if (nr === FASE.LOBBY) return `Sessie ${spel.code}`;
  const metUur = nr >= FASE.KLOPPEN && nr < FASE.DRAAD && !isStil(nr);
  return metUur ? `${dagVan(nr)}, ${uurVan(nr, treinNu())}` : '';
}

function tekenKop(): void {
  const { nr } = spel.fase;
  zetTekst(requireEl('kop-post'), spel.mijn.length === 1 ? postNaam(spel.ik) : '');
  tekenTabs();
  zetTekst(requireEl('kop-uur'), uurTekst(nr));
  zetTekst(
    requireEl('kop-tijd'),
    spel.klokStart && nr < FASE.WAAROM
      ? klokTekst(SPEELTIJD_MS - (serverNu() - spel.klokStart))
      : '',
  );
}

// ── De lus ────────────────────────────────────────────────
let laatsteStart = 0;

/** Vanzelf naar de volgende scène. Elk toestel probeert het, een transactie kiest. */
function startVolgendeScene(): void {
  if (Date.now() - laatsteStart < TUSSEN_STARTS_MS) return;
  laatsteStart = Date.now();
  void naarVolgendeFase(spel.code, spel.fase.nr);
}

let isKlokGevraagd = false;

/** De klok loopt vanaf het einde van de oefenronde. */
function zorgVoorKlok(): void {
  if (spel.fase.nr < FASE.KLOPPEN || spel.klokStart || isKlokGevraagd) return;
  isKlokGevraagd = true;
  void zorgStartTijd(spel.code).then(gestart => {
    spel.klokStart = gestart;
    if (!gestart) {
      setTimeout(() => (isKlokGevraagd = false), KLOK_OPNIEUW_MS);
      return;
    }
    isKlokGevraagd = false;
    if (serverNu() - gestart < NET_GESTART_MS) meetSpel('game_start', spel.code);
  });
}

const isKlokOm = (): boolean =>
  !!spel.klokStart && spel.fase.nr < FASE.WAAROM && serverNu() - spel.klokStart > SPEELTIJD_MS;

function luidDeBel(): void {
  if (!isKlaar('bel')) {
    zet('ok-bel', '1');
    spreekEens('bel', spel.code);
  }
  wisScherm();
  void laad(() => toonEinde(true));
}

function rondSpelAf(): void {
  wisScherm();
  tekenKop();
  // Eerst de klok, want het einde toont hoelang de groep erover deed.
  if (spel.klokStart || !isKlokGevraagd) void laad(() => toonEinde());
}

function speelScene(): void {
  const { nr } = spel.fase;
  const sleutel = `${nr}/${spel.ik}/${spel.keten.join()}/${spel.mijn.join()}`;
  if (sleutel !== schermSleutel) {
    void laad(async () => {
      await toonScene(sleutel);
      schermDeel?.ververs?.();
      tekenKop();
    });
    return;
  }
  if (isBezigMetLaden) return;
  schermDeel?.ververs?.();
  tekenKop();
  const scene = sceneVan(nr);
  scene.volgOp?.();
  if (scene.isAf?.()) startVolgendeScene();
}

/** Loopt bij elke wijziging en vier keer per seconde. */
function tik(): void {
  const { nr } = spel.fase;
  herstelPuzzels();
  if (nr === FASE.LOBBY || spel.mijn.length === 0) {
    toonLobby();
    tekenKop();
    return;
  }
  zorgVoorKlok();
  if (nr === FASE.EINDE) rondSpelAf();
  else if (isKlokOm()) luidDeBel();
  else speelScene();
}

// ── Kopknoppen en hulp ────────────────────────────────────
const geluidKnop = requireEl('btn-geluid');
const tekenGeluid = () => {
  zetTekst(geluidKnop, isGedempt() ? 'Geluid uit' : 'Geluid aan');
  geluidKnop.setAttribute('aria-pressed', String(!isGedempt()));
};
geluidKnop.addEventListener('click', () => {
  wisselGeluid();
  tekenGeluid();
});
tekenGeluid();

const hulp = requireEl<HTMLDialogElement>('hulp');
requireEl('hulp-seinkaart').append(seinkaart());
requireEl('btn-hulp').addEventListener('click', () => {
  requireEl('hulp-posten').replaceChildren(
    ...spel.keten
      .filter(p => spel.mijn.length > 0 && !spel.mijn.includes(p))
      .map(post => {
        const neemOver = knop(postNaam(post), () => {
          neemPosten([post]);
          hulp.close();
          tik();
        });
        neemOver.dataset.overnemen = post;
        return neemOver;
      }),
  );
  hulp.showModal();
});
requireEl('hulp-sluit').addEventListener('click', () => hulp.close());

void start().catch((err: unknown) => {
  console.error('Luisterpost laden mislukt:', err);
  toonFout('Er is geen verbinding. Herlaad de pagina.');
});
