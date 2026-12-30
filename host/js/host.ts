/**
 * host.ts: één host-paneel voor alle spellen.
 *
 * "Alles" toont de sessies van elk spel en de reviews die nog niet
 * goedgekeurd zijn. Kies je een spel, dan blijft dezelfde lijst staan met
 * enkel dat spel, en komen speldata, reviews en de demo erbij. De keuze staat
 * in het adres (?spel=dua), zodat ook een bladwijzer en de vorige-knop werken.
 *
 * Sessies en reviews worden één keer gelezen. Van spel wisselen vraagt dus
 * niets extra aan Firebase. Wat per spel verschilt, staat in host-spellen.ts.
 */
import '../../shared/js/sentry.ts';
import { ref, update } from 'firebase/database';
import { db } from '../../shared/js/firebase-config.ts';
import { maakSessie, geefRollenVrij, resetDemo } from '../../shared/js/session.ts';
import { koppelHostAuth } from '../../shared/js/host-auth.ts';
import { toonStatus, kopieerNaarKlembord, escHtml, foutTekst } from '../../shared/js/host-ui.ts';
import {
  haalSessies,
  aantalOpgelost,
  puzzelBollenHtml,
  statusBadgeHtml,
  tijdKortHtml,
  lobbyLinkHtml,
  nieuweSessieCode,
  isLangOngeopend,
  type SessieRij,
} from '../../shared/js/host-sessies.ts';
import { koppelSessieLijst } from '../../shared/js/host-sessielijst.ts';
import { maakVerlopenKnop } from '../../shared/js/host-verlopen.ts';
import {
  haalReviews,
  keurReviewGoed,
  reviewKaartHtml,
  reviewSamenvattingHtml,
  type ReviewRij,
} from '../../shared/js/host-reviews.ts';
import { statsDetailHtml, sessieDuurHtml } from '../../shared/js/host-stats.ts';
import { koppelSpeldata } from '../../shared/js/host-speldata.ts';
import { filterOpVersie, huidigeVersie, versieVan } from '../../shared/js/versies.ts';
import type { SessieStats } from '../../shared/js/speldata.ts';
import { werkVerdelingBij } from '../../shared/js/verdeling.ts';
import { isDemoCode } from '../../shared/js/demo.ts';
import { requireEl } from '../../shared/js/utils.ts';
import { koppelActies } from '../../shared/js/acties.ts';
import {
  SPELLEN,
  filtersVoor,
  isNuBezig,
  isUitgespeeld,
  spelUitAdres,
  spelVan,
  zoekSpel,
  type HostSpel,
} from './host-spellen.ts';
import { isGeldigeSessieCode } from '../../shared/js/sessiecode.ts';

let spel: HostSpel | undefined = spelUitAdres(location.search);
let sessies: SessieRij[] = [];
let reviews: ReviewRij[] = [];
let sessiesGeladen = false;
let reviewsGeladen = false;

const vanSpel = (s: HostSpel): SessieRij[] => sessies.filter(r => spelVan(r.data) === s);
const zonderDemo = (rijen: SessieRij[]): SessieRij[] => rijen.filter(r => !isDemoCode(r.code));
const gegevens = (rijen: SessieRij[]) => rijen.map(r => r.data);

/** Een fout in één onderdeel mag de rest van het paneel niet leeg laten. */
function veilig(wat: string, doe: () => void): void {
  try {
    doe();
  } catch (err) {
    console.error(`Host-paneel, ${wat}:`, err);
  }
}

// ── Welk spel ─────────────────────────────────────────────
function kiesSpel(id: string): void {
  const nieuw = zoekSpel(id);
  if (nieuw === spel) return;
  spel = nieuw;
  history.pushState(null, '', nieuw ? `?spel=${nieuw.id}` : location.pathname);
  tekenAlles();
}

window.addEventListener('popstate', () => {
  spel = spelUitAdres(location.search);
  tekenAlles();
});

