/**
 * vorm.ts: controleert of data uit Firebase de verwachte vorm heeft, vóór de rest van de
 * code ze als een type behandelt. De database-rules houden foute data al tegen; dit vangt
 * wat er toch doorglipt, zoals een oude sessie of een handmatige wijziging in de console.
 */

type Soort = 'number' | 'boolean' | 'string';

export type Vorm =
  | Soort
  /** Vaste velden. Met `alles` telt het geheel enkel als elk veld er is. */
  | { velden: Record<string, Vorm>; alles?: boolean }
  /** Vrije namen, met telkens dezelfde soort waarde. */
  | { elk: Vorm };

/**
 * Geeft de waarde terug met enkel de velden die kloppen, of null als er niets bruikbaars is.
 * `T` hoort bij `vorm`: wat niet `alles` heeft, moet in `T` optioneel zijn.
 */
export function leesVorm<T>(waarde: unknown, vorm: Vorm): T | null {
  return (controleer(waarde, vorm) as T | undefined) ?? null;
}

function controleer(waarde: unknown, vorm: Vorm): unknown {
  if (typeof vorm === 'string') return typeof waarde === vorm ? waarde : undefined;
  if (typeof waarde !== 'object' || waarde === null) return undefined;

  const uit: Record<string, unknown> = {};
  for (const [naam, inhoud] of Object.entries(waarde)) {
    const deel = 'elk' in vorm ? vorm.elk : vorm.velden[naam];
    const schoon = deel === undefined ? undefined : controleer(inhoud, deel);
    if (schoon !== undefined) uit[naam] = schoon;
  }
  if ('velden' in vorm && vorm.alles && Object.keys(vorm.velden).some(naam => !(naam in uit)))
    return undefined;
  return uit;
}
