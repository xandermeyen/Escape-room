/**
 * luisterpost.ts: het prototype van De Luisterpost, alles op één pagina.
 *
 * Verloop: post kiezen, de lamp oefenen (P0), even praten, de eerste klik,
 * afspreken, de vrije deur (P3) en een korte terugblik. De stand komt volledig
 * uit Firebase, dus herladen of een ander toestel nemen kan op elk moment.
 */
import '../../../shared/js/sentry.ts';
import { requireEl } from '../../../shared/js/utils.ts';
import { authReady } from '../../../shared/js/auth.ts';
import { koppelServerTijd, serverNu } from '../../../shared/js/timer.ts';
import {
  claimRol,
  haalAantalSpelers,
  luisterNaarRollen,
  markeerGeopend,
  normaliseerSessieCode,
  valideerSessie,
} from '../../../shared/js/session.ts';
import {
  AFSPREKEN_MS,
  DEUREN,
  FASE,
  FOUT_WACHT_MS,
  KLIK_MS,
  POST_NAMEN,
  burenVan,
  isPost,
  ketenVoor,
  leesReeks,
  praatDuur,
  soldatenBij,
  stilteStand,
  vatSamen,
  zendVolgorde,
  type Fase,
  type Post,
  type Sein,
} from './luisterpost-regels.ts';
import {
  bewaarMening,
  bewaarMeting,
  haalStand,
  ketenVerder,
  kiesDeur,
  luisterNaarFase,
  luisterNaarKeuze,
  luisterNaarLamp,
  luisterNaarStand,
  naarVolgendeFase,
  zendLamp,
  type Keuze,
  type Stand,
} from './luisterpost-sessie.ts';
import { koppelZender, maakOntvanger } from './luisterpost-lamp.ts';
import { klik } from './luisterpost-geluid.ts';
import { houdSchermWakker, kopieer, maakReeks, schrijfReeks, zet } from './luisterpost-scherm.ts';

const params = new URLSearchParams(location.search);
const code = normaliseerSessieCode(params.get('sessie') ?? '');

const SCHERMEN = ['fout', 'lobby', 'praten', 'lamp', 'klaar'] as const;
function toon(naam: (typeof SCHERMEN)[number]): void {
  for (const s of SCHERMEN) requireEl(`scherm-${s}`).hidden = s !== naam;
}

function toonFout(tekst?: string): void {
  if (tekst) requireEl('fout-tekst').textContent = tekst;
  toon('fout');
}

async function start(): Promise<void> {
  if (!code) return toonFout();
  await authReady;
  if (!(await valideerSessie(code))) return toonFout('Deze sessie bestaat niet of is gesloten.');
  const stand = await haalStand(code);
  if (!stand) return toonFout('Deze code hoort bij een ander spel van Bureau X.');
  void markeerGeopend(code);
  await koppelServerTijd();

  const keten = ketenVoor(await haalAantalSpelers(code));
  const gevraagd = params.get('post');
  const post =
    isPost(gevraagd) && keten.includes(gevraagd) ? gevraagd : await kiesPost(keten, stand);
  speel(keten, post, stand);
}

// ── Lobby ─────────────────────────────────────────────────
/** Laat een post kiezen. Een bezette post kan je overnemen, bv. op een ander toestel. */
function kiesPost(keten: Post[], stand: Stand): Promise<Post> {
  toon('lobby');
  if (stand.fase.nr !== FASE.LOBBY) {
    requireEl('lobby-stand').textContent = 'Het spel is al bezig. Neem de post over die je had.';
  }
  requireEl('btn-start').hidden = true;
  return new Promise(klaar => {
    const stop = luisterNaarRollen(code, rollen => {
      requireEl('posten').replaceChildren(
        ...keten.map(p => {
          const knop = document.createElement('button');
          knop.type = 'button';
          knop.className = 'knop';
          const bezet = rollen[p] === 'bezet';
          knop.dataset.post = p;
          knop.append(
            postNaam(p, keten),
            Object.assign(document.createElement('span'), {
              className: 'zacht',
              textContent: bezet ? 'Bezet, overnemen' : 'Vrij',
            }),
          );
          knop.addEventListener('click', () => {
            knop.disabled = true;
            void neem(p).then(() => {
              stop();
              klaar(p);
            });
          });
          const li = document.createElement('li');
          li.append(knop);
          return li;
        }),
      );
    });
  });
}

