/**
 * rapport-velden.ts: wat er met het rapport van Kamer 14 gebeurde, zonder
 * DOM, zodat het testbaar is. Gebruikt door einde.ts (welke vragen de andere
 * speler fout had) en het host-paneel (eindes en waar groepen vastlopen).
 *
 * In Firebase staat per foute poging enkel welke vragen fout waren
 * (rapport/foutVelden/1 = "tijdstip,wie"), nooit wat er ingevuld werd.
 */
import { EINDES, isKeuze, type EindeId } from './eindes.ts';
import { escHtml } from '../../../shared/js/utils.ts';

export const RAPPORT_VELDEN = ['bestemming', 'wie', 'vervoer', 'tijdstip'] as const;
export type RapportVeld = (typeof RAPPORT_VELDEN)[number];

/** Korte naam per vraag, voor het host-paneel. */
export const VELD_LABELS: Record<RapportVeld, string> = {
  bestemming: 'welke stad',
  wie: 'voor wie',
  vervoer: 'vervoer',
  tijdstip: 'terug om',
};

export function isRapportVeld(waarde: unknown): waarde is RapportVeld {
  return typeof waarde === 'string' && (RAPPORT_VELDEN as readonly string[]).includes(waarde);
}

interface RapportDeel {
  ingediend?: unknown;
  fouten?: unknown;
  foutVelden?: unknown;
  inhoud?: { conclusie?: unknown };
}

const rapportVan = (data: Record<string, unknown>): RapportDeel =>
  (data.rapport as RapportDeel | undefined) ?? {};

/** "tijdstip,wie" → ['tijdstip', 'wie']. Onbekende namen vallen weg. */
export function leesVelden(tekst: unknown): RapportVeld[] {
  if (typeof tekst !== 'string') return [];
  return tekst.split(',').filter(isRapportVeld);
}

/** Foute vragen bij poging `poging` (1 of 2) van dit rapport. */
export function foutVeldenBijPoging(
  rapport: { foutVelden?: unknown } | undefined,
  poging: number,
): RapportVeld[] {
  const alle = rapport?.foutVelden as Record<string, unknown> | undefined;
  return leesVelden(alle?.[String(poging)]);
}

/** Alle foute vragen van een sessie, per poging na elkaar. */
export function foutVeldenVanSessie(data: Record<string, unknown>): RapportVeld[][] {
  const rapport = rapportVan(data);
  return [1, 2].map(p => foutVeldenBijPoging(rapport, p)).filter(v => v.length > 0);
}

/**
 * Welk einde kreeg deze sessie? Ingediend: de keuze in het rapport.
 * Twee keer fout: vermist. Anders (nog) geen einde.
 */
export function eindeVanSessie(data: Record<string, unknown>): EindeId | null {
  const rapport = rapportVan(data);
  if (rapport.ingediend === true) {
    const keuze = rapport.inhoud?.conclusie;
    return isKeuze(keuze) ? keuze : 'morgen';
  }
  const fouten = typeof rapport.fouten === 'number' ? rapport.fouten : 0;
  return fouten >= 2 ? 'vermist' : null;
}

/**
 * Compact onder de rapportbadge: "4 fouten", uitklapbaar naar de foute
 * vragen per poging. Met <details>, zodat het ook met het toetsenbord werkt.
 */
export function foutVeldenDetailsHtml(data: Record<string, unknown>): string {
  const pogingen = foutVeldenVanSessie(data);
  if (pogingen.length === 0) return '';
  const totaal = pogingen.reduce((som, v) => som + v.length, 0);
  const regels = pogingen
    .map(
      (v, i) =>
        `<div>Poging ${i + 1}: ${escHtml(v.map(veld => VELD_LABELS[veld]).join(', '))}</div>`,
    )
    .join('');
  return `<details class="fout-details"><summary>${totaal} ${totaal === 1 ? 'fout' : 'fouten'}</summary>${regels}</details>`;
}

const EINDE_VOLGORDE: EindeId[] = ['alles', 'morgen', 'niets', 'vermist'];

/**
 * Blok onder de speldata-tegels: hoeveel groepen het spel uitspeelden
 * (ook wie het einde "Vermist" kreeg, want die losten alle puzzels op),
 * welk einde ze kregen en bij welke vragen van het rapport ze fout gingen.
 */
export function rapportOverzichtHtml(sessies: Record<string, unknown>[]): string {
  const gestart = sessies.filter(d => typeof d.timerGestart === 'number').length;
  const eindes = new Map<EindeId, number>();
  for (const d of sessies) {
    const einde = eindeVanSessie(d);
    if (einde) eindes.set(einde, (eindes.get(einde) ?? 0) + 1);
  }
  const uitgespeeld = [...eindes.values()].reduce((a, b) => a + b, 0);
  if (uitgespeeld === 0) return '';

  const vermist = eindes.get('vermist') ?? 0;
  const eindeTekst = EINDE_VOLGORDE.filter(id => eindes.get(id))
    .map(id => `${escHtml(EINDES[id].titel)}: <strong>${eindes.get(id)}</strong>`)
    .join(' · ');

  const perVeld = new Map<RapportVeld, number>();
  let fouteRapporten = 0;
  for (const d of sessies) {
    for (const poging of foutVeldenVanSessie(d)) {
      fouteRapporten++;
      for (const veld of poging) perVeld.set(veld, (perVeld.get(veld) ?? 0) + 1);
    }
  }
  const veldTekst = [...perVeld.entries()]
    .sort(([, a], [, b]) => b - a)
    .map(([veld, n]) => `${escHtml(VELD_LABELS[veld])}: <strong>${n}</strong>`)
    .join(' · ');

  return `<div class="stats-rapport" style="margin:0.75rem 0; font-size:0.85rem; color:#aaa;">
    <p style="margin:0 0 0.25rem;">Uitgespeeld: <strong>${uitgespeeld}</strong> van ${gestart} gestart${
      vermist
        ? ` <span class="stats-sub">(${uitgespeeld - vermist} met een goed rapport, ${vermist} vermist)</span>`
        : ''
    }</p>
    <p style="margin:0 0 0.25rem;">Eindes: ${eindeTekst}</p>
    ${
      fouteRapporten
        ? `<p style="margin:0;">Fout in het rapport (${fouteRapporten} ${
            fouteRapporten === 1 ? 'poging' : 'pogingen'
          }): ${veldTekst}</p>`
        : ''
    }
  </div>`;
}
