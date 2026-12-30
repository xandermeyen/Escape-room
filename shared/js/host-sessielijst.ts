/**
 * host-sessielijst.ts: de sessielijst van het host-paneel overzichtelijk
 * houden, ook met honderden sessies.
 *
 * - Sessies staan per aanmaakdag in een inklapbare groep. Vandaag en gisteren
 *   staan standaard open, oudere dagen dicht.
 * - Filterknoppen (Alles, Bezig, ...) en een zoekveld op code.
 * - Het paneel geeft zelf de rij-markup en de filters mee; deze module zorgt
 *   alleen voor groeperen, filteren en tekenen.
 *
 * De logica zonder DOM (groeperen, filteren, labels) is apart geëxporteerd,
 * zodat ze testbaar is.
 */
import { escHtml } from './utils.ts';
import { koppelActies } from './acties.ts';
import { isDemoCode } from './demo.ts';
import type { SessieRij } from './host-sessies.ts';
import type { SessieData } from './sessiedata.ts';

export interface LijstFilter {
  id: string;
  label: string;
  past: (rij: SessieRij) => boolean;
}

export interface DagGroep {
  sleutel: string;
  rijen: SessieRij[];
}

const ONBEKEND = 'onbekend';
const DAG_MS = 24 * 60 * 60 * 1000;

