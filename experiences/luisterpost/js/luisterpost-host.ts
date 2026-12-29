/**
 * luisterpost-host.ts: wat het host-paneel extra toont over De Luisterpost.
 * Puur rekenwerk op de sessies, zodat het los te testen is.
 */
import { FASE } from './luisterpost-regels.ts';
import type { Stand } from './luisterpost-sessie.ts';

export interface SessieData {
  aantalSpelers?: number;
  geopendOp?: number;
  luisterpost?: Partial<Stand>;
  rapport?: { inhoud?: { conclusie?: string } };
}

const EINDES: Record<string, string> = {
  aangeven: 'De deur dicht',
  zwijgen: 'De omweg',
  dubbelspel: 'Het dubbelspel',
  verkeerd: 'De verkeerde naam',
};

/** Fases waar een groep kan stoppen, met een naam voor het paneel. */
const HALTES: [fase: number, naam: string][] = [
  [FASE.LAMP, 'start (P0)'],
  [FASE.KLIK, 'de eerste klik'],
  [FASE.DEUR, 'de vrije deur (P3)'],
  [FASE.RAPPORTEN, 'de rapporten (P5)'],
  [FASE.STEMPELS, 'de tekens (P7)'],
  [FASE.DRAAD, 'de draad (P10)'],
  [FASE.EINDE, 'het einde'],
];

const tel = (namen: string[]): string => {
  const per = new Map<string, number>();
  for (const n of namen) per.set(n, (per.get(n) ?? 0) + 1);
  return [...per].map(([n, a]) => `${n}: ${a}`).join(' · ') || 'nog geen';
};

const mediaan = (getallen: number[]): number | null => {
  const op = [...getallen].sort((a, b) => a - b);
  return op.length ? op[Math.floor(op.length / 2)] : null;
};

export function vatStiltesSamen(sessies: SessieData[]): [naam: string, waarde: string][] {
  const fase = (s: SessieData) => s.luisterpost?.fase?.nr ?? 0;
  const gestart = sessies.filter(s => fase(s) >= FASE.LAMP);
  const lobby = sessies.filter(s => s.geopendOp && fase(s) === FASE.LOBBY).length;
  const lampen = gestart.flatMap(s => Object.values(s.luisterpost?.lamp ?? {}));
  const reeksen = lampen.reduce((som, l) => som + l.n, 0);
  const onleesbaar = lampen.reduce((som, l) => som + l.onleesbaar, 0);
  const vertraging = mediaan(
    gestart.flatMap(s => Object.values(s.luisterpost?.meting ?? {}).map(m => m.mediaan)),
  );
  const velden = gestart.map(s => s.luisterpost?.velden ?? {});
  const waarden = (begin: string) =>
    velden.flatMap(v =>
      Object.entries(v)
        .filter(([naam]) => naam.startsWith(begin))
        .map(([, w]) => w),
    );
  return [
    ['Lobby geopend, nooit gestart', String(lobby)],
    [
      'Met hoeveel gespeeld',
      tel(
        gestart.map(s => `${s.luisterpost?.velden?.['aantal'] ?? s.aantalSpelers ?? '?'} spelers`),
      ),
    ],
    [
      'Zover geraakt',
      HALTES.map(([nr, naam]) => `${naam}: ${gestart.filter(s => fase(s) >= nr).length}`).join(
        ' · ',
      ),
    ],
    [
      'Lichtreeksen',
      reeksen
        ? `${reeksen}, waarvan ${Math.round((onleesbaar / reeksen) * 100)}% onleesbaar`
        : 'nog geen',
    ],
    [
      'Hoe snel het licht aankomt',
      vertraging === null ? 'nog geen meting' : `meestal ${vertraging} ms`,
    ],
    ['Tijd op', String(velden.filter(v => v['ok-bel'] === '1').length)],
    [
      'Eindes',
      tel(gestart.map(s => EINDES[s.rapport?.inhoud?.conclusie ?? ''] ?? '').filter(Boolean)),
    ],
    ['Snapten ze waarom', tel(waarden('snap-').map(w => (w === 'beetje' ? 'een beetje' : w)))],
  ];
}
