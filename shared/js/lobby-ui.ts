/**
 * lobby-ui.ts: gedeelde lobbyflow van Kamer 14 en D.U.A.
 * De rolset, de doelpagina's en experience-specifieke stappen (bv. initDua)
 * komen binnen via `LobbyConfig`. De rest van de flow is voor elk spel dezelfde: code
 * nakijken, rollen live tonen, claimen en na een herlaad verdergaan.
 *
 * Wat er op het scherm komt staat in lobby-schermen.ts, wat de browser onthoudt in
 * lobby-opslag.ts.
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
import { gekozenRol, huidigeCode, wachtendeRol } from './lobby-opslag.ts';
import {
  activeerScherm,
  bewaakRolScherm,
  koppelCodeInvoer,
  leesCodeVeld,
  tekenRol,
  toonCodeFout,
  toonHervatBanner,
  toonRolFout,
  vulCodeVeld,
  wisCodeFout,
  wisHervatBanner,
  wisRolFout,
  zetCodeKnopBezig,
  zetRolLadend,
} from './lobby-schermen.ts';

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

/** Zet de code in het adres, zodat herladen en doorsturen in dezelfde sessie uitkomen. */
function zetCodeInAdres(code: string): void {
  history.replaceState(history.state, '', `?sessie=${encodeURIComponent(code)}`);
}

function codeUitAdres(): string | null {
  const ruw = new URLSearchParams(window.location.search).get('sessie');
  return ruw ? normaliseerSessieCode(ruw) : null;
}

/** Houdt de rolkaarten bij zolang het rolscherm open is. */
function maakRolVolger(rollen: string[], bijKeuze: (rol: string) => void) {
  let stopLuisteren: (() => void) | null = null;
  let spelers: Record<string, string> = {};

  function stop(): void {
    stopLuisteren?.();
    stopLuisteren = null;
  }

  function start(code: string): void {
    stop();
    // In demomodus is elke rol altijd vrij (zie demo.ts).
    const isDemo = isDemoCode(code);
    stopLuisteren = luisterNaarRollen(code, nieuw => {
      spelers = nieuw;
      for (const rol of rollen)
        tekenRol(rol, !isDemo && nieuw[rol] === 'bezet', () => bijKeuze(rol));
    });
  }

  return { start, stop, spelers: () => spelers };
}

export function initLobby(config: LobbyConfig): void {
  const volger = maakRolVolger(Object.keys(config.rollen), rol => void kiesRol(rol));
  const urlSessie = codeUitAdres();
  if (urlSessie) huidigeCode.bewaar(urlSessie);

  // ── Schermen ──
  function toonScherm(id: string): void {
    activeerScherm(id);
    volger.stop();
    if (id === 'scherm-rol') toonRolkeuze();
  }

  function toonRolkeuze(): void {
    history.pushState({ scherm: 'rol' }, '');
    const code = huidigeCode.lees();
    if (!code) return;
    volger.start(code);
    // De rol blijft in Firebase op 'bezet' staan; wie zijn tab verloor kan zo toch verder
    // zonder vast te lopen op "rol al bezet".
    const eerder = gekozenRol.lees(code);
    const rolConfig = eerder ? config.rollen[eerder] : undefined;
    if (eerder && rolConfig) toonHervatBanner(rolConfig.naam, () => betreed(eerder, code));
  }

  // ── Naar het spel, langs het wachtscherm als het spel er een heeft ──
  function naarSpelerPagina(rol: string, code: string): void {
    const rolConfig = config.rollen[rol];
    if (!rolConfig) return;
    const rolParam = config.metRolParam ? `&rol=${encodeURIComponent(rol)}` : '';
    window.location.href = `${rolConfig.pagina}?sessie=${encodeURIComponent(code)}${rolParam}`;
  }

  function betreed(rol: string, code: string): void {
    if (!config.wacht) {
      naarSpelerPagina(rol, code);
      return;
    }
    wachtendeRol.bewaar(code, rol);
    zetCodeInAdres(code);
    toonScherm('scherm-wacht');
    config.wacht({
      code,
      rol,
      naarSpel: () => {
        wachtendeRol.wis(code);
        naarSpelerPagina(rol, code);
      },
      naarRolkeuze: over => {
        wachtendeRol.wis(code);
        gekozenRol.wis(code);
        wisHervatBanner();
        if (over) {
          huidigeCode.bewaar(over.code);
          zetCodeInAdres(over.code);
          void markeerGeopend(over.code);
        }
        toonScherm('scherm-rol');
        if (over) void kiesRol(over.rol);
      },
    });
  }

  // ── Sessiecode nakijken ──
  /** Zoekt de sessie en opent de rolkeuze. False als de code niet bestaat. */
  async function openSessie(invoer: string): Promise<boolean> {
    const code = await zoekSessieCode(invoer);
    if (!code) return false;
    vulCodeVeld(code);
    huidigeCode.bewaar(code);
    void markeerGeopend(code);
    await config.naValidatie?.(code);
    wisCodeFout();
    toonScherm('scherm-rol');
    return true;
  }

  async function valideerCode(): Promise<void> {
    const code = normaliseerSessieCode(leesCodeVeld());
    if (code.length < 3) {
      toonCodeFout(teksten().lobbyGeenCode);
      return;
    }
    const herstelKnop = zetCodeKnopBezig();
    try {
      if (!(await openSessie(code))) toonCodeFout(teksten().lobbyOngeldig);
    } catch (err) {
      console.error('Firebase fout:', err);
      toonCodeFout(teksten().lobbyVerbinding);
    } finally {
      herstelKnop();
    }
  }

  /**
   * De beginknop slaat het codescherm over als de code al in het adres zat. Faalt de
   * controle (bv. geen netwerk), dan belandt de speler op het codescherm met de code al
   * ingevuld, in plaats van op een knop die niets lijkt te doen.
   */
  async function begin(): Promise<void> {
    if (urlSessie) {
      try {
        if (await openSessie(urlSessie)) return;
      } catch (err) {
        console.error('Firebase fout:', err);
      }
      vulCodeVeld(urlSessie);
    }
    toonScherm('scherm-code');
  }

  // ── Rol claimen ──
  async function kiesRol(rol: string): Promise<void> {
    const code = huidigeCode.lees();
    if (!code) {
      toonScherm('scherm-code');
      return;
    }
    // Demo: geen rol claimen, zodat de sessie altijd opnieuw te tonen is.
    if (isDemoCode(code)) {
      naarSpelerPagina(rol, code);
      return;
    }
    const blokkade = config.magClaimen?.(rol, volger.spelers());
    if (blokkade) {
      toonRolFout(blokkade);
      return;
    }

    zetRolLadend(rol, true);
    wisRolFout();
    try {
      if (await claimRol(code, rol)) {
        gekozenRol.bewaar(code, rol);
        betreed(rol, code);
      } else {
        toonRolFout(teksten().lobbyRolBezet);
      }
    } catch (err) {
      console.error('Fout bij claimen van rol:', err);
      toonRolFout(teksten().lobbyRolVerbinding);
    } finally {
      zetRolLadend(rol, false);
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
  document.getElementById('btn-begin')?.addEventListener('click', () => void begin());
  bewaakRolScherm();
  // reCAPTCHA-melding enkel als App Check in deze build aanstaat.
  toonRecaptchaMeldingen();

  // Stond dit tabblad op het wachtscherm toen het herlaadde? Dan meteen terug daarheen.
  const wachtRol = urlSessie && config.wacht ? wachtendeRol.lees(urlSessie) : null;
  if (urlSessie && wachtRol && config.rollen[wachtRol]) betreed(wachtRol, urlSessie);
}
