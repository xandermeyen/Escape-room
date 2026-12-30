import '../../../shared/js/sentry.ts';
import { sluitSessie, haalTijden } from '../../../shared/js/session.ts';
import {
  luisterNaarRapport,
  diendRapportIn,
  registreerFoutRapport,
  bewaarFoutVelden,
  zetConcept,
  type RapportInhoud,
} from './kamer14-rapport.ts';
import { beoordeelAntwoord, sessieUitUrl, type Beoordeling } from '../../../shared/js/utils.ts';
import { KAMER14_ANTWOORD_HASHES, KAMER14_ANTWOORD_REGELS } from './kamer14-config.ts';
import { formateerTijd, TIJDSLIMIET_MS } from '../../../shared/js/timer.ts';
import { koppelReviewFormulier } from '../../../shared/js/review-form.ts';
import { koppelDeelKnop } from '../../../shared/js/deel.ts';
import { speelStem, hervatAudio } from './audio.ts';
import { haalDuren, percentielSneller, prestatieTekst } from '../../../shared/js/verdeling.ts';
import {
  bewaarFoutePogingen,
  leesFoutePogingen,
  MAX_FOUTE_POGINGEN,
  volgendeStap,
} from './einde-verloop.ts';
import { EINDES, isKeuze, type EindeId } from './eindes.ts';
import { meetSpel } from '../../../shared/js/meet.ts';
import { foutVeldenBijPoging } from './rapport-velden.ts';

// ── Sessie ophalen (redirect + stop als die ontbreekt) ────
const sessie = sessieUitUrl();

const rapportSessieLabel = document.getElementById('rapport-sessie-label');
if (rapportSessieLabel) rapportSessieLabel.textContent = sessie;

const statPuzzels = document.getElementById('stat-puzzels');
if (statPuzzels) statPuzzels.textContent = '7/7';

