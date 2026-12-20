/**
 * host-sessies.ts — gedeelde sessielijst-logica voor de host-panels.
 * Beide panels lezen alle sessies uit Firebase en filteren op ervaringsId;
 * de tabelopbouw (bolletjes, statusbadge, datum) stond eerder dubbel in
 * kamer-14/host-panel.ts en dua/host-panel.ts.
 *
 * Let op: het lezen van de volledige sessielijst mag alleen een beheerder
 * (`beheerders/<uid>` in firebase/database.rules.json).
 */
import { db } from './firebase-config.ts';
import { ref, get, update } from 'firebase/database';
import { escHtml } from './utils.ts';
import { isDemoCode } from './demo.ts';

export interface SessieRij {
  code: string;
  data: Record<string, unknown>;
}

/** Haalt alle sessies op die aan `filter` voldoen, nieuwste eerst. */
/**
 * Willekeurige sessiecode zoals "KQM-473" (of "DUA-KQM-473" met een voorvoegsel).
 * Zonder I/O/0/1 om verwarring bij overtikken te vermijden. 24³ × 8³ ≈ 7 miljoen
 * mogelijkheden, en niet oplopend: een code raden is dus niet zinvol.
 */
export function nieuweSessieCode(voorvoegsel = ''): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const cijfers = '23456789';
  const kies = (tekens: string): string => tekens[Math.floor(Math.random() * tekens.length)] ?? '';
  const deel1 = Array.from({ length: 3 }, () => kies(letters)).join('');
  const deel2 = Array.from({ length: 3 }, () => kies(cijfers)).join('');
  return `${voorvoegsel}${deel1}-${deel2}`;
}

export async function haalSessies(
  filter: (data: Record<string, unknown>) => boolean,
): Promise<SessieRij[]> {
  const snap = await get(ref(db, 'sessions'));
  const rijen: SessieRij[] = [];
  if (snap.exists()) {
    snap.forEach(kind => {
      const d = kind.val();
      if (d && typeof d === 'object' && filter(d as Record<string, unknown>)) {
        rijen.push({ code: kind.key ?? '', data: d as Record<string, unknown> });
      }
    });
  }
  rijen.sort((a, b) => ((b.data.aangemaakt as number) ?? 0) - ((a.data.aangemaakt as number) ?? 0));
  return rijen;
}

/** Aantal opgeloste puzzels binnen `ids`. */
export function aantalOpgelost(data: Record<string, unknown>, ids: string[]): number {
  const p = (data.puzzels as Record<string, unknown>) || {};
  return ids.filter(id => p[id]).length;
}

/** Voortgangsbolletjes als HTML (alleen vaste markup). */
export function puzzelBollenHtml(data: Record<string, unknown>, ids: string[]): string {
  const p = (data.puzzels as Record<string, unknown>) || {};
  return ids.map(id => `<div class="bol ${p[id] ? 'klaar' : 'open'}"></div>`).join('');
}

/** Na hoeveel tijd een sessie die nog op actief staat als verlopen telt. */
export const VERLOOPT_NA_MS = 24 * 60 * 60 * 1000;

/**
 * isVerlopen: actief, nog geen rapport ingediend en meer dan `naMs` geleden
 * voor het eerst geopend in de lobby (`geopendOp`). Bewust niet `aangemaakt`:
 * dat is het moment van boeken, en een groep kan dagen later spelen. Een code
 * die nooit geopend werd, verloopt dus niet.
 */
export function isVerlopen(
  data: Record<string, unknown>,
  nu: number = Date.now(),
  naMs: number = VERLOOPT_NA_MS,
): boolean {
  if (data.actief !== true) return false;
  const rapport = data.rapport as { ingediend?: boolean } | undefined;
  if (rapport?.ingediend) return false;
  const geopend = data.geopendOp;
  return typeof geopend === 'number' && nu - geopend > naMs;
}

/** Codes van verlopen sessies die het host-paneel mag sluiten (geen demo's). */
export function verlopenCodes(rijen: SessieRij[], nu: number = Date.now()): string[] {
  return rijen.filter(r => !isDemoCode(r.code) && isVerlopen(r.data, nu)).map(r => r.code);
}

/**
 * Zet verlopen sessies echt op `actief: false`, één update per sessie (zoals
 * de knop "Deactiveer"). Alleen een beheerder mag dit voor andermans sessies;
 * zie firebase/database.rules.json. Geeft het aantal gesloten sessies terug.
 */
export async function sluitSessies(codes: string[]): Promise<number> {
  await Promise.all(codes.map(code => update(ref(db, `sessions/${code}`), { actief: false })));
  return codes.length;
}

/**
 * Nooit geopend: de code staat nog op actief, maar niemand opende ooit de
 * lobby en er is geen voortgang. Zulke sessies stonden eerder als "Actief"
 * in de lijst, ook als ze maanden oud waren.
 */
