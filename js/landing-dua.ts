/** Landingspagina D.U.A. (/dua/): dossier, aantal spelers en de easter egg. */
import { teksten } from '../shared/js/i18n.ts';
import { initLanding, koppelAantalSpelers } from './landing.ts';

initLanding({ drempel: 0.1 });

koppelAantalSpelers();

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
