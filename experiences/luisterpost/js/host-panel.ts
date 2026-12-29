/**
 * host-panel.ts (De Luisterpost): het paneel voor de host.
 *
 * Codes zijn willekeurig, bv. LUI-KQM-473 (niet oplopend, dus niet te raden).
 * Sessies worden aangemaakt via het
 * gedeelde maakSessie() (atomisch) en de lijst komt uit de gedeelde
 * host-sessies-helpers, gefilterd op ervaringsId 'luisterpost'.
 */
import '../../../shared/js/sentry.ts';
import { maakSessie, geefRollenVrij, resetDemo } from '../../../shared/js/session.ts';
import { db } from '../../../shared/js/firebase-config.ts';
import { ref, update } from 'firebase/database';
import { koppelHostAuth } from '../../../shared/js/host-auth.ts';
import { toonStatus, kopieerNaarKlembord, escHtml, foutTekst } from '../../../shared/js/host-ui.ts';
import {
  haalSessies,
  aantalOpgelost,
  puzzelBollenHtml,
  statusBadgeHtml,
  tijdKortHtml,
  lobbyLinkHtml,
  nieuweSessieCode,
  isNooitGeopend,
  isLangOngeopend,
  type SessieRij,
} from '../../../shared/js/host-sessies.ts';
import { koppelSessieLijst } from '../../../shared/js/host-sessielijst.ts';
import { maakVerlopenKnop } from '../../../shared/js/host-verlopen.ts';
import {
  haalReviews,
  keurReviewGoed,
  reviewKaartHtml,
  reviewSamenvattingHtml,
} from '../../../shared/js/host-reviews.ts';
import { statsDetailHtml, sessieDuurHtml } from '../../../shared/js/host-stats.ts';
import { koppelSpeldata } from '../../../shared/js/host-speldata.ts';
import type { SessieStats } from '../../../shared/js/speldata.ts';
import { werkVerdelingBij } from '../../../shared/js/verdeling.ts';
import { DEMO_CODES, isDemoCode } from '../../../shared/js/demo.ts';
import { LUISTERPOST_PUZZELS, LUISTERPOST_VERSIES } from './luisterpost-config.ts';
import { vatStiltesSamen, type SessieData } from './luisterpost-host.ts';
import { requireEl } from '../../../shared/js/utils.ts';
import { koppelActies } from '../../../shared/js/acties.ts';

// Knop "Verlopen sessies sluiten (n)" (zie shared/js/host-verlopen.ts).
const verlopen = maakVerlopenKnop(() => void laadLijst());

// Een hint geldt hier voor de hele groep, dus er is maar één rol.
const ROLLEN = { groep: 'Groep' };

const speldata = koppelSpeldata(LUISTERPOST_VERSIES, LUISTERPOST_PUZZELS, {
  // De sessielijst volgt dezelfde versiekeuze als de speldata.
  bijVersieWissel: () => toonLijst(),
});

koppelHostAuth(() => {
  verversCode();
  void laadLijst();
  void laadReviews();
});

const LOBBY_PAD = '/experiences/luisterpost/';
// Voortgang in de lijst: P1 tot P10. P0 (de lamp) is de opwarmer en telt niet mee.
const PUZZELS = LUISTERPOST_PUZZELS.filter(p => p !== 'p0');

// ── Nieuwe code ──
function verversCode(): void {
  const el = requireEl('volgende-code');
  const code = nieuweSessieCode('LUI-');
  el.textContent = code;
  el.dataset.code = code;
}

