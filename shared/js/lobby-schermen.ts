/**
 * lobby-schermen.ts: de schermen van de lobby tekenen, zonder te weten wat erachter zit.
 * De flow zelf (code nakijken, rol claimen, doorsturen) staat in lobby-ui.ts.
 */
import { teksten } from './i18n.ts';

/** Wisselt het actieve .scherm naar `id` en scrollt naar boven. */
export function activeerScherm(id: string): void {
  document.querySelectorAll('.scherm').forEach(s => s.classList.remove('actief'));
  document.getElementById(id)?.classList.add('actief');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Houdt de speler op het rolscherm bij gebruik van de browserterugknop. */
export function bewaakRolScherm(): void {
  window.addEventListener('popstate', () => {
    if (document.querySelector('.scherm.actief')?.id === 'scherm-rol') {
      history.pushState({ scherm: 'rol' }, '');
    }
  });
}

// ── Codescherm ────────────────────────────────────────────
const codeVeld = () => document.getElementById('sessieCodeInput') as HTMLInputElement | null;
const codeFout = () => document.querySelector<HTMLElement>('#scherm-code .code-fout');

export const leesCodeVeld = (): string => codeVeld()?.value ?? '';

export function vulCodeVeld(code: string): void {
  const veld = codeVeld();
  if (veld) veld.value = code;
}

export function toonCodeFout(tekst: string): void {
  codeVeld()?.classList.add('invoer-fout');
  const fout = codeFout();
  if (!fout) return;
  fout.textContent = tekst;
  fout.classList.remove('verborgen');
}

export function wisCodeFout(): void {
  codeVeld()?.classList.remove('invoer-fout');
  codeFout()?.classList.add('verborgen');
}

/** Koppelt het sessiecode-invoerveld: fout wissen bij typen, Enter = valideren. */
export function koppelCodeInvoer(valideer: () => void): void {
  const veld = codeVeld();
  veld?.addEventListener('input', wisCodeFout);
  veld?.addEventListener('keydown', e => {
    if (e.key === 'Enter') valideer();
  });
}

/** Zet de knop op "Controleren…". Geeft een functie terug die de knop herstelt. */
export function zetCodeKnopBezig(): () => void {
  const knop = document.querySelector<HTMLButtonElement>('#scherm-code .btn-game');
  if (!knop) return () => undefined;
  const inhoud = [...knop.childNodes];
  knop.disabled = true;
  knop.textContent = teksten().lobbyControleren;
  return () => {
    knop.disabled = false;
    knop.replaceChildren(...inhoud);
  };
}

// ── Rolscherm ─────────────────────────────────────────────
const rolKaart = (rol: string) => document.getElementById(`rol-kaart-${rol}`);

/** Toont of een rol nog vrij is. Een bezette kaart reageert niet op een klik. */
export function tekenRol(rol: string, isBezet: boolean, bijKeuze: () => void): void {
  const kaart = rolKaart(rol);
  if (!kaart) return;
  kaart.classList.toggle('rol-bezet', isBezet);
  kaart.onclick = isBezet ? null : bijKeuze;
  kaart.querySelector('.rol-bezet-label')?.classList.toggle('verborgen', !isBezet);
  kaart.querySelector('.rol-knop')?.classList.toggle('verborgen', isBezet);
}

export function zetRolLadend(rol: string, isLadend: boolean): void {
  rolKaart(rol)?.classList.toggle('rol-laden', isLadend);
}

export function toonRolFout(tekst: string): void {
  const fout = document.getElementById('rol-fout');
  if (!fout) return;
  fout.textContent = tekst;
  fout.classList.remove('verborgen');
}

export function wisRolFout(): void {
  document.getElementById('rol-fout')?.classList.add('verborgen');
}

/** Biedt aan om met een eerder gekozen rol verder te gaan. */
export function toonHervatBanner(rolNaam: string, bijVerder: () => void): void {
  if (document.getElementById('rol-hervat')) return;
  const tekst = document.createElement('span');
  tekst.className = 'rol-hervat-tekst';
  tekst.textContent = teksten().lobbyEerdereRol(rolNaam);

  const knop = document.createElement('button');
  knop.type = 'button';
  knop.className = 'rol-hervat-knop';
  knop.textContent = teksten().lobbyVerder;
  knop.addEventListener('click', bijVerder);

  const banner = document.createElement('div');
  banner.id = 'rol-hervat';
  banner.className = 'rol-hervat';
  banner.append(tekst, knop);
  document.getElementById('scherm-rol')?.firstElementChild?.prepend(banner);
}

export function wisHervatBanner(): void {
  document.getElementById('rol-hervat')?.remove();
}
