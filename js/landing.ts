/**
 * landing.ts: gedeelde stukjes voor de drie landingspagina's (home, Kamer 14,
 * D.U.A.): navigatiebalk, gsm-menu, scroll-reveal, FAQ en het
 * boekingsformulier. Stond vroeger drie keer als los <script> in de HTML.
 */
import { huidigeTaal, teksten, type Taal } from '../shared/js/i18n.ts';
import { speltaalVoorBoeking } from '../shared/js/speltaal.ts';
import { experienceUitPad, meetEvent } from '../shared/js/meet.ts';
import { isGeldigeSessieCode } from '../shared/js/sessiecode.ts';

/** Navigatiebalk krijgt een achtergrond zodra je scrollt. */
export function koppelNavbar(): void {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  const update = () => navbar.classList.toggle('scrolled', window.scrollY > 50);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/** Hamburgermenu op gsm; sluit weer na een klik op een link. */
export function koppelGsmMenu(): void {
  const knop = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if (!knop || !links) return;
  const zet = (open: boolean) => {
    links.classList.toggle('open', open);
    knop.classList.toggle('open', open);
    knop.setAttribute('aria-expanded', String(open));
  };
  knop.addEventListener('click', () => zet(!links.classList.contains('open')));
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => zet(false)));
}

export interface RevealOpties {
  /** Hoeveel van een element zichtbaar moet zijn (0 tot 1). */
  drempel?: number;
  /** Rasters waarvan de kinderen na elkaar verschijnen (vertraging per kaart). */
  getrapt?: string;
}

/** Elementen met .reveal krijgen .visible zodra ze in beeld komen. */
export function koppelReveal({ drempel = 0.12, getrapt }: RevealOpties = {}): void {
  if (getrapt) {
    document.querySelectorAll(getrapt).forEach(raster => {
      raster.querySelectorAll<HTMLElement>('.reveal').forEach((el, i) => {
        el.style.transitionDelay = `${i * 90}ms`;
      });
    });
  }
  const elementen = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    elementen.forEach(el => el.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver(
    entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          io.unobserve(e.target);
        }
      });
    },
    { threshold: drempel },
  );
  elementen.forEach(el => io.observe(el));
}