function tekenAlles(): void {
  document.title = `${spel ? `${spel.naam} - ` : ''}Host - Bureau X`;
  document.body.dataset['spel'] = spel?.id ?? 'alles';
  document.querySelectorAll<HTMLElement>('[data-actie="kies-spel"]').forEach(link => {
    if ((link.dataset['spel'] ?? '') === (spel?.id ?? ''))
      link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelectorAll<HTMLElement>('[data-enkel-spel]').forEach(el => (el.hidden = !spel));
  veilig('nieuwe sessie', bereidNieuweSessieVoor);
  veilig('speldata', tekenSpeldata);
  veilig('extra kaart', tekenExtraKaart);
  veilig('demo', tekenDemo);
  veilig('sessies', maakLijst);
  veilig('reviews', tekenReviews);
  veilig('overzicht', tekenOverzicht);
}

function tekenOverzicht(): void {
  const eigen = spel ? vanSpel(spel) : sessies;
  const bezig = eigen.filter(r => isNuBezig(r)).length;
  requireEl('nu-bezig').textContent = !sessiesGeladen
    ? 'Laden…'
    : bezig === 0
      ? 'Niemand speelt nu'
      : `${bezig} ${bezig === 1 ? 'groep speelt' : 'groepen spelen'} nu`;
  const open = openReviews().length;
  requireEl('reviews-open').textContent = !reviewsGeladen
    ? ''
    : open === 0
      ? 'Geen open reviews'
      : `${open} ${open === 1 ? 'review' : 'reviews'} nog niet goedgekeurd`;
}

// ── Nieuwe sessie ─────────────────────────────────────────
const spelKeuze = requireEl<HTMLSelectElement>('select-spel');
const spelersKeuze = requireEl<HTMLSelectElement>('select-spelers');

/** In "Alles" moet je bewust een spel kiezen, zodat je nooit het verkeerde aanmaakt. */
function bereidNieuweSessieVoor(): void {
  spelKeuze.replaceChildren(
    new Option('Kies een spel', ''),
    ...SPELLEN.map(s => new Option(s.naam, s.id)),
  );
  spelKeuze.value = spel?.id ?? '';
  requireEl('nieuw-klaar').hidden = true;
  toonSpelers();
}

function toonSpelers(): void {
  const gekozen = zoekSpel(spelKeuze.value);
  const keuzes = gekozen?.spelers.keuzes ?? [];
  requireEl('veld-spelers').hidden = keuzes.length < 2;
  spelersKeuze.replaceChildren(...keuzes.map(n => new Option(`${n} spelers`, String(n))));
  if (gekozen) spelersKeuze.value = String(gekozen.spelers.standaard);
}
spelKeuze.addEventListener('change', toonSpelers);

function wisselNieuw(open?: boolean): void {
  const kaart = requireEl('kaart-nieuw');
  kaart.hidden = open === undefined ? !kaart.hidden : !open;
  requireEl('btn-nieuw').setAttribute('aria-expanded', String(!kaart.hidden));
  if (!kaart.hidden) spelKeuze.focus();
}

async function maakSessieAan(): Promise<void> {
  const status = requireEl('status-aanmaken');
  const knop = requireEl<HTMLButtonElement>('btn-aanmaken');
  const klaar = requireEl('nieuw-klaar');
  const eigenVeld = requireEl<HTMLInputElement>('eigen-code');
  const doel = zoekSpel(spelKeuze.value);
  klaar.hidden = true;
  if (!doel) {
    toonStatus(status, 'Kies eerst een spel.', false);
    spelKeuze.focus();
    return;
  }
  const eigen = eigenVeld.value.trim().toUpperCase();
  const code = eigen || nieuweSessieCode(doel.voorvoegsel);
  if (!isGeldigeSessieCode(code) || isDemoCode(code)) {
    toonStatus(
      status,
      'Ongeldige code. Gebruik 3 tot 20 letters, cijfers of koppeltekens, en niet DEMO- vooraan.',
      false,
    );
    return;
  }

  knop.disabled = true;
  try {
    const gelukt = await maakSessie(code, {
      ervaringsId: doel.id,
      puzzelIds: doel.puzzels,
      ...(doel.spelers.keuzes.length > 1 ? { aantalSpelers: Number(spelersKeuze.value) } : {}),
    });
    if (!gelukt) {
      toonStatus(
        status,
        eigen
          ? `Code ${code} bestaat al. Kies een andere.`
          : 'Die code bestond al. Probeer opnieuw.',
        false,
      );
      return;
    }
    eigenVeld.value = '';
    requireEl('nieuw-spel').textContent = doel.naam;
    requireEl('nieuw-code').textContent = code;
    // Veilig: lobbyLinkHtml escapet het adres.
    // eslint-disable-next-line no-unsanitized/property
    requireEl('nieuw-link').innerHTML = lobbyLinkHtml(doel.lobbyPad, code);
    klaar.hidden = false;
    await laadSessies();
  } catch (err) {
    console.error(err);
    toonStatus(status, 'Aanmaken mislukt: ' + foutTekst(err), false);
  } finally {
    knop.disabled = false;
  }
}

// ── Sessielijst ───────────────────────────────────────────
const verlopen = maakVerlopenKnop(() => void laadSessies());
let lijst: ReturnType<typeof koppelSessieLijst> | null = null;
let speldata: ReturnType<typeof koppelSpeldata> | null = null;

function koppen(): string[] {
  return [
    'Code',
    ...(spel ? [] : ['Spel']),
    'Status',
    'Gemaakt',
    ...(spel ? ['Geopend'] : []),
    'Spelers',
    'Puzzels',
    ...(spel?.extraKolom ? [spel.extraKolom.kop] : []),
    'Link',
    'Acties',
  ];
}

/** Verse balk en tabel per spel: kolommen en filters verschillen. */
function maakLijst(): void {
  const balk = requireEl('lijst-balk').cloneNode(false) as HTMLElement;
  const tabel = requireEl('sessie-tabel').cloneNode(false) as HTMLTableElement;
  requireEl('lijst-balk').replaceWith(balk);
  requireEl('sessie-tabel').replaceWith(tabel);
  const rij = tabel.createTHead().insertRow();
  for (const kop of koppen()) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = kop;
    if (kop === 'Acties') th.className = 'kop-acties';
    rij.append(th);
  }
  lijst = koppelSessieLijst({
    balk,
    tabel,
    teller: requireEl('lijst-teller'),
    kolommen: koppen().length,
    filters: filtersVoor(spel),
    rijHtml: veiligeRijHtml,
    uitgespeeld: isUitgespeeld,
  });
  tekenLijst();
}

function tekenLijst(): void {
  if (!sessiesGeladen) return;
  const eigen = spel ? vanSpel(spel) : sessies.filter(r => spelVan(r.data));
  verlopen.bijLijst(eigen);
  requireEl('geen-sessies').hidden = eigen.length > 0;
  requireEl('lijst-vak').hidden = eigen.length === 0;
  // Per spel volgt de lijst de versiekeuze van de speldata.
  lijst?.toon(spel && speldata ? speldata.vanGekozenVersie(eigen) : eigen);
}

/** Eén sessie met vreemde gegevens mag de lijst niet breken. */
function veiligeRijHtml(rij: SessieRij): string {
  try {
    return rijHtml(rij);
  } catch (err) {
    console.error(`Host-paneel, sessie ${rij.code}:`, err);
    return `<tr><td class="code-cel">${escHtml(rij.code)}</td><td colspan="${koppen().length - 1}" class="zacht">Deze sessie kan niet getoond worden.</td></tr>`;
  }
}

// Veilig: code, naam, datum en lobby-link gaan door escHtml; de rest is
// cijfers of vaste markup.
function rijHtml({ code, data }: SessieRij): string {
  const s = spelVan(data);
  if (!s) return '';
  const c = escHtml(code);
  const klaar = aantalOpgelost(data, s.voortgang);
  const totaal = s.voortgang.length;
  const bezet = Object.keys((data['spelers'] as Record<string, unknown> | null) ?? {}).length;
  const max = escHtml(String((data['aantalSpelers'] as number | undefined) ?? s.spelers.standaard));
  const versie = versieVan(data, s.versies)?.id;

  return `<tr${isLangOngeopend(data, klaar) ? ' class="rij-oud-ongeopend"' : ''}>
    <td class="code-cel">
      <span class="code-tekst">${c}</span>${isDemoCode(code) ? ' <span class="badge-bezig">demo</span>' : ''}
      <button class="kopieer-knop" title="Kopieer code" aria-label="Kopieer code ${c}" data-actie="kopieer" data-tekst="${c}">
        <i class="bi bi-copy"></i>
      </button>
    </td>
    ${spel ? '' : `<td><span class="spel-label" data-spel="${escHtml(s.id)}">${escHtml(s.naam)}</span></td>`}
    <td>${statusBadgeHtml(data, klaar, totaal, { toonVerlopen: true })}</td>
    <td class="tijd-cel">${tijdKortHtml(data['aangemaakt'])}</td>
    ${spel ? `<td class="tijd-cel">${tijdKortHtml(data['geopendOp'], data['aangemaakt'])}</td>` : ''}
    <td class="tijd-cel">${bezet} / ${max}</td>
    <td>
      ${spel ? `<div class="puzzel-bollen">${puzzelBollenHtml(data, s.voortgang)}</div>` : ''}
      <span class="tijd-cel">${klaar}/${totaal}</span>
    </td>
    ${spel?.extraKolom ? `<td>${spel.extraKolom.html(data)}</td>` : ''}
    <td>${lobbyLinkHtml(s.lobbyPad, code)}</td>
    <td class="acties-cel">
      ${
        data['actief'] && data['spelers']
          ? `<button class="kopieer-knop" title="Rollen vrijgeven (speler zit vast op 'rol al bezet')" aria-label="Rollen van ${c} vrijgeven" data-actie="rollen-vrij" data-code="${c}"><i class="bi bi-people"></i></button>`
          : ''
      }
      ${
        data['actief']
          ? `<button class="kopieer-knop" title="Deactiveer sessie" aria-label="Deactiveer ${c}" data-actie="deactiveer" data-code="${c}"><i class="bi bi-x-circle"></i></button>`
          : ''
      }
      <button class="kopieer-knop" title="Speldata van deze sessie" aria-label="Speldata van ${c}" aria-expanded="false"
        aria-controls="detail-${c}" data-actie="toon-details" data-code="${c}">
        <i class="bi bi-bar-chart"></i>
      </button>
    </td>
  </tr>
  <tr class="detail-rij" id="detail-${c}" hidden>
    <td colspan="${koppen().length}">${sessieDuurHtml(data, versie)}${statsDetailHtml(data['stats'] as SessieStats | undefined, s.puzzels, s.rollen)}</td>
  </tr>`;
}

async function laadSessies(): Promise<void> {
  const laden = requireEl('laden-label');
  laden.textContent = 'Laden…';
  laden.hidden = false;
  try {
    sessies = await haalSessies();
    sessiesGeladen = true;
    laden.hidden = true;
    const uur = new Date().toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' });
    requireEl('bijgewerkt').textContent = `Bijgewerkt om ${uur}`;
  } catch (err) {
    console.error(err);
    laden.textContent = 'De sessies laden niet. Klik op Verversen om het opnieuw te proberen.';
    return;
  }
  veilig('speldata', () => speldata?.toon(spel ? zonderDemo(vanSpel(spel)) : []));
  veilig('extra kaart', tekenExtraKaart);
  veilig('sessies', tekenLijst);
  veilig('overzicht', tekenOverzicht);

  // "Sneller dan X%" op het eindscherm vergelijkt enkel met de huidige versie:
  // oudere versies zijn een ander spel.
  for (const s of SPELLEN) {
    const versie = huidigeVersie(s.versies);
    const echt = zonderDemo(vanSpel(s));
    void werkVerdelingBij(
      s.id,
      gegevens(versie ? filterOpVersie(echt, s.versies, versie.id) : echt),
    );
  }
}

// ── Speldata en wat eigen is aan een spel ─────────────────
function tekenSpeldata(): void {
  speldata = null;
  if (!spel) return;
  speldata = koppelSpeldata(spel.versies, spel.puzzels, {
    ...(spel.extraSamenvatting ? { extraSamenvatting: spel.extraSamenvatting } : {}),
    bijVersieWissel: tekenLijst,
  });
  if (sessiesGeladen) speldata.toon(zonderDemo(vanSpel(spel)));
}

function tekenExtraKaart(): void {
  const kaart = requireEl('kaart-extra');
  const extra = spel?.extraKaart;
  kaart.hidden = !extra;
  if (!spel || !extra || !sessiesGeladen) return;
  requireEl('extra-titel').textContent = extra.titel;
  requireEl('extra-uitleg').textContent = extra.uitleg;
  requireEl('extra-inhoud').textContent = 'Deze cijfers kunnen niet getoond worden.';
  const tabel = document.createElement('table');
  tabel.className = 'sessie-tabel';
  for (const [naam, waarde] of extra.regels(gegevens(zonderDemo(vanSpel(spel))))) {
    const rij = tabel.insertRow();
    rij.insertCell().textContent = naam;
    rij.insertCell().textContent = waarde;
  }
  requireEl('extra-inhoud').replaceChildren(tabel);
}

// ── Demo ──────────────────────────────────────────────────
function tekenDemo(): void {
  if (!spel) return;
  const { demo, lobbyPad } = spel;
  requireEl('demo-code').textContent = demo.code;
  requireEl('demo-uitleg').textContent = demo.uitleg;
  requireEl('demo-links').replaceChildren(
    ...demo.links.map(([tekst, pad]) => {
      const a = document.createElement('a');
      a.className = 'btn-sec';
      a.href = lobbyPad + pad;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = tekst;
      return a;
    }),
  );
}

async function resetDemoSessie(): Promise<void> {
  if (!spel) return;
  const doel = spel;
  const status = requireEl('status-demo');
  const knop = requireEl<HTMLButtonElement>('btn-demo-reset');
  const { code, aantalSpelers } = doel.demo;
  if (!confirm(`Demo ${code} terugzetten naar het begin? Alle voortgang van de demo verdwijnt.`))
    return;
  knop.disabled = true;
  try {
    await resetDemo(code, {
      ervaringsId: doel.id,
      puzzelIds: doel.puzzels,
      ...(aantalSpelers ? { aantalSpelers } : {}),
    });
    toonStatus(status, `✓ ${code} staat klaar.`, true);
    void laadSessies();
  } catch (err) {
    console.error('Demo resetten mislukt:', err);
    toonStatus(status, 'Demo resetten mislukt: ' + foutTekst(err), false);
  } finally {
    knop.disabled = false;
  }
}

// ── Reviews ───────────────────────────────────────────────
const vanGekozenSpel = (): ReviewRij[] =>
  spel ? reviews.filter(r => r.data.ervaring === spel?.id) : reviews;
const openReviews = (): ReviewRij[] => vanGekozenSpel().filter(r => !r.data.goedgekeurd);

function tekenReviews(): void {
  requireEl('reviews-titel').textContent = spel ? 'Reviews' : 'Reviews die nog niet online staan';
  if (!reviewsGeladen) return;
  // Per spel alles, in "Alles" enkel waar je nog iets mee moet.
  const rijen = spel ? vanGekozenSpel() : openReviews();
  const leeg = requireEl('geen-reviews');
  leeg.textContent = spel
    ? `Nog geen reviews voor ${spel.naam}.`
    : 'Alle reviews zijn goedgekeurd.';
  leeg.hidden = rijen.length > 0;
  // Veilig: reviewKaartHtml escapet tekst, naam, verbeterpunt en label zelf;
  // de samenvatting bevat enkel getallen.
  // eslint-disable-next-line no-unsanitized/property
  requireEl('reviews-lijst').innerHTML =
    (spel ? reviewSamenvattingHtml(rijen) : '') +
    rijen
      .map(r =>
        reviewKaartHtml(r, spel ? undefined : (zoekSpel(r.data.ervaring)?.naam ?? r.data.ervaring)),
      )
      .join('');
}

async function laadReviews(): Promise<void> {
  const laden = requireEl('reviews-laden');
  laden.textContent = 'Laden…';
  laden.hidden = false;
  try {
    reviews = await haalReviews();
    reviewsGeladen = true;
    laden.hidden = true;
  } catch (err) {
    console.error(err);
    laden.textContent = 'De reviews laden niet. Klik op Verversen om het opnieuw te proberen.';
    return;
  }
  veilig('reviews', tekenReviews);
  veilig('overzicht', tekenOverzicht);
}

async function keurGoed(id: string): Promise<void> {
  try {
    await keurReviewGoed(id);
    await laadReviews();
  } catch (err) {
    console.error('Goedkeuren mislukt:', err);
    alert('Goedkeuren mislukt: ' + foutTekst(err));
  }
}

// ── Knoppen in een rij ────────────────────────────────────
function toonDetails(code: string): void {
  const rij = document.getElementById(`detail-${code}`);
  if (!rij) return;
  rij.hidden = !rij.hidden;
  document
    .querySelector(`[aria-controls="detail-${CSS.escape(code)}"]`)
    ?.setAttribute('aria-expanded', String(!rij.hidden));
}

async function deactiveer(code: string): Promise<void> {
  if (
    !confirm(
      `Sessie ${code} deactiveren? Spelers die bezig zijn worden naar het tijdvoorbij-scherm gestuurd.`,
    )
  )
    return;
  try {
    await update(ref(db, `sessions/${code}`), { actief: false });
    void laadSessies();
  } catch (err) {
    console.error('Deactiveren mislukt:', err);
    alert('Deactiveren mislukt: ' + foutTekst(err));
  }
}

async function rollenVrij(code: string): Promise<void> {
  if (
    !confirm(
      `Rollen van sessie ${code} vrijgeven? Gebruik dit als een speler op een ander toestel verder wil en "rol al bezet" ziet. Spelers die al in het spel zitten, blijven gewoon spelen.`,
    )
  )
    return;
  try {
    await geefRollenVrij(code);
    void laadSessies();
  } catch (err) {
    console.error('Rollen vrijgeven mislukt:', err);
    alert('Rollen vrijgeven mislukt: ' + foutTekst(err));
  }
}

function ververs(): void {
  void laadSessies();
  void laadReviews();
}

koppelActies({
  'kies-spel': (el, e) => {
    // Ctrl-klik of middelste knop: gewoon een nieuw tabblad.
    if (e instanceof MouseEvent && (e.ctrlKey || e.metaKey || e.shiftKey)) return;
    e.preventDefault();
    kiesSpel(el.dataset['spel'] ?? '');
  },
  'wissel-nieuw': () => wisselNieuw(),
  ververs,
  'maak-sessie': () => void maakSessieAan(),
  'keur-goed': el => void keurGoed(el.dataset['id'] ?? ''),
  'reset-demo': () => void resetDemoSessie(),
  'toon-details': el => toonDetails(el.dataset['code'] ?? ''),
  kopieer: el => void kopieerNaarKlembord(el.dataset['tekst'] ?? '', el),
  deactiveer: el => void deactiveer(el.dataset['code'] ?? ''),
  'sluit-verlopen': () => void verlopen.sluit(),
  'rollen-vrij': el => void rollenVrij(el.dataset['code'] ?? ''),
});

tekenAlles();
// Laden begint pas als er echt een ingelogde host is.
koppelHostAuth(ververs);
