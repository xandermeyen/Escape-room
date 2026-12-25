/** Landingspagina D.U.A. (/dua/): dossier, aantal spelers en de easter egg. */
import { teksten } from '../shared/js/i18n.ts';
import { initLanding } from './landing.ts';

initLanding({ drempel: 0.1 });

// ── Dossier openklappen ──
const dossierKnop = document.getElementById('dossierToggle');
const dossier = document.getElementById('dossierBody');
if (dossierKnop && dossier) {
  dossierKnop.addEventListener('click', () => {
    const open = dossier.classList.toggle('open');
    dossierKnop.classList.toggle('open', open);
    const label = dossierKnop.querySelector('.label-text');
    if (label) label.textContent = open ? teksten().dossierDicht : teksten().dossierOpen;
  });
}

// ── Aantal spelers ──
export function kiesAantalSpelers(n: number): void {
  document.querySelectorAll<HTMLElement>('.speler-btn').forEach(b => {
    const gekozen = Number(b.dataset['n']) === n;
    b.classList.toggle('active', gekozen);
    b.setAttribute('aria-pressed', String(gekozen));
  });
  const veld = document.getElementById('aantalSpelers') as HTMLInputElement | null;
  if (veld) veld.value = String(n);
}

document.querySelectorAll<HTMLElement>('.speler-btn').forEach(knop => {
  knop.addEventListener('click', () => kiesAantalSpelers(parseInt(knop.dataset['n'] ?? '2', 10)));
});

// ── Easter egg: typ "goedertier" op de pagina ──
const WOORD = 'goedertier';
let buffer = '';
const toast = document.createElement('div');
toast.className = 'goedertier-toast';
toast.setAttribute('role', 'status');
const bron = document.createElement('span');
bron.className = 'goedertier-bron';
bron.textContent = teksten().goedertierBron;
const [citaatBegin, citaatEinde] = teksten().goedertierCitaat;
toast.append(citaatBegin, document.createElement('br'), citaatEinde, bron);
document.body.appendChild(toast);

document.addEventListener('keydown', e => {
  buffer = (buffer + e.key).toLowerCase().slice(-WOORD.length);
  if (buffer !== WOORD) return;
  toast.classList.add('zichtbaar');
  setTimeout(() => toast.classList.remove('zichtbaar'), 5000);
});