// ── Scherm-overgangen ─────────────────────────────────────
function toonScherm(id: string): void {
  document.querySelectorAll('.einde-scherm').forEach(s => s.classList.remove('actief'));
  const doel = document.getElementById(id);
  if (doel) {
    doel.classList.add('actief');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

// ── Validatie ─────────────────────────────────────────────
// Antwoorden staan als SHA-256 hash in de bundle, niet als plain-text.
// Het veld "tijdstip" bewaart wanneer Lena terugkomt (regel "terug").
const VELD_REGEL: Record<string, string> = {
  bestemming: 'bestemming',
  wie: 'wie',
  vervoer: 'vervoer',
  tijdstip: 'terug',
};
const VELDEN = Object.keys(VELD_REGEL);

function beoordeelVeld(veld: string, waarde: string): Promise<Beoordeling> {
  const regel = VELD_REGEL[veld] ?? '';
  return beoordeelAntwoord(
    waarde,
    KAMER14_ANTWOORD_HASHES[regel] ?? [],
    KAMER14_ANTWOORD_REGELS[regel],
  );
}

const waarde = (veld: string) =>
  (document.getElementById(`r-${veld}`) as HTMLInputElement | null)?.value.trim() ?? '';

/** Gewone hulptekst per vraag, zoals ze in de HTML staat. */
const HULPTEKST = new Map(
  VELDEN.map(v => [v, document.getElementById(`fout-${v}`)?.textContent.trim() ?? '']),
);

/** Duidt een vraag aan. Zonder `tekst` verschijnt de gewone hulptekst. */
function markeer(veld: string, fout: boolean, tekst?: string): void {
  document.getElementById(`r-${veld}`)?.classList.toggle('fout', fout);
  const hulp = document.getElementById(`fout-${veld}`);
  hulp?.classList.toggle('zichtbaar', fout);
  const gewoon = tekst ?? HULPTEKST.get(veld);
  if (hulp && gewoon !== undefined) hulp.textContent = gewoon;
}

const bijnaTekst = (veld: string) =>
  document.getElementById(`fout-${veld}`)?.dataset['bijna'] ?? '';

function toonValidatie(tekst: string): void {
  const el = document.getElementById('rapport-validatie-bericht');
  if (!el) return;
  el.textContent = tekst;
  el.classList.add('zichtbaar');
}

// ── Terug naar de eigen kamer ─────────────────────────────
// De hulpteksten sturen spelers terug naar hun documenten. Wat al ingevuld is,
// staat in rapport/concept en komt dus terug als ze het rapport weer openen.
const rol = new URLSearchParams(window.location.search).get('rol');
const terugLink = document.getElementById('rapport-terug') as HTMLAnchorElement | null;
if (terugLink && (rol === 'a' || rol === 'b')) {
  terugLink.href = `speler-${rol}.html?sessie=${encodeURIComponent(sessie)}`;
  terugLink.hidden = false;
}

function gekozen(): string | null {
  return document.querySelector<HTMLInputElement>('input[name="keuze"]:checked')?.value ?? null;
}

// ── Rapport indienen ──────────────────────────────────────
// Eén beoordeling tegelijk: een dubbelklik of twee keer Enter mag geen
// tweede foute poging tellen (dat sprong meteen naar het einde "Vermist").
let bezigMetIndienen = false;

/**
 * Telt een fout rapport voor de hele sessie (Firebase), zodat beide spelers
 * samen twee kansen hebben en hetzelfde einde zien. De lokale teller blijft
 * als vangnet: lukt de server niet, dan telt dit toestel zelf verder.
 */
/** Pogingen (1, 2) waarvan de foute vragen op dit toestel al aangeduid zijn. */
const getoondePogingen = new Set<number>();

async function telFoutRapport(): Promise<number> {
  const lokaal = leesFoutePogingen(sessie) + 1;
  bewaarFoutePogingen(sessie, lokaal);
  try {
    return Math.max(lokaal, await registreerFoutRapport(sessie));
  } catch (err) {
    console.error('Fout rapport registreren mislukt:', err);
    return lokaal;
  }
}

async function diendIn(): Promise<void> {
  if (eindeGetoond) return;
  if (bezigMetIndienen) return;
  bezigMetIndienen = true;
  try {
    await beoordeelEnDienIn();
  } finally {
    bezigMetIndienen = false;
  }
}

async function beoordeelEnDienIn(): Promise<void> {
  const validatieBericht = document.getElementById('rapport-validatie-bericht');
  const waarschuwing = document.getElementById('an-waarschuwing');
  validatieBericht?.classList.remove('zichtbaar');

  // Zonder keuze sturen we niets: dat telt niet als foute poging.
  const keuze = gekozen();
  markeer('keuze', !keuze);
  if (!keuze) return;

  // Een lege vraag is vergeten, niet fout: dat kost geen kans.
  const leeg = VELDEN.filter(veld => !waarde(veld));
  if (leeg.length > 0) {
    VELDEN.forEach(veld => markeer(veld, leeg.includes(veld), 'Deze vraag is nog leeg.'));
    toonValidatie('Vul eerst alle vragen in. Dit kost geen kans.');
    return;
  }

  const foutVelden: string[] = [];
  let echtFout = false;
  for (const veld of VELDEN) {
    const oordeel = await beoordeelVeld(veld, waarde(veld));
    const bijna = oordeel === 'bijna';
    markeer(veld, oordeel !== 'juist', bijna ? bijnaTekst(veld) : undefined);
    if (oordeel !== 'juist') foutVelden.push(veld);
    if (oordeel === 'fout') echtFout = true;
  }

  // Alles klopt of zit er vlakbij: een tip, zonder dat het een kans kost.
  if (foutVelden.length > 0 && !echtFout) {
    toonValidatie('Bijna juist. Vul de aangeduide vragen aan. Dit kost geen kans.');
    return;
  }

  if (foutVelden.length > 0) {
    const fouten = await telFoutRapport();
    getoondePogingen.add(fouten);
    // Enkel welke vragen fout waren, voor de andere speler en het host-paneel.
    bewaarFoutVelden(sessie, fouten, foutVelden).catch((err: unknown) =>
      console.error('Foute vragen bewaren mislukt:', err),
    );
    if (volgendeStap(fouten - 1, false) === 'politie') {
      toonVermist();
      return;
    }
    waarschuwing?.classList.add('zichtbaar');
    toonValidatie('Kijk de aangeduide vragen na.');
    waarschuwing?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  waarschuwing?.classList.remove('zichtbaar');

  const btn = document.getElementById('btn-indienen') as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = 'An leest het rapport…';

  const inhoud: RapportInhoud = {
    bestemming: waarde('bestemming'),
    wie: waarde('wie'),
    vervoer: waarde('vervoer'),
    tijdstip: waarde('tijdstip'),
    conclusie: keuze,
  };

  try {
    await diendRapportIn(sessie, inhoud);
    await sluitSessie(sessie); // sessie deactiveren zodat ze niet eeuwig actief blijft
    // luisterNaarRapport vangt de statuswijziging op en toont het einde
  } catch (err) {
    console.error('Firebase fout bij indienen rapport:', err);
    btn.disabled = false;
    btn.textContent = 'Geef het rapport aan An';
    toonValidatie('Verbindingsfout. Probeer opnieuw.');
  }
}

document.getElementById('btn-indienen')?.addEventListener('click', () => void diendIn());
VELDEN.forEach(veld => {
  document.getElementById(`r-${veld}`)?.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') void diendIn();
  });
});

// ── Het einde ─────────────────────────────────────────────
let eindeGetoond: EindeId | null = null;
let eindeAudio: HTMLAudioElement | null = null;

function speelEinde(id: EindeId): void {
  hervatAudio();
  eindeAudio?.pause();
  const delen = EINDES[id].audio;
  const speel = (i: number) => {
    const deel = delen[i];
    if (!deel) return;
    eindeAudio = speelStem(deel.karakter, deel.bestand);
    eindeAudio.addEventListener('ended', () => speel(i + 1), { once: true });
  };
  speel(0);
}

function toonEinde(id: EindeId): void {
  if (eindeGetoond) return;
  eindeGetoond = id;
  const einde = EINDES[id];
  const titel = document.getElementById('einde-titel');
  const tijd = document.getElementById('einde-tijd');
  const tekst = document.getElementById('einde-tekst');
  if (titel) titel.textContent = einde.titel;
  if (tijd) tijd.textContent = einde.tijd;
  if (tekst) {
    tekst.replaceChildren(
      ...einde.alineas.map(a => {
        const p = document.createElement('p');
        p.textContent = a;
        return p;
      }),
    );
  }
  document.getElementById('scherm-einde')?.setAttribute('data-einde', id);
  toonScherm('scherm-einde');
  // Wie net indiende, klikte al: dan mag het geluid meteen spelen.
  speelEinde(id);
}

document.getElementById('btn-einde-luister')?.addEventListener('click', () => {
  if (eindeGetoond) speelEinde(eindeGetoond);
});
document.getElementById('btn-einde-verder')?.addEventListener('click', () => {
  eindeAudio?.pause();
  toonScherm('scherm-slot');
});

function toonVermist(): void {
  if (eindeGetoond) return;
  toonEinde('vermist');
  meetSpel('game_fail', sessie, { reden: 'politie' });
  // Er komt geen rapport meer: de sessie sluiten zodat ze niet actief blijft.
  sluitSessie(sessie).catch((err: unknown) => console.error('Sessie sluiten mislukt:', err));
}

document.getElementById('btn-terug-lobby')?.addEventListener('click', () => {
  window.location.href = '../../index.html';
});

// ── Eindstatistieken ──────────────────────────────────────
// Onderzoekstijd en marge worden berekend uit timerGestart en
// rapport.tijdstip (beide serverTimestamps in Firebase).
let statsGeladen = false;
let deelDuur: string | null = null; // gezet zodra de stats geladen zijn

async function vulStats(): Promise<void> {
  if (statsGeladen) return;
  statsGeladen = true;

  try {
    const { timerGestart, rapportTijdstip } = await haalTijden(sessie);
    if (!timerGestart || !rapportTijdstip) return; // geen data, blok blijft verborgen

    const duurMs = Math.max(0, rapportTijdstip - timerGestart);
    const margeMs = Math.max(0, TIJDSLIMIET_MS - duurMs);
    deelDuur = formateerTijd(duurMs);

    const duurEl = document.getElementById('stat-onderzoekstijd');
    const margeEl = document.getElementById('stat-resttijd');
    if (duurEl) duurEl.textContent = formateerTijd(duurMs);
    if (margeEl) margeEl.textContent = formateerTijd(margeMs);

    const blok = document.getElementById('slot-stats');
    if (blok) blok.style.display = 'flex';

    // "Sneller dan X% van de groepen", als er genoeg afgeronde sessies zijn.
    const tekst = prestatieTekst(percentielSneller(duurMs, await haalDuren('kamer-14')));
    const prestatie = document.getElementById('slot-prestatie');
    if (tekst && prestatie) {
      prestatie.textContent = tekst;
      prestatie.hidden = false;
    }
  } catch (err) {
    console.error('Eindstatistieken laden mislukt:', err);
  }
}

// ── Review achterlaten (gedeeld formulier) ────────────────
koppelReviewFormulier('kamer-14', sessie);

// ── Resultaat delen ───────────────────────────────────────
koppelDeelKnop('btn-deel-resultaat', () =>
  deelDuur
    ? `Wij losten Kamer 14 op in ${deelDuur} 🕵️ Gratis online escape room over de Geelse gezinsverpleging: https://bureau-x.be/kamer-14/`
    : 'Wij losten Kamer 14 op 🕵️ Gratis online escape room over de Geelse gezinsverpleging: https://bureau-x.be/kamer-14/',
);

// ── Fout rapport van de andere speler ─────────────────────
// Diende de andere speler het rapport in en klopte het niet, dan duiden we
// hier dezelfde vragen aan, zodat beide schermen tonen wat An aanstreepte.
function toonFoutVanTeamgenoot(velden: string[], poging: number): void {
  if (getoondePogingen.has(poging) || velden.length === 0) return;
  // Eén keer per poging: elke toetsaanslag van de ander komt hier ook langs.
  getoondePogingen.add(poging);
  VELDEN.forEach(veld => markeer(veld, velden.includes(veld)));
  toonValidatie('Kijk de aangeduide vragen na.');
}

// ── Eén gezamenlijk rapport ───────────────────────────────
// Wat een speler typt of kiest, staat meteen ook op het scherm van de ander
// (rapport/concept). Zo vullen ze samen één rapport in in plaats van elk een
// eigen versie, die samen de twee kansen opgebruiken. Een veld waarin je zelf
// aan het typen bent, overschrijven we niet; per veld wint wie het laatst typte.
const VERZEND_NA_MS = 300;
const wachtend = new Map<string, ReturnType<typeof setTimeout>>();

function deelVeld(veld: keyof RapportInhoud, waarde: string): void {
  clearTimeout(wachtend.get(veld));
  wachtend.delete(veld);
  zetConcept(sessie, veld, waarde).catch((err: unknown) =>
    console.error('Rapport delen mislukt:', err),
  );
}

VELDEN.forEach(veld => {
  const input = document.getElementById(`r-${veld}`) as HTMLInputElement | null;
  if (!input) return;
  const naam = veld as keyof RapportInhoud;
  input.addEventListener('input', () => {
    clearTimeout(wachtend.get(veld));
    wachtend.set(
      veld,
      setTimeout(() => deelVeld(naam, input.value), VERZEND_NA_MS),
    );
  });
  // Bij het verlaten van het veld meteen versturen, ook als er nog een timer liep.
  input.addEventListener('blur', () => {
    if (wachtend.has(veld)) deelVeld(naam, input.value);
  });
});

document.querySelectorAll<HTMLInputElement>('input[name="keuze"]').forEach(radio => {
  radio.addEventListener('change', () => {
    if (radio.checked) deelVeld('conclusie', radio.value);
  });
});

function toonConcept(concept: Partial<Record<string, unknown>> | undefined): void {
  if (!concept) return;
  for (const veld of VELDEN) {
    const input = document.getElementById(`r-${veld}`) as HTMLInputElement | null;
    const waarde = concept[veld];
    if (!input || typeof waarde !== 'string') continue;
    if (input === document.activeElement || wachtend.has(veld)) continue;
    if (input.value !== waarde) input.value = waarde;
  }
  const keuze = concept.conclusie;
  if (typeof keuze === 'string' && !wachtend.has('conclusie')) {
    const radio = document.querySelector<HTMLInputElement>(
      `input[name="keuze"][value="${CSS.escape(keuze)}"]`,
    );
    if (radio && !radio.checked) {
      radio.checked = true;
      markeer('keuze', false);
    }
  }
}

// ── Firebase: luisteren naar rapport-status ───────────────
// Ook de foute rapporten komen hier binnen: dient de andere speler een fout
// rapport in, dan ziet iedereen de waarschuwing van An, en na twee keer fout
// krijgt iedereen het einde "Vermist".
luisterNaarRapport(sessie, rapport => {
  if (eindeGetoond) return;
  toonConcept(rapport?.concept);
  if (!rapport?.ingediend) {
    const fouten = typeof rapport?.fouten === 'number' ? rapport.fouten : 0;
    if (fouten >= MAX_FOUTE_POGINGEN) toonVermist();
    else if (fouten > 0) {
      document.getElementById('an-waarschuwing')?.classList.add('zichtbaar');
      toonFoutVanTeamgenoot(foutVeldenBijPoging(rapport, fouten), fouten);
    }
    return;
  }
  const keuze = rapport.inhoud?.conclusie;
  toonEinde(isKeuze(keuze) ? keuze : 'morgen');
  meetSpel('game_complete', sessie, { keuze: isKeuze(keuze) ? keuze : 'onbekend' });
  void vulStats();
});

// Eerder twee keer fout ingediend op dit toestel (bv. na herladen): vermist.
if (leesFoutePogingen(sessie) >= MAX_FOUTE_POGINGEN) toonVermist();
