/**
 * luisterpost-lampscherm.ts: het scherm met de lamp. Voor P0, de eerste klik, de vrije
 * deur (P3) en de vijfde trein (P7).
 *
 * De lamp werkt overal hetzelfde. Wat per scène verschilt (de opdracht, de meldingen, de
 * klok en wat er nog bij ligt) staat in LAMPSCENES.
 */
import { serverNu } from '../../../shared/js/timer.ts';
import { klokTekst, maak, schrijfReeks, zetTekst } from './luisterpost-dom.ts';
import { koppelZender, maakOntvanger } from './luisterpost-lamp.ts';
import {
  FASE,
  FOUT_WACHT_MS,
  KLIK_MS,
  POST_NAMEN,
  burenVan,
  leesReeks,
  verzamelpost,
  vrijeDeur,
  zendVolgorde,
  type Post,
  type Sein,
} from './luisterpost-regels.ts';
import { ketenVerder, zendLamp } from './luisterpost-sessie.ts';
import { spel, veld, type Deel } from './luisterpost-spel.ts';
import { p7Vak, praatStand, seinkaart, uitgangen } from './luisterpost-stilte.ts';

/** Vertragingen op dit toestel, voor de meting aan het einde. */
export const vertragingen: number[] = [];

/** Zo lang na de laatste flits telt een post nog als bezig met seinen. */
const SEINT_NOG_MS = 4000;

/** Waar dit toestel in de keten zit, en in welke volgorde het teken rondgaat. */
interface Plek {
  ik: Post;
  isEerste: boolean;
  isLaatste: boolean;
  volgorde: Post[];
}

interface Kop {
  titel: string;
  klok: string;
  praten?: boolean;
}

interface LampScene {
  opdracht: (plek: Plek) => string;
  /** Wat er onder de lamp staat zolang er niets misging. */
  melding: (plek: Plek) => string;
  kop: (plek: Plek) => Kop;
  /** Wat er naast de lamp nog op tafel ligt. */
  bijlage?: () => Deel;
}

// ── Per scène ─────────────────────────────────────────────
const isRond = ({ volgorde }: Plek): boolean =>
  volgorde.length > 0 && spel.fase.keten >= volgorde.length;

/** In een echte stilte wisselen zwijgen en even praten elkaar af. */
function kopMetPraten(): Kop {
  const { praten, nogMs } = praatStand();
  return praten
    ? { titel: 'Praten mag even.', klok: `Nog ${klokTekst(nogMs)}`, praten }
    : { titel: 'Niet praten.', klok: `Even praten mag weer over ${klokTekst(nogMs)}`, praten };
}

const deurWacht = (): number => FOUT_WACHT_MS - (serverNu() - (spel.tijd['deur'] ?? 0));

/** De uitgangen, dicht zolang er niets te kiezen valt. */
function uitgangenVak(): Deel {
  const el = uitgangen(true);
  return {
    el,
    ververs: () => {
      const isJuist = Number(veld('deur')) === vrijeDeur(spel.code);
      const isDicht = isJuist || (!!veld('deur') && deurWacht() > 0);
      el.querySelectorAll('button').forEach(knop => (knop.disabled = isDicht));
    },
  };
}

