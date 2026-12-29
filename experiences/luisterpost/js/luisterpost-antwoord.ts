/**
 * luisterpost-antwoord.ts: de antwoordcontrole.
 *
 * In deze repo staan enkel hashes, zoals bij Kamer 14 en D.U.A. Een antwoord
 * bestaat hier uit onderdelen (een uur, een rij op het bord, een stempel) die
 * los gecontroleerd worden, zodat het spel kan zeggen wáár het misgaat.
 */
import { HASHES } from './luisterpost-config.ts';

/**
 * SHA-256, ook zonder crypto.subtle. Dat bestaat enkel op https en localhost,
 * en dan zou testen op je eigen wifi (http://192.168...) niet lukken.
 */
export function sha256(tekst: string): string {
  const rol = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const k: number[] = [];
  const h: number[] = [];
  const fractie = (x: number) => ((x - Math.floor(x)) * 2 ** 32) | 0;
  for (let n = 2; k.length < 64; n++) {
    let priem = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) priem = false;
    if (!priem) continue;
    if (h.length < 8) h.push(fractie(Math.sqrt(n)));
    k.push(fractie(Math.cbrt(n)));
  }
  const bytes = [...new TextEncoder().encode(tekst)];
  const bits = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bits / 2 ** (8 * i)) & 255);
  for (let blok = 0; blok < bytes.length; blok += 64) {
    const w: number[] = [];
    for (let i = 0; i < 64; i++) {
      const b = blok + i * 4;
      if (i < 16) {
        w[i] = (bytes[b] << 24) | (bytes[b + 1] << 16) | (bytes[b + 2] << 8) | bytes[b + 3];
      } else {
        const s0 = rol(w[i - 15], 7) ^ rol(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rol(w[i - 2], 17) ^ rol(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
    }
    let [a, b, c, d, e, f, g, z] = h;
    for (let i = 0; i < 64; i++) {
      const s1 = rol(e, 6) ^ rol(e, 11) ^ rol(e, 25);
      const t1 = (z + s1 + ((e & f) ^ (~e & g)) + k[i] + w[i]) | 0;
      const s0 = rol(a, 2) ^ rol(a, 13) ^ rol(a, 22);
      const t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [z, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0];
    }
    [a, b, c, d, e, f, g, z].forEach((x, i) => (h[i] = (h[i] + x) | 0));
  }
  return h.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

/** De vorm die gehasht wordt, bv. "luisterpost/p2/1-uur/...". */
export function vorm(puzzel: string, deel: string, waarde: string): string {
  return `luisterpost/${puzzel}/${deel}/${waarde}`;
}

export function deelKlopt(puzzel: string, deel: string, waarde: string | undefined): boolean {
  if (!waarde) return false;
  return HASHES.has(sha256(vorm(puzzel, deel, waarde)).slice(0, 24));
}

/** Welke onderdelen nog niet kloppen. Leeg betekent: opgelost. */
export function fouteDelen(puzzel: string, delen: Record<string, string | undefined>): string[] {
  return Object.entries(delen)
    .filter(([deel, waarde]) => !deelKlopt(puzzel, deel, waarde))
    .map(([deel]) => deel);
}
