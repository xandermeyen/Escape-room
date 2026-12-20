/**
 * host-panel.ts (Kamer 14) — operator-paneel.
 *
 * Sessies worden aangemaakt via het gedeelde maakSessie() (atomisch, met
 * ervaringsId) en de lijst komt rechtstreeks uit Firebase, gefilterd op
 * ervaringsId. Sessies van vóór die migratie hebben geen ervaringsId en
 * tellen als Kamer 14.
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
import { maakVerlopenKnop } from '../../../shared/js/host-verlopen.ts';
import {
  haalReviews,
  keurReviewGoed,
  reviewKaartHtml,
  reviewSamenvattingHtml,
} from '../../../shared/js/host-reviews.ts';
import { werkVerdelingBij } from '../../../shared/js/verdeling.ts';
import { DEMO_CODES, isDemoCode } from '../../../shared/js/demo.ts';
import { KAMER14_PUZZELS, KAMER14_VERSIES } from './kamer14-config.ts';
import { requireEl } from '../../../shared/js/utils.ts';
import { koppelActies } from '../../../shared/js/acties.ts';
import { statsDetailHtml, sessieDuurHtml } from '../../../shared/js/host-stats.ts';
import { koppelSpeldata } from '../../../shared/js/host-speldata.ts';
import type { SessieStats } from '../../../shared/js/speldata.ts';
import { foutVeldenDetailsHtml, rapportOverzichtHtml } from './rapport-velden.ts';
import { koppelSessieLijst } from '../../../shared/js/host-sessielijst.ts';

const ROLLEN = { a: 'A', b: 'B' };

const speldata = koppelSpeldata(KAMER14_VERSIES, KAMER14_PUZZELS, {
  extraSamenvatting: rapportOverzichtHtml,
  // De sessielijst volgt dezelfde versiekeuze als de speldata.
  bijVersieWissel: () => toonLijst(),
});

koppelHostAuth(() => {
  void laadLijst();
  void laadReviews();
});

const PUZZELS = KAMER14_PUZZELS;

// Knop "Verlopen sessies sluiten (n)" (zie shared/js/host-verlopen.ts).
const verlopen = maakVerlopenKnop(() => void laadLijst());
const LOBBY_PAD = '/experiences/kamer-14/';

function genereerCode() {
  requireEl('gegenereerde-code').textContent = nieuweSessieCode();
  requireEl<HTMLInputElement>('eigen-code').value = '';
}

async function maakSessieAan() {
  const eigenCode = requireEl<HTMLInputElement>('eigen-code').value.trim().toUpperCase();
  const code = eigenCode || requireEl('gegenereerde-code').textContent || '';
  const status = requireEl('status-aanmaken');
  const btn = requireEl<HTMLButtonElement>('btn-aanmaken');

  if (!code || code === '- - -') {
    toonStatus(status, 'Genereer eerst een code.', false);
    return;
  }
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) {
    toonStatus(status, 'Ongeldige code - gebruik enkel letters, cijfers en koppeltekens.', false);
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="bi bi-hourglass-split me-2"></i>Aanmaken…';

  try {
    const aangemaakt = await maakSessie(code, {
      ervaringsId: 'kamer-14',
      puzzelIds: KAMER14_PUZZELS,
    });
    if (!aangemaakt) {
      toonStatus(status, `Code "${code}" bestaat al. Kies een andere.`, false);
      return;
    }

    toonStatus(status, `✓ Sessie "${code}" aangemaakt!`, true);
    genereerCode();
    void laadLijst();
  } catch (err) {
    console.error(err);
    toonStatus(status, 'Aanmaken mislukt: ' + foutTekst(err), false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="bi bi-check2 me-2"></i>Sessie aanmaken';
  }
}

function heeftRapport(data: Record<string, unknown>): boolean {
  const rapport = data.rapport as { ingediend?: boolean; fouten?: unknown } | undefined;
  return (
    rapport?.ingediend === true || (typeof rapport?.fouten === 'number' && rapport.fouten >= 1)
  );
}

function isUitgespeeld({ data }: SessieRij): boolean {
  return aantalOpgelost(data, PUZZELS) === PUZZELS.length;
}

const sessieLijst = koppelSessieLijst({
  balk: requireEl('lijst-balk'),
  tabel: requireEl<HTMLTableElement>('sessie-tabel'),
  teller: requireEl('lijst-teller'),
  kolommen: 8,
  filters: [
    { id: 'alles', label: 'Alles', past: () => true },
    {
      id: 'bezig',
      label: 'Bezig',
      past: ({ data }) => data.actief === true && typeof data.geopendOp === 'number',
    },
    { id: 'rapport', label: 'Met rapport', past: ({ data }) => heeftRapport(data) },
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

  const rapport = data.rapport as { ingediend?: boolean; fouten?: unknown } | undefined;
  const fouteRapporten = typeof rapport?.fouten === 'number' ? rapport.fouten : 0;
  const rapportBadge = rapport?.ingediend
    ? '<span class="badge-klaar"><i class="bi bi-check2 me-1"></i>Ingediend</span>'
    : fouteRapporten >= 2
      ? '<span class="badge-verlopen"><i class="bi bi-x-lg me-1"></i>Vermist</span>'
      : fouteRapporten === 1
        ? '<span style="color:#888; font-size:0.8rem;">1 keer fout</span>'
        : '<span style="color:#555; font-size:0.8rem;"> - </span>';

  return `<tr${isLangOngeopend(data, aantalKlaar) ? ' class="rij-oud-ongeopend"' : ''}>
    <td class="code-cel">
      <span class="code-tekst">${veiligeCode}</span>${isDemoCode(code) ? ' <span class="badge-bezig">demo</span>' : ''}
      <button class="kopieer-knop" title="Kopieer" data-actie="kopieer" data-tekst="${veiligeCode}">
        <i class="bi bi-copy"></i>
      </button>
    </td>
    <td class="tijd-cel">${tijdKortHtml(data.aangemaakt)}</td>
    <td class="tijd-cel">${tijdKortHtml(data.geopendOp, data.aangemaakt)}</td>
    <td>
      <div class="puzzel-bollen">${puzzelBollenHtml(data, PUZZELS)}</div>
      <span style="color:#666; font-size:0.75rem;">${aantalKlaar}/${PUZZELS.length}</span>
    </td>
    <td>${rapportBadge}${foutVeldenDetailsHtml(data)}</td>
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
          ? `<button class="kopieer-knop" title="Deactiveer sessie" data-actie="deactiveer" data-code="${veiligeCode}" style="color:#555;">
              <i class="bi bi-x-circle"></i>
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
    <td colspan="8">${sessieDuurHtml(data, speldata.label(data))}${statsDetailHtml(data.stats as SessieStats | undefined, PUZZELS, ROLLEN)}</td>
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
    // Sessies zonder ervaringsId zijn oudere Kamer 14-sessies (o.a. Make.com).
    const rijen = await haalSessies(d => (d.ervaringsId ?? 'kamer-14') === 'kamer-14');
    laden.style.display = 'none';
    verlopen.bijLijst(rijen);

    // Speldata (versiekeuze, samenvatting, per puzzel). Demo-sessies tellen
    // niet mee. "Sneller dan X%" op het eindscherm vergelijkt enkel met de
    // huidige versie: oudere versies zijn een ander spel.
    const echteRijen = rijen.filter(r => !isDemoCode(r.code));
    speldata.toon(echteRijen);
    void werkVerdelingBij(
      'kamer-14',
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

async function laadReviews(): Promise<void> {
  const laden = requireEl('reviews-laden');
  const lijst = requireEl('reviews-lijst');
  const geenMsg = requireEl('geen-reviews');

  laden.style.display = 'block';
  lijst.style.display = 'none';
  geenMsg.style.display = 'none';

  try {
    const rijen = await haalReviews('kamer-14');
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
  const code = DEMO_CODES['kamer-14'];
  const status = requireEl('status-demo');
  const knop = requireEl<HTMLButtonElement>('btn-demo-reset');
  if (!confirm(`Demo ${code} terugzetten naar het begin? Alle voortgang van de demo verdwijnt.`))
    return;
  knop.disabled = true;
  try {
    await resetDemo(code, { ervaringsId: 'kamer-14', puzzelIds: KAMER14_PUZZELS });
    toonStatus(status, `✓ ${code} staat klaar. Open de spelerpagina's hieronder.`, true);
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

function kopieer(tekst: string, knop?: HTMLElement) {
  void kopieerNaarKlembord(tekst, knop);
}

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

function sluitVerlopen() {
  void verlopen.sluit();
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

// ── Knoppen (data-actie in de HTML en in de gegenereerde rijen) ──
koppelActies({
  'ververs-lijst': () => void laadLijst(),
  'genereer-code': () => genereerCode(),
  'maak-sessie': () => void maakSessieAan(),
  'keur-goed': el => void keurGoed(el.dataset['id'] ?? ''),
  'reset-demo': () => void resetDemoSessie(),
  'toon-details': el => toonDetails(el.dataset['code'] ?? ''),
  kopieer: el => kopieer(el.dataset['tekst'] ?? '', el),
  deactiveer: el => void deactiveer(el.dataset['code'] ?? ''),
  'sluit-verlopen': () => sluitVerlopen(),
  'rollen-vrij': el => void rollenVrij(el.dataset['code'] ?? ''),
});

// Init
genereerCode();
// laadLijst() loopt pas via de onIngelogd-callback hierboven, zodra er
// echt een ingelogde host is (zie koppelHostAuth-aanroep).
