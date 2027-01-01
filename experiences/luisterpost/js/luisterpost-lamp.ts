/**
 * luisterpost-lamp.ts: de lamp zelf.
 *
 * Het toestel van de zender bepaalt of een flits kort of lang was en stuurt dat
 * als letter door. Een trage verbinding kan ze dus nooit verwisselen. De
 * ontvanger speelt de letters af op een vast tempo.
 */
import {
  LANG_VANAF_MS,
  MAX_FLITSEN,
  SLUIT_NA_MS,
  leesReeks,
  nieuweFlitsen,
  type Sein,
} from './luisterpost-regels.ts';
import type { Lamp } from './luisterpost-stand.ts';

// ── Zenden ────────────────────────────────────────────────
interface ZenderOpties {
  knop: HTMLButtonElement;
  begin: Lamp | null;
  nu: () => number;
  /** Hoogste volgnummer van deze post tot nu toe: een ander toestel kan hier ook seinen. */
  laatsteNummer?: () => number;
  /** Bij elke flits en bij het sluiten: naar de anderen. */
  zend: (lamp: Lamp) => void;
  /** Voor het eigen scherm. */
  toon: (reeks: string) => void;
  gesloten: (sein: Sein) => void;
}

export function koppelZender(o: ZenderOpties): { wis: () => void } {
  let lamp: Lamp = { r: '', n: 0, dicht: true, t: 0, cijfer: 0, onleesbaar: 0, ...o.begin };
  let ingedrukt: number | null = null;
  let sluiter: ReturnType<typeof setTimeout> | undefined;

  function sluit(): void {
    clearTimeout(sluiter);
    if (lamp.dicht) return;
    const sein = leesReeks(lamp.r);
    lamp = {
      ...lamp,
      dicht: true,
      cijfer: typeof sein === 'number' ? sein : lamp.cijfer,
      onleesbaar: lamp.onleesbaar + (sein === 'onleesbaar' ? 1 : 0),
    };
    o.zend(lamp);
    o.gesloten(sein);
  }

  function neer(): void {
    if (ingedrukt !== null || o.knop.disabled) return;
    clearTimeout(sluiter);
    ingedrukt = performance.now();
    o.knop.classList.add('aan');
  }

  function op(): void {
    if (ingedrukt === null) return;
    const letter = performance.now() - ingedrukt >= LANG_VANAF_MS ? 'L' : 'K';
    ingedrukt = null;
    o.knop.classList.remove('aan');
    lamp = lamp.dicht
      ? {
          ...lamp,
          r: letter,
          n: Math.max(lamp.n, o.laatsteNummer?.() ?? 0) + 1,
          dicht: false,
          t: o.nu(),
        }
      : { ...lamp, r: lamp.r + letter, t: o.nu() };
    o.toon(lamp.r);
    o.zend(lamp);
    if (lamp.r.length >= MAX_FLITSEN) sluit();
    else sluiter = setTimeout(sluit, SLUIT_NA_MS);
  }

  o.knop.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    // Zo blijft de knop van ons, ook als de vinger even afglijdt.
    o.knop.setPointerCapture?.(e.pointerId);
    neer();
  });
  o.knop.addEventListener('pointerup', op);
  o.knop.addEventListener('pointercancel', op);
  o.knop.addEventListener('blur', op);
  // Lang inhouden opent op gsm anders een menu.
  o.knop.addEventListener('contextmenu', e => e.preventDefault());
  o.knop.addEventListener('keydown', e => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) neer();
  });
  o.knop.addEventListener('keyup', e => {
    if (e.key === ' ' || e.key === 'Enter') op();
  });

  return {
    /** Nieuwe fase: een halve reeks van daarnet telt niet meer mee. */
    wis: () => {
      clearTimeout(sluiter);
      ingedrukt = null;
      o.knop.classList.remove('aan');
      lamp = { ...lamp, dicht: true };
      o.toon('');
    },
  };
}

// ── Ontvangen ─────────────────────────────────────────────
const DUUR = { K: 220, L: 700 } as const;
/** Met de pauze erbij blijft dit onder drie flitsen per seconde. */
const TUSSEN_MS = 240;

interface OntvangerOpties {
  nu: () => number;
  /** Staat het raam aan of uit? */
  licht: (aan: boolean) => void;
  /** De reeks tot nu toe, en of ze af is. */
  reeks: (r: string, dicht: boolean) => void;
  vertraging: (ms: number) => void;
  /** Minder beweging gevraagd: geen geflits, alleen de streepjes. */
  zonderFlits: boolean;
}

export function maakOntvanger(o: OntvangerOpties): {
  ontvang: (lamp: Lamp | null) => void;
  nieuweFase: (start: number) => void;
} {
  let vanaf = 0;
  let gezien = { n: -1, aantal: 0 };
  let eerste = true;
  let laatste: Lamp | null = null;
  let getoond = '';
  let rij: ('K' | 'L')[] = [];
  let bezig: ReturnType<typeof setTimeout> | undefined;

  const klaar = () => o.reeks(getoond, laatste?.dicht === true && rij.length === 0);

  function speel(): void {
    if (bezig !== undefined) return;
    const flits = rij[0];
    if (!flits) return klaar();
    o.licht(!o.zonderFlits);
    bezig = setTimeout(() => {
      o.licht(false);
      getoond += flits;
      rij.shift();
      klaar();
      bezig = setTimeout(() => {
        bezig = undefined;
        speel();
      }, TUSSEN_MS);
    }, DUUR[flits]);
  }

  function wis(): void {
    clearTimeout(bezig);
    bezig = undefined;
    rij = [];
    getoond = '';
    o.licht(false);
    o.reeks('', false);
  }

  return {
    /**
     * Een nieuwe fase begint met lege ramen. Wat al bij deze fase hoort blijft
     * staan: na herladen, of als een lichtsein net voor de fasewissel aankwam.
     */
    nieuweFase: start => {
      vanaf = start;
      if (laatste && laatste.t < start) wis();
    },
    ontvang: lamp => {
      const wasEerste = eerste;
      eerste = false;
      if (!lamp) return;
      const vers = nieuweFlitsen(gezien, lamp);
      if (lamp.n !== gezien.n) wis();
      gezien = { n: lamp.n, aantal: lamp.r.length };
      laatste = lamp;
      if (wasEerste) {
        // Net geladen: toon wat er stond, speel het niet opnieuw af.
        if (lamp.t < vanaf) return;
        getoond = lamp.r;
        klaar();
        return;
      }
      if (vers) o.vertraging(o.nu() - lamp.t);
      rij.push(...([...vers] as ('K' | 'L')[]));
      speel();
    },
  };
}
