/**
 * luisterpost-geluid.ts: de klik op de lijn, zonder geluidsbestand.
 * Wat er gebeurt is altijd ook te zien, dus zonder geluid mis je niets.
 */
let context: AudioContext | null = null;

function haalContext(): AudioContext | null {
  try {
    context ??= new AudioContext();
    return context;
  } catch {
    return null;
  }
}

// Browsers laten pas geluid toe na een tik. Zo staat alles klaar voor de klik.
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => void haalContext()?.resume(), { once: true });
}

export function klik(): void {
  navigator.vibrate?.(40);
  const ctx = haalContext();
  if (!ctx || ctx.state !== 'running') return;
  for (const [wacht, toon] of [
    [0, 1400],
    [0.09, 700],
  ] as const) {
    const osc = ctx.createOscillator();
    const volume = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = toon;
    const t = ctx.currentTime + wacht;
    volume.gain.setValueAtTime(0.18, t);
    volume.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(volume).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.05);
  }
}