export function isNooitGeopend(data: Record<string, unknown>, aantalKlaar = 0): boolean {
  return (
    data.actief === true &&
    typeof data.geopendOp !== 'number' &&
    !data.timerGestart &&
    aantalKlaar === 0
  );
}

/** Na zoveel dagen zonder openen wordt een sessie grijs in de lijst. */
export const ONGEOPEND_GRIJS_NA_DAGEN = 7;

/** Nooit geopend en langer dan `dagen` geleden aangemaakt. */
export function isLangOngeopend(
  data: Record<string, unknown>,
  aantalKlaar = 0,
  nu: number = Date.now(),
  dagen: number = ONGEOPEND_GRIJS_NA_DAGEN,
): boolean {
  const aangemaakt = data.aangemaakt;
  return (
    isNooitGeopend(data, aantalKlaar) &&
    typeof aangemaakt === 'number' &&
    nu - aangemaakt > dagen * 24 * 60 * 60 * 1000
  );
}

export interface StatusOpties {
  /** Toon 'Verlopen' voor actieve sessies die meer dan 24 uur geleden geopend werden. */
  toonVerlopen?: boolean;
  /** Huidig tijdstip (voor tests). */
  nu?: number;
}

/** Statusbadge als HTML (alleen vaste markup). */
export function statusBadgeHtml(
  data: Record<string, unknown>,
  aantalKlaar: number,
  totaal: number,
  opties: StatusOpties = {},
): string {
  if (!data.actief) return '<span class="badge-inactief">Inactief</span>';
  if (aantalKlaar === totaal) return '<span class="badge-klaar">Voltooid</span>';
  if (opties.toonVerlopen && isVerlopen(data, opties.nu)) {
    return '<span class="badge-verlopen" title="Meer dan 24 uur geleden geopend en nog actief">Verlopen</span>';
  }
  if (isNooitGeopend(data, aantalKlaar)) {
    return '<span class="badge-ongeopend" title="Niemand opende de lobby met deze code">Nooit geopend</span>';
  }
  if (data.timerGestart) return '<span class="badge-bezig">Bezig</span>';
  return '<span class="badge-actief">Actief</span>';
}

/** Aanmaakdatum leesbaar (nl-BE), ge-escaped voor innerHTML. */
export function datumHtml(data: Record<string, unknown>): string {
  return tijdstipHtml(data.aangemaakt);
}

/** Moment waarop de code de lobby voor het eerst opende, of '-'. */
export function geopendHtml(data: Record<string, unknown>): string {
  return tijdstipHtml(data.geopendOp);
}

const uurMinuut = (ms: number): string =>
  new Date(ms).toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' });

const dagMaand = (ms: number): string =>
  new Date(ms).toLocaleDateString('nl-BE', { day: '2-digit', month: '2-digit' });

const zelfdeDag = (a: number, b: number): boolean =>
  new Date(a).toDateString() === new Date(b).toDateString();

/**
 * Compacte tijdcel voor de sessielijst. De dag staat al in de dagkop, dus
 * enkel het uur; de volledige datum staat in de tooltip. `t.o.v.` is het
 * moment van aanmaken: valt het op een andere dag, dan komt de dag erbij.
 */
export function tijdKortHtml(waarde: unknown, tov?: unknown): string {
  if (typeof waarde !== 'number' || !waarde) return '-';
  const andereDag = typeof tov === 'number' && tov > 0 && !zelfdeDag(waarde, tov);
  const tekst = andereDag ? `${dagMaand(waarde)} ${uurMinuut(waarde)}` : uurMinuut(waarde);
  return `<span title="${tijdstipHtml(waarde)}">${escHtml(tekst)}</span>`;
}

/** Firebase-tijdstip (ms) leesbaar (nl-BE), ge-escaped voor innerHTML. */
export function tijdstipHtml(waarde: unknown): string {
  if (typeof waarde !== 'number' || !waarde) return '-';
  const datum = new Date(waarde).toLocaleString('nl-BE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return escHtml(datum);
}

/**
 * Link-cel: kopiëren en openen. Zonder tekstveld met de volledige URL, zodat
 * de tabel op een gewoon scherm past zonder horizontaal te scrollen.
 */
export function lobbyLinkHtml(lobbyPad: string, code: string): string {
  const url = `${window.location.origin}${lobbyPad}?sessie=${encodeURIComponent(code)}`;
  const veiligeUrl = escHtml(url);
  return `<span class="link-knoppen">
    <button class="kopieer-knop" title="Kopieer lobby-link" aria-label="Kopieer lobby-link" data-actie="kopieer" data-tekst="${veiligeUrl}">
      <i class="bi bi-link-45deg"></i>
    </button>
    <a href="${veiligeUrl}" target="_blank" rel="noopener noreferrer" class="kopieer-knop" title="Open lobby" aria-label="Open lobby">
      <i class="bi bi-box-arrow-up-right"></i>
    </a></span>`;
}
