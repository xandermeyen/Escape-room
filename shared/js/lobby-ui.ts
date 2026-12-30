/**
 * lobby-ui.ts — gedeelde lobbyflow voor beide experiences.
 * De rolset, de doelpagina's en experience-specifieke stappen (bv. initDua)
 * komen binnen via `LobbyConfig`; de rest van de flow — code valideren,
 * rollen live tonen, claimen, terugkeer-banner — is identiek en leeft hier.
 */
import { isDemoCode } from './demo.ts';
import { toonRecaptchaMeldingen } from './app-check-status.ts';
import { koppelActies } from './acties.ts';
import { maakKlikbaar } from './toegankelijk.ts';
import {
  zoekSessieCode,
  normaliseerSessieCode,
  markeerGeopend,
  claimRol,
  luisterNaarRollen,
} from './session.ts';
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

/** Koppelt het sessiecode-invoerveld: fout wissen bij typen, Enter = valideren. */
export function koppelCodeInvoer(valideer: () => void): void {
  const input = document.getElementById('sessieCodeInput') as HTMLInputElement | null;
  if (!input) return;
  input.addEventListener('input', () => {
    input.classList.remove('invoer-fout');
    document.querySelector('#scherm-code .code-fout')?.classList.add('verborgen');
  });
  input.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') valideer();
  });
}

// ─────────────────────────────────────────────
// Volledige lobbyflow
// ─────────────────────────────────────────────

export interface RolConfig {
  /** Doelpagina van de rol, bv. 'speler-a.html'. */
  pagina: string;
  /** Weergavenaam, bv. 'Speler A' of 'De Schrijver'. */
  naam: string;
}

/** Wat een wachtscherm nodig heeft om de speler verder of terug te sturen. */
export interface WachtContext {
  code: string;
  rol: string;
  /** Naar de spelerpagina. */
  naarSpel: () => void;
  /** Terug naar de rolkeuze, eventueel in een andere sessie (daar meteen `rol` claimen). */
  naarRolkeuze: (over?: { code: string; rol: string }) => void;
}

export interface LobbyConfig {
  rollen: Record<string, RolConfig>;
  /** Voeg &rol= toe aan de spelerpagina-URL (D.U.A.). */
  metRolParam?: boolean;
  /** Extra stap na een geldige code, bv. initDua (idempotent). */
  naValidatie?: (code: string) => Promise<void>;
  /**
   * Extra check vóór het claimen. Geeft een foutmelding terug om de claim te
   * blokkeren, of null om door te laten. `spelers` is de live rolstatus.
   */
  magClaimen?: (rol: string, spelers: Record<string, string>) => string | null;
  /**
   * Scherm tussen rolkeuze en spel (#scherm-wacht), voor een spel dat pas mag starten
   * als iedereen er is. Zonder dit gaat een speler meteen door.
   */
  wacht?: (ctx: WachtContext) => void;
}

const ROL_OPSLAG_PREFIX = 'bureaux-rol-';
// Per tabblad: wie even naar WhatsApp gaat en een herladen pagina terugkrijgt, komt zo
// weer op het wachtscherm. Niet in localStorage, want twee tabbladen in één browser
// kunnen elk een andere rol spelen.
const WACHT_OPSLAG_PREFIX = 'bureaux-wacht-';