// ── Sessie aanmaken ──
async function maakSessieAan() {
  const code = requireEl('volgende-code').dataset.code;
  const status = requireEl('status-aanmaken');
  const btn = requireEl<HTMLButtonElement>('btn-aanmaken');
  const spelers = parseInt(requireEl<HTMLSelectElement>('select-spelers').value);

  if (!code) {
    toonStatus(status, 'Nog geen code, probeer opnieuw.', false);
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="bi bi-hourglass-split me-2"></i>Aanmaken…';

  try {
    const aangemaakt = await maakSessie(code, {
      ervaringsId: 'luisterpost',
      aantalSpelers: spelers,
      puzzelIds: LUISTERPOST_PUZZELS,
    });
    if (!aangemaakt) {
      verversCode();
      toonStatus(
        status,
        `${code} bestaat al. Er staat een nieuwe code klaar, probeer opnieuw.`,
        false,
      );
      return;
    }

    toonStatus(status, `✓ Sessie "${code}" aangemaakt! Lobby-link staat in de tabel.`, true);
    await laadLijst();
    verversCode();
  } catch (err) {
    console.error(err);
    toonStatus(status, 'Aanmaken mislukt: ' + foutTekst(err), false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-database-add me-2"></i>Sessie aanmaken';
  }
}

// ── Sessie-overzicht laden ──
function isUitgespeeld({ data }: SessieRij): boolean {
  return aantalOpgelost(data, PUZZELS) === PUZZELS.length;
}

const sessieLijst = koppelSessieLijst({
  balk: requireEl('lijst-balk'),
  tabel: requireEl<HTMLTableElement>('sessie-tabel'),
  teller: requireEl('lijst-teller'),
  kolommen: 7,
  filters: [
    { id: 'alles', label: 'Alles', past: () => true },
    {
      id: 'bezig',
      label: 'Bezig',
      past: ({ data }) => data.actief === true && typeof data.geopendOp === 'number',
    },
    { id: 'uitgespeeld', label: 'Uitgespeeld', past: isUitgespeeld },
    {
      id: 'ongeopend',
      label: 'Nooit geopend',
      past: ({ data }) => isNooitGeopend(data, aantalOpgelost(data, PUZZELS)),
    },
  ],
  rijHtml: sessieRijHtml,
  uitgespeeld: isUitgespeeld,
});

let alleRijen: SessieRij[] = [];

function toonLijst(): void {
  sessieLijst.toon(speldata.vanGekozenVersie(alleRijen));
}

// Veilig: code, datum en lobby-link gaan door escHtml; de rest is
// cijfers of vaste markup.
function sessieRijHtml({ code, data }: SessieRij): string {
  const veiligeCode = escHtml(code);
  const aantalKlaar = aantalOpgelost(data, PUZZELS);

  const bezet = Object.keys((data.spelers as Record<string, unknown>) || {}).length;
  const max = (data.aantalSpelers as number) ?? '?';

  return `<tr${isLangOngeopend(data, aantalKlaar) ? ' class="rij-oud-ongeopend"' : ''}>
    <td class="code-cel">
      <span class="code-tekst">${veiligeCode}</span>${isDemoCode(code) ? ' <span class="badge-bezig">demo</span>' : ''}
      <button class="kopieer-knop" title="Kopieer code" data-actie="kopieer" data-tekst="${veiligeCode}">
        <i class="bi bi-copy"></i>
      </button>
    </td>
    <td class="tijd-cel">${tijdKortHtml(data.aangemaakt)}</td>
    <td style="font-size:0.82rem; color:#888;">${bezet} / ${escHtml(String(max))}</td>
    <td>
      <div class="puzzel-bollen">${puzzelBollenHtml(data, PUZZELS)}</div>
      <span style="color:#666; font-size:0.75rem;">${aantalKlaar}/${PUZZELS.length}</span>
    </td>
    <td>${statusBadgeHtml(data, aantalKlaar, PUZZELS.length, { toonVerlopen: true })}</td>
    <td>${lobbyLinkHtml(LOBBY_PAD, code)}</td>
    <td class="acties-cel">
      ${
        data.actief && data.spelers
          ? `<button class="kopieer-knop" title="Rollen vrijgeven (speler zit vast op 'rol al bezet')" data-actie="rollen-vrij" data-code="${veiligeCode}" style="color:#555;">
              <i class="bi bi-people"></i>
            </button>`
          : ''
      }
      ${
        data.actief
          ? `<button class="kopieer-knop" title="Deactiveer sessie" data-actie="deactiveer" data-code="${veiligeCode}" style="color:#666;">
            <i class="bi bi-stop-circle"></i>
          </button>`
          : ''
      }
      <button class="kopieer-knop" title="Speldata van deze sessie" aria-expanded="false"
        aria-controls="detail-${veiligeCode}" data-actie="toon-details" data-code="${veiligeCode}">
        <i class="bi bi-bar-chart"></i>
      </button>
    </td>
  </tr>
  <tr class="detail-rij" id="detail-${veiligeCode}" hidden>
    <td colspan="7">${sessieDuurHtml(data, speldata.label(data))}${statsDetailHtml(data.stats as SessieStats | undefined, LUISTERPOST_PUZZELS, ROLLEN)}</td>
  </tr>`;
}

async function laadLijst(): Promise<void> {
  const laden = requireEl('laden-label');
  const tabel = requireEl('sessie-tabel');
  const geenMsg = requireEl('geen-sessies');

  laden.style.display = 'block';
  tabel.style.display = 'none';
  geenMsg.style.display = 'none';

  try {
    const rijen = await haalSessies(d => d.ervaringsId === 'luisterpost');
    laden.style.display = 'none';
    verlopen.bijLijst(rijen);

    // Speldata (versiekeuze, samenvatting, per puzzel). Demo-sessies tellen
    // niet mee. "Sneller dan X%" op het eindscherm vergelijkt enkel met de
    // huidige versie: oudere versies zijn een ander spel.
    const echteRijen = rijen.filter(r => !isDemoCode(r.code));
    speldata.toon(echteRijen);
    toonStiltes(echteRijen);
    void werkVerdelingBij(
      'luisterpost',
      speldata.vanHuidigeVersie(echteRijen).map(r => r.data),
    );

    alleRijen = rijen;
    if (rijen.length === 0) {
      geenMsg.style.display = 'block';
      return;
    }
    toonLijst();
    tabel.style.display = 'table';
  } catch (err) {
    console.error(err);
    laden.textContent = 'Fout bij laden.';
  }
}

// ── De stiltes en het einde ──
function toonStiltes(rijen: SessieRij[]): void {
  const tabel = document.createElement('table');
  tabel.className = 'sessie-tabel';
  for (const [naam, waarde] of vatStiltesSamen(rijen.map(r => r.data as SessieData))) {
    const rij = tabel.insertRow();
    rij.insertCell().textContent = naam;
    rij.insertCell().textContent = waarde;
  }
  requireEl('stiltes').replaceChildren(tabel);
}

// ── Reviews ──
async function laadReviews(): Promise<void> {
  const laden = requireEl('reviews-laden');
  const lijst = requireEl('reviews-lijst');
  const geenMsg = requireEl('geen-reviews');

  laden.style.display = 'block';
  lijst.style.display = 'none';
  geenMsg.style.display = 'none';

  try {
    const rijen = await haalReviews('luisterpost');
    laden.style.display = 'none';

    if (rijen.length === 0) {
      geenMsg.style.display = 'block';
      return;
    }

    // Veilig: reviewKaartHtml escaped tekst/naam/verbeterpunt zelf; de
    // samenvatting bevat enkel getallen.
    // eslint-disable-next-line no-unsanitized/property
    lijst.innerHTML = reviewSamenvattingHtml(rijen) + rijen.map(reviewKaartHtml).join('');
    lijst.style.display = 'block';
  } catch (err) {
    console.error(err);
    laden.textContent = 'Fout bij laden.';
  }
}

async function keurGoed(id: string) {
  try {
    await keurReviewGoed(id);
    void laadReviews();
  } catch (err) {
    console.error('Goedkeuren mislukt:', err);
    alert('Goedkeuren mislukt: ' + foutTekst(err));
  }
}

async function resetDemoSessie() {
  const code = DEMO_CODES['luisterpost'];
  const status = requireEl('status-demo');
  const knop = requireEl<HTMLButtonElement>('btn-demo-reset');
  if (!confirm(`Demo ${code} terugzetten naar het begin? Alle voortgang van de demo verdwijnt.`))
    return;
  knop.disabled = true;
  try {
    await resetDemo(code, {
      ervaringsId: 'luisterpost',
      aantalSpelers: 3,
      puzzelIds: LUISTERPOST_PUZZELS,
    });
    toonStatus(status, `✓ ${code} staat klaar. Open de posten hiernaast.`, true);
    void laadLijst();
  } catch (err) {
    console.error('Demo resetten mislukt:', err);
    toonStatus(status, 'Demo resetten mislukt: ' + foutTekst(err), false);
  } finally {
    knop.disabled = false;
  }
}

function toonDetails(code: string) {
  const rij = document.getElementById(`detail-${code}`);
  if (!rij) return;
  rij.hidden = !rij.hidden;
  document
    .querySelector(`[aria-controls="detail-${CSS.escape(code)}"]`)
    ?.setAttribute('aria-expanded', String(!rij.hidden));
}

// ── Deactiveer ──
async function deactiveer(code: string) {
  if (
    !confirm(
      `Sessie ${code} deactiveren? Spelers die bezig zijn worden naar het tijdvoorbij-scherm gestuurd.`,
    )
  )
    return;
  try {
    await update(ref(db, `sessions/${code}`), { actief: false });
    void laadLijst();
  } catch (err) {
    console.error('Deactiveer mislukt:', err);
  }
}

async function rollenVrij(code: string) {
  if (
    !confirm(
      `Rollen van sessie ${code} vrijgeven? Gebruik dit als een speler op een ander toestel verder wil en "rol al bezet" ziet. Spelers die al in het spel zitten, blijven gewoon spelen.`,
    )
  )
    return;
  try {
    await geefRollenVrij(code);
    void laadLijst();
  } catch (err) {
    console.error('Rollen vrijgeven mislukt:', err);
    alert('Rollen vrijgeven mislukt: ' + foutTekst(err));
  }
}

function sluitVerlopen() {
  void verlopen.sluit();
}

// ── Kopieer naar klembord ──
function kopieer(tekst: string, knop?: HTMLElement) {
  void kopieerNaarKlembord(tekst, knop);
}

// ── Init ──
// verversCode()/laadLijst() lopen pas via de onIngelogd-callback hierboven,
// zodra er echt een ingelogde host is (zie koppelHostAuth-aanroep).

// ── Knoppen (data-actie in de HTML en in de gegenereerde rijen) ──
koppelActies({
  'ververs-lijst': () => void laadLijst(),
  'maak-sessie': () => void maakSessieAan(),
  'keur-goed': el => void keurGoed(el.dataset['id'] ?? ''),
  'reset-demo': () => void resetDemoSessie(),
  'toon-details': el => toonDetails(el.dataset['code'] ?? ''),
  deactiveer: el => void deactiveer(el.dataset['code'] ?? ''),
  'sluit-verlopen': () => sluitVerlopen(),
  'rollen-vrij': el => void rollenVrij(el.dataset['code'] ?? ''),
  kopieer: el => kopieer(el.dataset['tekst'] ?? '', el),
});