/** Aanmaakdag als "2026-12-17" (lokale tijd), of 'onbekend'. */
export function dagSleutel(data: SessieData): string {
  const ms = data.aangemaakt;
  if (typeof ms !== 'number' || !ms) return ONBEKEND;
  const d = new Date(ms);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Sessies per aanmaakdag, in de volgorde waarin ze binnenkomen (nieuwste eerst). */
export function groepeerPerDag(rijen: SessieRij[]): DagGroep[] {
  const groepen: DagGroep[] = [];
  const perSleutel = new Map<string, DagGroep>();
  for (const rij of rijen) {
    const sleutel = dagSleutel(rij.data);
    let groep = perSleutel.get(sleutel);
    if (!groep) {
      groep = { sleutel, rijen: [] };
      perSleutel.set(sleutel, groep);
      groepen.push(groep);
    }
    groep.rijen.push(rij);
  }
  return groepen;
}

/** "Vandaag", "Gisteren" of "17/12/2026". */
export function dagLabel(sleutel: string, nu: number = Date.now()): string {
  if (sleutel === ONBEKEND) return 'Zonder datum';
  if (sleutel === dagSleutel({ aangemaakt: nu })) return 'Vandaag';
  if (sleutel === dagSleutel({ aangemaakt: nu - DAG_MS })) return 'Gisteren';
  const [j, m, d] = sleutel.split('-');
  return `${d}/${m}/${j}`;
}

/** Vandaag en gisteren staan standaard open. */
export function standaardOpen(sleutel: string, nu: number = Date.now()): boolean {
  return (
    sleutel === dagSleutel({ aangemaakt: nu }) ||
    sleutel === dagSleutel({ aangemaakt: nu - DAG_MS })
  );
}

/** Zoeken op (een stuk van) de code, hoofdletters maken niet uit. */
export function zoekOpCode(rijen: SessieRij[], zoekterm: string): SessieRij[] {
  const term = zoekterm.trim().toUpperCase();
  if (!term) return rijen;
  return rijen.filter(r => r.code.toUpperCase().includes(term));
}

/** "32 sessies · 9 uitgespeeld" */
export function groepTelling(groep: DagGroep, uitgespeeld: (rij: SessieRij) => boolean): string {
  const n = groep.rijen.length;
  const klaar = groep.rijen.filter(uitgespeeld).length;
  const sessies = n === 1 ? '1 sessie' : `${n} sessies`;
  return klaar > 0 ? `${sessies} · ${klaar} uitgespeeld` : sessies;
}

export interface SessieLijstOpties {
  /** Element waarin de filterknoppen en het zoekveld komen. */
  balk: HTMLElement;
  /** De tabel; elke daggroep wordt er een eigen <tbody>. */
  tabel: HTMLTableElement;
  /** Regel onder de balk: "42 van 170 sessies". */
  teller: HTMLElement;
  /** Aantal kolommen, voor de dagkop en de lege melding. */
  kolommen: number;
  filters: LijstFilter[];
  /** Markup van één sessie (rij plus eventuele detailrij), al veilig gemaakt. */
  rijHtml: (rij: SessieRij) => string;
  uitgespeeld: (rij: SessieRij) => boolean;
}

export function koppelSessieLijst(opties: SessieLijstOpties) {
  const { balk, tabel, teller, kolommen, filters, rijHtml, uitgespeeld } = opties;
  let rijen: SessieRij[] = [];
  let filterId = filters[0]?.id ?? '';
  let zoekterm = '';
  // Wat de host zelf open- of dichtklapte, blijft zo na verversen.
  const handmatig = new Map<string, boolean>();

  // Veilig: id's en labels komen uit de eigen code en gaan door escHtml.
  // eslint-disable-next-line no-unsanitized/property
  balk.innerHTML = `
    <div class="lijst-filters" role="group" aria-label="Sessies filteren">
      ${filters
        .map(
          f =>
            `<button type="button" class="filter-knop" data-actie="lijst-filter" data-filter="${escHtml(f.id)}" aria-pressed="${f.id === filterId}">${escHtml(f.label)}</button>`,
        )
        .join('')}
    </div>
    <label class="lijst-zoek">
      <span class="visueel-verborgen">Zoek op code</span>
      <input type="search" placeholder="Zoek op code" autocomplete="off" spellcheck="false" />
    </label>`;

  const zoekveld = balk.querySelector<HTMLInputElement>('input[type="search"]');
  zoekveld?.addEventListener('input', () => {
    zoekterm = zoekveld.value;
    teken();
  });

  koppelActies(
    {
      'lijst-filter': el => {
        filterId = el.dataset['filter'] ?? filterId;
        balk.querySelectorAll<HTMLElement>('.filter-knop').forEach(k => {
          k.setAttribute('aria-pressed', String(k.dataset['filter'] === filterId));
        });
        teken();
      },
    },
    balk,
  );

  koppelActies(
    {
      'klap-dag': el => {
        const sleutel = el.dataset['dag'] ?? '';
        const groep = el.closest('tbody');
        if (!groep) return;
        const open = groep.classList.toggle('dicht') === false;
        handmatig.set(sleutel, open);
        el.setAttribute('aria-expanded', String(open));
      },
    },
    tabel,
  );

  function zichtbaar(): SessieRij[] {
    const filter = filters.find(f => f.id === filterId);
    const gefilterd = filter ? rijen.filter(filter.past) : rijen;
    return zoekOpCode(gefilterd, zoekterm);
  }

  function teken(): void {
    tabel.querySelectorAll('tbody').forEach(tb => tb.remove());
    const lijst = zichtbaar();
    const echt = rijen.filter(r => !isDemoCode(r.code)).length;
    teller.textContent =
      lijst.length === rijen.length
        ? `${echt} ${echt === 1 ? 'sessie' : 'sessies'}`
        : `${lijst.length} van ${rijen.length} sessies`;

    if (lijst.length === 0) {
      // Veilig: vaste tekst.
      // eslint-disable-next-line no-unsanitized/method
      tabel.insertAdjacentHTML(
        'beforeend',
        `<tbody><tr><td colspan="${kolommen}" class="lijst-leeg">Geen sessies voor deze filter.</td></tr></tbody>`,
      );
      return;
    }

    // Bij zoeken of filteren alles open: je wil de treffers meteen zien.
    const allesOpen = zoekterm.trim() !== '' || filterId !== filters[0]?.id;
    const nu = Date.now();
    const html = groepeerPerDag(lijst)
      .map(groep => {
        const open =
          allesOpen || (handmatig.get(groep.sleutel) ?? standaardOpen(groep.sleutel, nu));
        const sleutel = escHtml(groep.sleutel);
        return `<tbody class="dag-groep${open ? '' : ' dicht'}">
          <tr class="dag-kop"><td colspan="${kolommen}">
            <button type="button" class="dag-knop" data-actie="klap-dag" data-dag="${sleutel}" aria-expanded="${open}">
              <i class="bi bi-chevron-right dag-pijl" aria-hidden="true"></i>
              <span class="dag-naam">${escHtml(dagLabel(groep.sleutel, nu))}</span>
              <span class="dag-telling">${escHtml(groepTelling(groep, uitgespeeld))}</span>
            </button>
          </td></tr>
          ${groep.rijen.map(rijHtml).join('')}
        </tbody>`;
      })
      .join('');
    // Veilig: dagkoppen gaan door escHtml, rijHtml is al veilige markup van het panel.
    // eslint-disable-next-line no-unsanitized/method
    tabel.insertAdjacentHTML('beforeend', html);
  }

  return {
    /** Nieuwe sessielijst tonen met de huidige filter en zoekterm. */
    toon(nieuw: SessieRij[]): void {
      rijen = nieuw;
      teken();
    },
  };
}