export function initLobby(config: LobbyConfig): void {
  const rolNamen = Object.keys(config.rollen);
  let rollenUnsubscribe: (() => void) | null = null;
  let laatsteSpelers: Record<string, string> = {};

  // reCAPTCHA-melding enkel als App Check in deze build aanstaat.
  toonRecaptchaMeldingen();

  // ── Sessiecode uit URL ──
  const urlRuw = new URLSearchParams(window.location.search).get('sessie');
  const urlSessie = urlRuw ? normaliseerSessieCode(urlRuw) : null;
  if (urlSessie) sessionStorage.setItem('sessieCode', urlSessie);

  // ── Schermen ──
  function toonScherm(id: string): void {
    activeerScherm(id);
    if (id === 'scherm-rol') {
      history.pushState({ scherm: 'rol' }, '');
      startRolListener();
      toonHervatBanner();
    } else {
      stopRolListener();
    }
  }

  bewaakRolScherm();

  // ── Live rolstatus ──
  function startRolListener(): void {
    const code = sessionStorage.getItem('sessieCode');
    if (!code) return;
    stopRolListener();
    rollenUnsubscribe = luisterNaarRollen(code, spelers => {
      laatsteSpelers = spelers;
      // In demomodus is elke rol altijd vrij (zie demo.ts).
      rolNamen.forEach(rol => setRolStatus(rol, !isDemoCode(code) && spelers[rol] === 'bezet'));
    });
  }

  function stopRolListener(): void {
    rollenUnsubscribe?.();
    rollenUnsubscribe = null;
  }

  function setRolStatus(rol: string, bezet: boolean): void {
    const kaart = document.getElementById(`rol-kaart-${rol}`);
    if (!kaart) return;
    const label = kaart.querySelector<HTMLElement>('.rol-bezet-label');
    const kiesKnop = kaart.querySelector<HTMLElement>('.rol-knop');

    kaart.classList.toggle('rol-bezet', bezet);
    if (bezet) {
      kaart.onclick = null;
      label?.classList.remove('verborgen');
      kiesKnop?.classList.add('verborgen');
    } else {
      kaart.onclick = () => kiesRol(rol);
      label?.classList.add('verborgen');
      kiesKnop?.classList.remove('verborgen');
    }
  }

  // ── Terugkeer: eerder geclaimde rol hervatten ──
  // De rol blijft in Firebase op 'bezet' staan; wie zijn tab verloor kan zo
  // toch verder zonder vast te lopen op "rol al bezet".
  function toonHervatBanner(): void {
    const code = sessionStorage.getItem('sessieCode');
    if (!code) return;
    const eerderGekozen = localStorage.getItem(ROL_OPSLAG_PREFIX + code);
    const rolConfig = eerderGekozen ? config.rollen[eerderGekozen] : undefined;
    if (!eerderGekozen || !rolConfig) return;

    let banner = document.getElementById('rol-hervat');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'rol-hervat';
      banner.className = 'rol-hervat';

      const tekst = document.createElement('span');
      tekst.className = 'rol-hervat-tekst';
      tekst.textContent = teksten().lobbyEerdereRol(rolConfig.naam);

      const knop = document.createElement('button');
      knop.type = 'button';
      knop.className = 'rol-hervat-knop';
      knop.textContent = teksten().lobbyVerder;
      knop.addEventListener('click', () => {
        betreed(eerderGekozen, code);
      });

      banner.appendChild(tekst);
      banner.appendChild(knop);
      const scherm = document.getElementById('scherm-rol');
      scherm?.firstElementChild?.prepend(banner);
    }
  }

  function naarSpelerPagina(rol: string, code: string): void {
    const rolConfig = config.rollen[rol];
    if (!rolConfig) return;
    const rolParam = config.metRolParam ? `&rol=${encodeURIComponent(rol)}` : '';
    window.location.href = `${rolConfig.pagina}?sessie=${encodeURIComponent(code)}${rolParam}`;
  }

  // ── Naar het spel, langs het wachtscherm als het spel er een heeft ──
  function betreed(rol: string, code: string): void {
    if (!config.wacht) {
      naarSpelerPagina(rol, code);
      return;
    }
    sessionStorage.setItem(WACHT_OPSLAG_PREFIX + code, rol);
    history.replaceState(history.state, '', `?sessie=${encodeURIComponent(code)}`);
    toonScherm('scherm-wacht');
    config.wacht({
      code,
      rol,
      naarSpel: () => {
        sessionStorage.removeItem(WACHT_OPSLAG_PREFIX + code);
        naarSpelerPagina(rol, code);
      },
      naarRolkeuze: over => {
        sessionStorage.removeItem(WACHT_OPSLAG_PREFIX + code);
        localStorage.removeItem(ROL_OPSLAG_PREFIX + code);
        document.getElementById('rol-hervat')?.remove();
        if (over) {
          sessionStorage.setItem('sessieCode', over.code);
          history.replaceState(history.state, '', `?sessie=${encodeURIComponent(over.code)}`);
          void markeerGeopend(over.code);
        }
        toonScherm('scherm-rol');
        if (over) void kiesRol(over.rol);
      },
    });
  }

  /** Stond dit tabblad op het wachtscherm toen het herlaadde? Dan meteen terug daarheen. */
  function hervatWachten(): void {
    if (!config.wacht || !urlSessie) return;
    const rol = sessionStorage.getItem(WACHT_OPSLAG_PREFIX + urlSessie);
    if (rol && config.rollen[rol]) betreed(rol, urlSessie);
  }

  // ── Sessiecode valideren ──
  async function valideerCode(): Promise<void> {
    const input = document.getElementById('sessieCodeInput') as HTMLInputElement;
    const fout = document.querySelector<HTMLElement>('#scherm-code .code-fout');
    const knop = document.querySelector<HTMLButtonElement>('#scherm-code .btn-game');
    const knopTekst = knop?.innerHTML ?? '';
    const code = normaliseerSessieCode(input.value);

    function toonFout(tekst: string): void {
      input.classList.add('invoer-fout');
      if (fout) {
        fout.textContent = tekst;
        fout.classList.remove('verborgen');
      }
    }

    if (code.length < 3) {
      toonFout(teksten().lobbyGeenCode);
      return;
    }

    if (knop) {
      knop.disabled = true;
      knop.textContent = teksten().lobbyControleren;
    }

    try {
      const gevonden = await zoekSessieCode(code);
      if (!gevonden) {
        toonFout(teksten().lobbyOngeldig);
        return;
      }
      input.value = gevonden;
      sessionStorage.setItem('sessieCode', gevonden);
      void markeerGeopend(gevonden);
      await config.naValidatie?.(gevonden);
      input.classList.remove('invoer-fout');
      fout?.classList.add('verborgen');
      toonScherm('scherm-rol');
    } catch (err) {
      console.error('Firebase fout:', err);
      toonFout(teksten().lobbyVerbinding);
    } finally {
      if (knop) {
        knop.disabled = false;
        // Veilig: dit is de oorspronkelijke markup van de knop zelf.
        // eslint-disable-next-line no-unsanitized/property
        knop.innerHTML = knopTekst;
      }
    }
  }

  // ── Rol claimen ──
  async function kiesRol(rol: string): Promise<void> {
    const code = sessionStorage.getItem('sessieCode');
    if (!code) {
      toonScherm('scherm-code');
      return;
    }

    const kaart = document.getElementById(`rol-kaart-${rol}`);
    const rolFout = document.getElementById('rol-fout');

    function toonRolFout(tekst: string): void {
      if (rolFout) {
        rolFout.textContent = tekst;
        rolFout.classList.remove('verborgen');
      }
    }

    // Demo: geen rol claimen, zodat de sessie altijd opnieuw te tonen is.
    if (isDemoCode(code)) {
      naarSpelerPagina(rol, code);
      return;
    }

    const blokkade = config.magClaimen?.(rol, laatsteSpelers) ?? null;
    if (blokkade) {
      toonRolFout(blokkade);
      return;
    }

    kaart?.classList.add('rol-laden');
    rolFout?.classList.add('verborgen');

    try {
      const succes = await claimRol(code, rol);
      if (succes) {
        localStorage.setItem(ROL_OPSLAG_PREFIX + code, rol);
        betreed(rol, code);
      } else {
        toonRolFout(teksten().lobbyRolBezet);
      }
    } catch (err) {
      console.error('Fout bij claimen van rol:', err);
      toonRolFout(teksten().lobbyRolVerbinding);
    } finally {
      kaart?.classList.remove('rol-laden');
    }
  }

  // ── Knoppen: data-actie in de HTML (zie acties.ts) ──
  koppelActies({
    'valideer-code': () => void valideerCode(),
    scherm: el => toonScherm(el.dataset['doel'] ?? ''),
    'kies-rol': el => void kiesRol(el.dataset['rol'] ?? ''),
  });

  // Rolkaarten zijn divs met data-actie: ook bedienbaar met het toetsenbord.
  document.querySelectorAll<HTMLElement>('.rol-kaart').forEach(kaart => maakKlikbaar(kaart));

  koppelCodeInvoer(() => void valideerCode());

  // ── Begin-knop: sla over naar rolkeuze als code al in URL zat ──
  // Faalt de controle (bv. geen netwerk), dan belandt de speler op het
  // codescherm met de code al ingevuld, in plaats van op een knop die
  // niets lijkt te doen.
  async function begin(): Promise<void> {
    if (urlSessie) {
      try {
        const gevonden = await zoekSessieCode(urlSessie);
        if (gevonden) {
          sessionStorage.setItem('sessieCode', gevonden);
          void markeerGeopend(gevonden);
          await config.naValidatie?.(gevonden);
          toonScherm('scherm-rol');
          return;
        }
      } catch (err) {
        console.error('Firebase fout:', err);
      }
      const input = document.getElementById('sessieCodeInput') as HTMLInputElement | null;
      if (input) input.value = urlSessie;
    }
    toonScherm('scherm-code');
  }
  document.getElementById('btn-begin')?.addEventListener('click', () => void begin());

  hervatWachten();
}