const LAMPSCENES: Partial<Record<number, LampScene>> = {
  [FASE.LAMP]: {
    opdracht: () =>
      'Geef lang kort lang door tot aan het einde, en weer terug. Je lamp is langs beide kanten te zien. Praten mag nog.',
    melding: plek => {
      if (isRond(plek)) return 'Het teken ging heen en terug.';
      const aanZet = plek.volgorde[spel.fase.keten];
      if (aanZet === plek.ik) return 'Jij bent aan zet: lang kort lang.';
      return `${aanZet ? POST_NAMEN[aanZet] : ''} is aan zet.`;
    },
    kop: ({ volgorde }) => ({
      titel: 'De lamp',
      klok: `Stap ${Math.min(spel.fase.keten + 1, volgorde.length)} van ${volgorde.length}`,
    }),
  },
  [FASE.KLIK]: {
    opdracht: ({ isEerste, isLaatste }) => {
      const stil = 'Er luistert iemand mee. Zeg niets en laat zien dat je er nog bent.';
      if (isEerste) return `${stil} Jij begint: sein lang kort lang.`;
      return `${stil} Wacht op lang kort lang van links${isLaatste ? ', en sein het dan zelf' : ' en geef het door'}.`;
    },
    melding: plek => {
      if (isRond(plek)) return 'Iedereen is er nog.';
      if (!plek.volgorde.slice(spel.fase.keten).includes(plek.ik))
        return 'Doorgegeven. Blijf stil.';
      const aanZet = plek.volgorde[spel.fase.keten];
      if (aanZet === plek.ik) return 'Jij bent aan zet: lang kort lang.';
      return `${aanZet ? POST_NAMEN[aanZet] : ''} is aan zet.`;
    },
    kop: () => ({
      titel: 'Klik.',
      klok: `De lijn is weer vrij over ${klokTekst(KLIK_MS - (serverNu() - spel.fase.start))}`,
    }),
  },
  [FASE.DEUR]: {
    opdracht: ({ isEerste, isLaatste }) => {
      if (isEerste)
        return 'Jij ziet de soldaten staan. Zend het nummer van de uitgang die vrij is.';
      if (isLaatste) return 'Fons staat bij jou. Kies zijn uitgang als je zeker bent.';
      return 'Wat links binnenkomt, moet rechts verder.';
    },
    melding: () => {
      const deur = Number(veld('deur'));
      if (!deur) return '';
      if (deur === vrijeDeur(spel.code)) return 'Fons is buiten.';
      return deurWacht() > 0
        ? `Soldaten bij uitgang ${deur}. Fons kan net terug naar binnen.`
        : 'Fons wacht. Probeer het opnieuw.';
    },
    kop: kopMetPraten,
    bijlage: uitgangenVak,
  },
  [FASE.STEMPELS]: {
    opdracht: () =>
      spel.ik === verzamelpost(spel.aantal)
        ? 'Bij jou moeten alle tekens samenkomen. Zeg per post welk teken ze zag.'
        : `Zorg dat ${POST_NAMEN[verzamelpost(spel.aantal)].toLowerCase()} weet welk teken jij zag, met de code die jullie afspraken.`,
    melding: () => {
      if (veld('ok-p7')) return 'Alles staat juist.';
      const juist = veld('p7-juist');
      return (
        juist &&
        `${POST_NAMEN[verzamelpost(spel.aantal)]} heeft ${juist} van de ${spel.keten.length} juist.`
      );
    },
    kop: kopMetPraten,
    bijlage: p7Vak,
  },
};

function lampSceneVan(nr: number): LampScene {
  const scene = LAMPSCENES[nr];
  if (!scene) throw new Error(`Fase ${nr} heeft geen lampscherm`);
  return scene;
}

// ── De buren ──────────────────────────────────────────────
type Ontvanger = ReturnType<typeof maakOntvanger>;

/** Het raam van een buur, waarin je zijn lamp ziet. Zonder buur blijft de plaats leeg. */
function bouwRaam(
  kant: 'links' | 'rechts',
  buur: Post | null,
): { el: HTMLElement; ontvanger: Ontvanger | null } {
  const raam = maak('div', { class: 'raam', 'aria-hidden': 'true' });
  const balk = maak('span', { class: 'reeks', role: 'img' });
  const uitleg = maak('span', { class: 'leeg zacht' });
  const el = maak(
    'div',
    { class: 'buur', id: `buur-${kant}` },
    raam,
    maak('strong', { class: 'naam' }, buur ? POST_NAMEN[buur] : ''),
    balk,
    uitleg,
  );
  if (!buur) {
    el.style.visibility = 'hidden';
    return { el, ontvanger: null };
  }
  const ontvanger = maakOntvanger({
    nu: serverNu,
    zonderFlits: matchMedia('(prefers-reduced-motion: reduce)').matches,
    licht: aan => raam.classList.toggle('aan', aan),
    reeks: (reeks, isAf) => {
      schrijfReeks(balk, reeks);
      const isOnleesbaar = !!reeks && isAf && leesReeks(reeks) === 'onleesbaar';
      zetTekst(uitleg, isOnleesbaar ? 'onleesbaar' : '');
    },
    vertraging: ms => vertragingen.push(ms),
  });
  ontvanger.nieuweFase(spel.fase.start);
  ontvanger.ontvang(spel.lampen[buur] ?? null);
  return { el, ontvanger };
}

/** Posten die te ver zitten om te zien: zo weet je toch dat er iets gebeurt. */
function verderopTekst(dichtbij: (Post | null)[]): string {
  const seinen = spel.keten.filter(
    p => !dichtbij.includes(p) && serverNu() - (spel.lampen[p]?.t ?? 0) < SEINT_NOG_MS,
  );
  if (!seinen.length) return '';
  return `Verderop: ${seinen.map(p => POST_NAMEN[p].toLowerCase()).join(', ')} seint.`;
}