/** FAQ: één vraag tegelijk open. */
export function koppelFaq(): void {
  document.querySelectorAll<HTMLElement>('.faq-q').forEach(knop => {
    knop.addEventListener('click', () => {
      const item = knop.parentElement;
      if (!item) return;
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });
}

/** Nederlandse foutmelding (de pagina toont die in haar eigen taal, zie i18n/teksten). */
export const BOEK_FOUT_TEKST = teksten('nl').boekFout;

/** Antwoord van de Make-webhook na een geslaagde boeking. */
export interface BoekAntwoord {
  sessieCode: string;
  link: string;
}

/** Alleen een antwoord met een geldige code en een link naar onze eigen site telt als gelukt. */
export function leesBoekAntwoord(data: unknown): BoekAntwoord {
  const d = data as Partial<BoekAntwoord> | null;
  if (
    typeof d?.sessieCode !== 'string' ||
    !isGeldigeSessieCode(d.sessieCode) ||
    typeof d.link !== 'string' ||
    !d.link.startsWith('https://bureau-x.be/experiences/')
  ) {
    throw new Error('Onverwacht antwoord van de boekingsdienst');
  }
  return { sessieCode: d.sessieCode, link: d.link };
}

/**
 * Velden die de browser zelf toevoegt aan een boeking (zie docs/make-scenario.md):
 * - taal: taal van de pagina, dus van de mail;
 * - speltaal: taal van het spel, die Make in de sessie zet;
 * - datumTekst: leeg, want het formulier vraagt geen datum (Make zet er een standaardtekst);
 * - email_speler_2 tot 4: Make verwacht een adres per speler en telt er bij D.U.A. de
 *   spelers mee. Het formulier vraagt één adres, dus herhalen we dat per speler.
 */
export function vulBoekingAan(velden: URLSearchParams, paginaTaal: Taal = huidigeTaal()): void {
  velden.set('taal', paginaTaal);
  velden.set('speltaal', speltaalVoorBoeking(velden.get('experience') ?? '', paginaTaal));
  velden.set('datumTekst', '');
  const adres = velden.get('email_speler_1') ?? '';
  const aantal = Number(velden.get('aantal_spelers') ?? 2);
  for (const nr of [2, 3, 4]) velden.set(`email_speler_${nr}`, nr <= aantal ? adres : '');
}

/**
 * Vult het bevestigingsblok: eerst de link om door te sturen (kopiëren of
 * WhatsApp), dan pas de knop naar het spel. Zo boekt niet elke speler apart.
 */
function toonBevestiging(ok: HTMLElement, antwoord: BoekAntwoord, adres: string): void {
  const mail = ok.querySelector<HTMLElement>('[data-boek="mail"]');
  if (mail) mail.textContent = adres;
  const linktekst = ok.querySelector<HTMLElement>('[data-boek="linktekst"]');
  if (linktekst) linktekst.textContent = antwoord.link;
  const whatsapp = ok.querySelector<HTMLAnchorElement>('[data-boek="whatsapp"]');
  if (whatsapp) {
    const bericht = `${teksten().whatsappUitnodiging} ${antwoord.link}`;
    whatsapp.href = `https://wa.me/?text=${encodeURIComponent(bericht)}`;
  }
  const link = ok.querySelector<HTMLAnchorElement>('[data-boek="link"]');
  if (link) link.href = antwoord.link;
  const kopieer = ok.querySelector<HTMLButtonElement>('[data-boek="kopieer"]');
  kopieer?.addEventListener('click', () => {
    void navigator.clipboard
      ?.writeText(antwoord.link)
      .then(() => {
        kopieer.textContent = teksten().linkGekopieerd;
      })
      .catch(() => {
        // Klembord geweigerd: selecteer de link, dan kan de speler zelf kopiëren.
        if (linktekst) getSelection()?.selectAllChildren(linktekst);
      });
  });
  ok.style.display = 'block';
  // Het formulier valt weg, dus de pagina verspringt: begin bovenaan bij stap 1.
  ok.scrollIntoView?.({ block: 'start' });
}

/**
 * Boekingsformulier: stuurt de gegevens naar de Make-webhook (form.action).
 * Make maakt de sessie aan, antwoordt meteen met de code en de link, en mailt
 * daarna de link. De pagina toont de link dus direct. Lukt het niet, dan
 * blijft het formulier staan en verschijnt #boek-fout, zodat niemand denkt dat
 * de boeking binnen is. Zie docs/make-scenario.md.
 *
 * Bewust een "simple request" (form-urlencoded, geen eigen headers): zo is er
 * geen CORS-preflight nodig richting Make.
 */
export function koppelBoekformulier(fetcher: typeof fetch = (...a) => fetch(...a)): void {
  const form = document.getElementById('boekForm') as HTMLFormElement | null;
  if (!form) return;

  const ok = document.getElementById('boek-ok');
  const fout = document.getElementById('boek-fout');
  const knop = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const knopTekst = knop?.textContent ?? teksten().boekStart;

  async function verstuur(form: HTMLFormElement): Promise<void> {
    if (fout) fout.hidden = true;
    if (knop) {
      knop.disabled = true;
      knop.textContent = teksten().boekBezig;
    }
    try {
      const velden = new URLSearchParams();
      new FormData(form).forEach((waarde, naam) => {
        if (typeof waarde === 'string') velden.append(naam, waarde.trim());
      });
      vulBoekingAan(velden);

      const res = await fetcher(form.action, { method: 'POST', body: velden });
      if (!res.ok) throw new Error(`Boekingsdienst antwoordde ${res.status}`);
      const antwoord = leesBoekAntwoord(await res.json());

      form.style.display = 'none';
      if (ok) toonBevestiging(ok, antwoord, velden.get('email_speler_1') ?? '');
      meetEvent('reservation_submit', { experience: experienceUitPad() });
    } catch (err) {
      console.error('Boeking versturen mislukt:', err);
      if (knop) {
        knop.disabled = false;
        knop.textContent = knopTekst;
      }
      if (fout) {
        fout.textContent = teksten().boekFout;
        fout.hidden = false;
      }
    }
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    void verstuur(form);
  });
}

/** De knoppen voor het aantal spelers in het boekingsformulier. */
export function koppelAantalSpelers(): void {
  const knoppen = document.querySelectorAll<HTMLElement>('.speler-btn');
  const veld = document.getElementById('aantalSpelers') as HTMLInputElement | null;
  knoppen.forEach(knop => {
    knop.addEventListener('click', () => {
      knoppen.forEach(b => {
        b.classList.toggle('active', b === knop);
        b.setAttribute('aria-pressed', String(b === knop));
      });
      if (veld) veld.value = knop.dataset['n'] ?? veld.value;
    });
  });
}

/** Alles samen, voor een gewone landingspagina. */
export function initLanding(reveal: RevealOpties = {}): void {
  koppelNavbar();
  koppelGsmMenu();
  koppelReveal(reveal);
  koppelFaq();
  koppelBoekformulier();
}
