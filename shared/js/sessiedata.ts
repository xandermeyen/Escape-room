/**
 * sessiedata.ts: hoe een sessie in Firebase eruitziet (sessions/<code>).
 *
 * Alles is optioneel, want een sessie groeit tijdens het spel en oude sessies missen
 * velden. Wat maar één spel gebruikt, staat bij dat spel: `DuaSessie` in dua-session.ts en
 * `LuisterpostSessie` in luisterpost-stand.ts breiden dit type uit. De echte grenzen
 * bewaakt database.rules.json; verandert daar een veld, pas het dan ook hier aan.
 */
import type { SessieStats } from './speldata.ts';

export interface SessieRapport {
  ingediend?: boolean;
  /** Servertijd waarop het rapport binnenkwam. */
  tijdstip?: number;
  inhoud?: Partial<Record<string, string>>;
  /** Kamer 14: aantal foute rapporten van de hele groep. */
  fouten?: number;
  /** Kamer 14: per poging (1, 2) welke vragen fout waren, bv. "tijdstip,wie". */
  foutVelden?: Partial<Record<string, string>>;
}

export interface SessieData {
  aangemaakt?: number;
  actief?: boolean;
  /** Bij welk spel de sessie hoort. Zonder is het een oude Kamer 14. */
  ervaringsId?: string;
  aantalSpelers?: number;
  /** Servertijd waarop de speeltijd begon. */
  timerGestart?: number;
  /** Servertijd waarop de lobby voor het eerst openging. */
  geopendOp?: number;
  puzzels?: Partial<Record<string, boolean>>;
  spelers?: Partial<Record<string, string>>;
  rapport?: SessieRapport;
  stats?: SessieStats;
  demo?: boolean;
  taal?: string;
}

const SOORT: Record<keyof SessieData, 'number' | 'boolean' | 'string' | 'object'> = {
  aangemaakt: 'number',
  actief: 'boolean',
  ervaringsId: 'string',
  aantalSpelers: 'number',
  timerGestart: 'number',
  geopendOp: 'number',
  puzzels: 'object',
  spelers: 'object',
  rapport: 'object',
  stats: 'object',
  demo: 'boolean',
  taal: 'string',
};

/**
 * Maakt van een ruwe waarde uit Firebase een sessie, of null als er geen is. Velden met een
 * verkeerde soort waarde vallen weg, zodat de rest van de code het type kan vertrouwen.
 * De eigen knoop van een spel (`dua`, `luisterpost`) gaat ongewijzigd mee: het spel leest die
 * zelf na met `leesDuaState` of `leesStand`.
 */
export function leesSessieData<T extends SessieData = SessieData>(waarde: unknown): T | null {
  if (typeof waarde !== 'object' || waarde === null) return null;
  const velden = Object.entries(waarde).filter(([naam, inhoud]) => {
    const soort = SOORT[naam as keyof SessieData] as string | undefined;
    return soort === undefined || (typeof inhoud === soort && inhoud !== null);
  });
  return Object.fromEntries(velden) as T;
}