// ── De eigen lamp ─────────────────────────────────────────
/** Verwerkt wat je net zond. Geeft een opmerking terug als het niet klopte, anders niets. */
function verwerkEigenSein(sein: Sein, { ik, volgorde }: Plek): string {
  if (sein === 'onleesbaar') return 'Dat staat niet op de kaart. Wacht even en begin opnieuw.';
  if (volgorde.length === 0) return '';
  if (sein !== 'roep') return 'Nu is er maar één teken nodig: lang kort lang.';
  const { nr, keten: stap } = spel.fase;
  if (volgorde[stap] === ik) {
    void ketenVerder(spel.code, nr, stap);
    return '';
  }
  return volgorde.slice(stap).includes(ik) ? 'Nog niet. Wacht tot het teken bij jou is.' : '';
}

export function bouwLamp(): Deel {
  const { nr } = spel.fase;
  const scene = lampSceneVan(nr);
  const { keten, ik } = spel;
  const plek: Plek = {
    ik,
    isEerste: keten[0] === ik,
    isLaatste: keten.at(-1) === ik,
    volgorde: zendVolgorde(keten, nr),
  };
  const buren = burenVan(keten, ik);
  const links = bouwRaam('links', buren.links);
  const rechts = bouwRaam('rechts', buren.rechts);
  const bijlage = scene.bijlage?.();
  /** Een opmerking over je eigen sein gaat voor op de gewone melding. */
  let opmerking = '';
  let vorigeStap = spel.fase.keten;

  const titel = maak('h1', { id: 'lamp-titel' });
  const klok = maak('p', { id: 'lamp-klok', class: 'zacht' });
  const melding = maak('p', { id: 'melding', role: 'status' });
  const verderop = maak('p', { class: 'zacht verderop' });
  const eigenReeks = maak('span', {
    id: 'eigen-reeks',
    class: 'reeks',
    role: 'img',
    'aria-label': 'Nog niets gezonden',
  });
  const lampKnop = maak('button', { type: 'button', id: 'lamp', class: 'lamp' }, 'Lamp');

  const zender = koppelZender({
    knop: lampKnop,
    begin: spel.lampen[ik] ?? null,
    nu: serverNu,
    laatsteNummer: () => spel.lampen[ik]?.n ?? 0,
    zend: lamp => void zendLamp(spel.code, ik, lamp),
    toon: reeks => {
      schrijfReeks(eigenReeks, reeks);
      if (reeks) opmerking = '';
    },
    gesloten: sein => {
      opmerking = verwerkEigenSein(sein, plek) || opmerking;
      ververs();
    },
  });
  zender.wis();

  function ververs(): void {
    // Iemand gaf het teken door: een oude opmerking klopt dan niet meer.
    if (spel.fase.keten !== vorigeStap) opmerking = '';
    vorigeStap = spel.fase.keten;
    const kop = scene.kop(plek);
    zetTekst(titel, kop.titel);
    zetTekst(klok, kop.klok);
    document.body.classList.toggle('praten', !!kop.praten);
    bijlage?.ververs?.();
    zetTekst(melding, opmerking || scene.melding(plek));
    zetTekst(verderop, verderopTekst([ik, buren.links, buren.rechts]));
  }
  ververs();

  return {
    el: maak(
      'section',
      { class: `lampscherm${nr === FASE.STEMPELS ? ' met-tekens' : ''}`, id: 'scherm-lamp' },
      maak('div', { class: 'lamp-kop' }, titel, klok),
      maak('div', { class: 'buren' }, links.el, rechts.el),
      maak('p', { id: 'opdracht', class: 'opdracht' }, scene.opdracht(plek)),
      bijlage?.el,
      seinkaart(),
      maak(
        'div',
        { class: 'zenden' },
        melding,
        eigenReeks,
        lampKnop,
        maak('span', { class: 'zacht' }, 'Tik is kort, inhouden is lang'),
        verderop,
      ),
    ),
    ververs,
    ontvangLamp: (post, lamp) => {
      if (post === buren.links) links.ontvanger?.ontvang(lamp);
      if (post === buren.rechts) rechts.ontvanger?.ontvang(lamp);
    },
    ruimOp: () => {
      zender.wis();
      links.ontvanger?.nieuweFase(Infinity);
      rechts.ontvanger?.nieuweFase(Infinity);
      document.body.classList.remove('praten');
    },
  };
}