async function neem(p: Post): Promise<void> {
  // Al bezet is geen probleem: dan neem je de post over.
  await claimRol(code, p).catch(() => false);
  params.set('post', p);
  history.replaceState(null, '', `?${params.toString()}`);
}

function postNaam(p: Post, keten: Post[]): string {
  return p === 'pastorie' && keten.length === 3 ? 'Seinhuis en pastorie' : POST_NAMEN[p];
}

// ── Het spel ──────────────────────────────────────────────
function speel(keten: Post[], ik: Post, begin: Stand): void {
  const naam = (p: Post) => postNaam(p, keten);
  const buren = burenVan(keten, ik);
  const eerste = keten[0] === ik;
  const laatste = keten.at(-1) === ik;
  const zonderFlits = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let fase: Fase = begin.fase;
  let keuze: Keuze | null = begin.keuze ?? null;
  let bezet = 0;
  let melding = '';
  let getekend = -1;
  let laatsteDuw = 0;
  let ketenKlaarOp = 0;
  const vertragingen: number[] = [];

  requireEl('kop-post').textContent = naam(ik);
  houdSchermWakker();

  // ── Buren ──
  const ontvangers = (['links', 'rechts'] as const).map(kant => {
    const el = requireEl(`buur-${kant}`);
    const buur = buren[kant];
    zet(el, '.naam', buur ? naam(buur) : '');
    zet(el, '.leeg', buur ? '' : 'Hier is niemand');
    if (!buur) {
      el.style.visibility = 'hidden';
      return null;
    }
    const raam = el.querySelector('.raam');
    const balk = el.querySelector<HTMLElement>('.reeks');
    const ontvanger = maakOntvanger({
      nu: serverNu,
      zonderFlits,
      licht: aan => raam?.classList.toggle('aan', aan),
      reeks: (r, dicht) => {
        if (balk) schrijfReeks(balk, r);
        zet(el, '.leeg', r && dicht && leesReeks(r) === 'onleesbaar' ? 'onleesbaar' : '');
      },
      vertraging: ms => vertragingen.push(ms),
    });
    luisterNaarLamp(code, buur, ontvanger.ontvang);
    return ontvanger;
  });

  // ── Eigen lamp ──
  const lampKnop = requireEl<HTMLButtonElement>('lamp');
  const zender = koppelZender({
    knop: lampKnop,
    begin: begin.lamp?.[ik] ?? null,
    nu: serverNu,
    zend: lamp => void zendLamp(code, ik, lamp),
    toon: r => {
      schrijfReeks(requireEl('eigen-reeks'), r);
      if (r) melding = '';
    },
    gesloten: sein => {
      verwerkEigen(sein);
      teken();
    },
  });

  function verwerkEigen(sein: Sein): void {
    if (sein === 'onleesbaar') {
      melding = 'Dat staat niet op de kaart. Wacht even en begin opnieuw.';
      return;
    }
    const volgorde = zendVolgorde(keten, fase.nr);
    if (volgorde.length === 0) return;
    if (sein !== 'roep') melding = 'Nu is er maar één teken nodig: lang kort lang.';
    else if (volgorde[fase.keten] === ik) void ketenVerder(code, fase.nr, fase.keten);
    else if (volgorde.slice(fase.keten).includes(ik))
      melding = 'Nog niet. Wacht tot het teken bij jou is.';
  }

  // ── Tekenen ──
  /** Eén keer bij het begin van elke fase. */
  function tekenFase(): void {
    melding = '';
    ketenKlaarOp = 0;
    zender.wis();
    ontvangers.forEach(o => o?.nieuweFase(fase.start));
    const stil = fase.nr === FASE.KLIK || fase.nr === FASE.DEUR;
    document.body.classList.toggle('stil', stil);

    if (fase.nr === FASE.LOBBY) {
      toon('lobby');
      zet(document, '#lobby-titel', 'Wachten op de rest');
      requireEl('btn-start').hidden = false;
    } else if (fase.nr === FASE.PRATEN || fase.nr === FASE.AFSPREKEN) {
      toon('praten');
      const afspreken = fase.nr === FASE.AFSPREKEN;
      zet(document, '#praat-titel', afspreken ? 'Fons moet weg' : 'Vertel wat je ziet');
      zet(
        document,
        '#praat-tekst',
        afspreken
          ? 'Fons zit nog in de pastorie, en er staan soldaten rond het huis. Eén uitgang is vrij. Straks luistert er weer iemand mee, dus spreek nu af hoe jullie het nummer doorgeven.'
          : 'Wat staat er in jouw kamer? Vertel het om de beurt, en vraag door bij elkaar.',
      );
      const vak = requireEl('praat-vak');
      vak.hidden = afspreken;
      vak.textContent = `Hier komt ${POST_NAMEN[ik].toLowerCase()}. Verzin maar wat er staat.`;
      requireEl('praat-uitgangen').hidden = !afspreken;
      requireEl('btn-klaar').hidden = !afspreken;
      if (afspreken) requireEl('praat-uitgangen').replaceChildren(...uitgangen(false));
    } else if (fase.nr === FASE.KLAAR) {
      toon('klaar');
      tekenKlaar();
    } else {
      toon('lamp');
      if (stil) klik();
      const deur = fase.nr === FASE.DEUR;
      zet(document, '#lamp-titel', deur ? 'Niet praten.' : stil ? 'Klik.' : 'De lamp');
      requireEl('uitgangen').hidden = !deur;
      if (deur) requireEl('uitgangen').replaceChildren(...uitgangen(true));
      zet(document, '#opdracht', opdracht());
      if (stil) lampKnop.focus({ preventScroll: true });
    }
  }

  function opdracht(): string {
    if (fase.nr === FASE.LAMP)
      return 'Geef lang kort lang door tot aan het einde, en weer terug. Praten mag nog.';
    if (fase.nr === FASE.KLIK)
      return 'Er luistert iemand mee. Zeg niets. Laat zien dat je er nog bent en geef het teken door.';
    if (eerste) return 'Jij ziet de soldaten staan. Zend het nummer van de uitgang die vrij is.';
    if (laatste) return 'Fons staat bij jou. Kies zijn uitgang als je zeker bent.';
    return 'Wat links binnenkomt, moet rechts verder.';
  }

  /** De vier uitgangen. Tijdens de stilte ziet de eerste post soldaten, de laatste kiest. */
  function uitgangen(stilte: boolean): HTMLLIElement[] {
    const bewaakt = stilte && eerste ? soldatenBij(begin.vrij) : [];
    return DEUREN.map((deurNaam, i) => {
      const nr = i + 1;
      const li = document.createElement('li');
      const cijfer = Object.assign(document.createElement('b'), { textContent: String(nr) });
      if (stilte && laatste) {
        const knop = document.createElement('button');
        knop.type = 'button';
        knop.className = 'knop';
        knop.dataset.deur = String(nr);
        knop.append(cijfer, deurNaam);
        knop.addEventListener('click', () => {
          void kiesDeur(code, nr, (keuze?.poging ?? 0) + 1);
        });
        li.append(knop);
      } else {
        li.append(cijfer, deurNaam);
        if (bewaakt.includes(nr)) {
          li.append(
            Object.assign(document.createElement('span'), {
              className: 'soldaten',
              textContent: 'soldaten',
            }),
          );
        }
      }
      return li;
    });
  }

  /** Alles wat met de klok of de anderen meeloopt. */
  function teken(): void {
    if (getekend !== fase.nr) {
      getekend = fase.nr;
      tekenFase();
    }
    const verstreken = serverNu() - fase.start;
    const klok = (ms: number) => {
      const s = Math.max(0, Math.ceil(ms / 1000));
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };

    if (fase.nr === FASE.LOBBY) {
      const alle = bezet >= keten.length;
      requireEl<HTMLButtonElement>('btn-start').disabled = !alle;
      requireEl('lobby-stand').textContent = alle
        ? 'Alle posten zijn bezet.'
        : `Jij hebt ${naam(ik).toLowerCase()}. ${bezet} van de ${keten.length} posten zijn bezet.`;
      return;
    }

    const volgorde = zendVolgorde(keten, fase.nr);
    const rond = volgorde.length > 0 && fase.keten >= volgorde.length;
    const aanZet = volgorde[fase.keten];

    if (fase.nr === FASE.LAMP) {
      zet(
        document,
        '#lamp-klok',
        `Stap ${Math.min(fase.keten + 1, volgorde.length)} van ${volgorde.length}`,
      );
      const standaard = rond
        ? 'Het teken ging heen en terug.'
        : aanZet === ik
          ? 'Jij bent aan zet: lang kort lang.'
          : `${aanZet ? naam(aanZet) : ''} is aan zet.`;
      zet(document, '#melding', melding || standaard);
      if (rond) {
        ketenKlaarOp ||= Date.now();
        if (Date.now() - ketenKlaarOp > 2000) duw();
      }
    } else if (fase.nr === FASE.PRATEN) {
      if (verstreken >= praatDuur(fase.start)) duw();
    } else if (fase.nr === FASE.KLIK) {
      zet(document, '#lamp-klok', `De lijn is weer vrij over ${klok(KLIK_MS - verstreken)}`);
      const gedaan = !volgorde.slice(fase.keten).includes(ik);
      const standaard = rond
        ? 'Iedereen is er nog.'
        : gedaan
          ? 'Doorgegeven. Blijf stil.'
          : eerste
            ? 'Begin jij maar.'
            : 'Kijk naar je buren.';
      zet(document, '#melding', melding || standaard);
      if (verstreken >= KLIK_MS) duw();
    } else if (fase.nr === FASE.AFSPREKEN) {
      zet(document, '#kop-tijd', klok(AFSPREKEN_MS - verstreken));
      if (verstreken >= AFSPREKEN_MS) duw();
    } else if (fase.nr === FASE.DEUR) {
      tekenDeur(verstreken, klok);
    }
    if (fase.nr !== FASE.AFSPREKEN) zet(document, '#kop-tijd', '');
  }

  function tekenDeur(verstreken: number, klok: (ms: number) => string): void {
    const { praten, nogMs } = stilteStand(verstreken);
    zet(document, '#lamp-titel', praten ? 'Praten mag even.' : 'Niet praten.');
    zet(
      document,
      '#lamp-klok',
      praten ? `Nog ${klok(nogMs)}` : `Even praten mag weer over ${klok(nogMs)}`,
    );
    const goed = keuze?.deur === begin.vrij;
    const wacht = keuze && !goed ? FOUT_WACHT_MS - (serverNu() - keuze.t) : 0;
    let standaard = '';
    if (keuze && goed) standaard = 'Fons is buiten.';
    else if (keuze && wacht > 0)
      standaard = `Soldaten bij uitgang ${keuze.deur}. Fons kan net terug naar binnen.`;
    else if (keuze) standaard = 'Fons wacht. Probeer het opnieuw.';
    zet(document, '#melding', melding || standaard);
    document.querySelectorAll<HTMLButtonElement>('#uitgangen button').forEach(k => {
      k.disabled = goed || wacht > 0;
    });
    if (goed && keuze && serverNu() - keuze.t > 2000) duw();
  }

  function tekenKlaar(): void {
    const meting = vatSamen(vertragingen);
    if (meting) void bewaarMeting(code, ik, meting);
    luisterNaarStand(code, stand => {
      if (!stand) return;
      const pogingen = stand.keuze?.poging ?? 1;
      zet(
        document,
        '#klaar-tekst',
        `Hij nam uitgang ${stand.vrij}, ${DEUREN[stand.vrij - 1]}, ${pogingen === 1 ? 'van de eerste keer' : `na ${pogingen} pogingen`}.`,
      );
      requireEl('terugblik').replaceChildren(
        ...keten.slice(0, -1).map(p => {
          const cijfer = stand.lamp?.[p]?.cijfer ?? 0;
          return rij(naam(p), cijfer ? `zond ${cijfer}` : 'zond geen cijfer');
        }),
        rij(naam(keten.at(-1) as Post), `koos ${stand.keuze?.deur ?? '?'}`),
      );
      requireEl('metingen').replaceChildren(
        ...keten.map(p => {
          const m = stand.meting?.[p];
          return rij(naam(p), m ? `meestal ${m.mediaan} ms, traagst ${m.max} ms` : 'nog niets');
        }),
      );
      const mijn = stand.mening?.[ik];
      document.querySelectorAll<HTMLButtonElement>('#mening button').forEach(k => {
        k.setAttribute('aria-pressed', String(Number(k.dataset.mening) === mijn));
      });
      zet(document, '#mening-dank', mijn ? 'Genoteerd, bedankt.' : '');
    });
  }

  function rij(links: string, rechts: string): HTMLLIElement {
    const li = document.createElement('li');
    for (const t of [links, rechts])
      li.append(Object.assign(document.createElement('span'), { textContent: t }));
    return li;
  }

  /** Vanzelf naar de volgende fase. Elk toestel probeert het, de transactie kiest er één. */
  function duw(): void {
    if (Date.now() - laatsteDuw < 1500) return;
    laatsteDuw = Date.now();
    void naarVolgendeFase(code, fase.nr);
  }

  // ── Knoppen en luisteraars ──
  requireEl('btn-start').addEventListener('click', () => void naarVolgendeFase(code, fase.nr));
  requireEl('btn-klaar').addEventListener('click', () => void naarVolgendeFase(code, fase.nr));
  requireEl('mening').addEventListener('click', e => {
    const waarde = Number((e.target as HTMLElement).dataset?.mening);
    if (waarde) void bewaarMening(code, ik, waarde);
  });

  luisterNaarFase(code, f => {
    if (!f) return;
    // Iemand gaf het teken door: een oude opmerking klopt dan niet meer.
    if (f.keten !== fase.keten) melding = '';
    fase = f;
    teken();
  });
  luisterNaarKeuze(code, k => {
    keuze = k;
    if (getekend >= 0) teken();
  });
  luisterNaarRollen(code, rollen => {
    bezet = keten.filter(p => rollen[p] === 'bezet').length;
    if (fase.nr === FASE.LOBBY) {
      requireEl('posten').replaceChildren(
        ...keten.map(p =>
          rij(naam(p), p === ik ? 'jij' : rollen[p] === 'bezet' ? 'klaar' : 'nog vrij'),
        ),
      );
      if (getekend >= 0) teken();
    }
  });
  setInterval(() => {
    if (getekend >= 0) teken();
  }, 250);
}

// ── Pagina ────────────────────────────────────────────────
requireEl('btn-link').addEventListener('click', e => {
  void kopieer(
    `${location.origin}${location.pathname}?sessie=${encodeURIComponent(code)}`,
    e.currentTarget as HTMLElement,
  );
});
requireEl('seinkaart').replaceChildren(
  ...(
    [
      ['LKL', 'Ben je daar? Ja, zend maar.'],
      ['KKK', 'Een cijfer: 3 keer kort is 3'],
      ['L', 'Begrepen'],
      ['LL', 'Opnieuw, ik ben niet mee'],
    ] as const
  ).map(([r, uitleg]) => {
    const li = document.createElement('li');
    li.append(maakReeks(r), uitleg);
    return li;
  }),
);

void start().catch((err: unknown) => {
  console.error('Luisterpost laden mislukt:', err);
  toonFout('Er is geen verbinding. Herlaad de pagina.');
});
