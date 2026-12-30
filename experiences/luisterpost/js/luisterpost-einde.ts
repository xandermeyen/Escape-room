/** luisterpost-einde.ts: de uitleg, de stemming en het eindscherm. */
import { requireEl } from '../../../shared/js/utils.ts';
import { koppelDeelKnop } from '../../../shared/js/deel.ts';
import { koppelReviewFormulier } from '../../../shared/js/review-form.ts';
import { meetSpel } from '../../../shared/js/meet.ts';
import { klokTekst, knop, maak, zetTekst } from './luisterpost-dom.ts';
import { spreek, zetSfeer } from './luisterpost-geluid.ts';
import {
  KEUZES,
  telStemmen,
  vatSamen,
  type Post,
  type Stemkeuze,
  POST_NAMEN,
} from './luisterpost-regels.ts';
import { bewaarMeting, rondAf } from './luisterpost-sessie.ts';
import { kruiper, naamKlopt, spel, veld, verder, zet, type Deel } from './luisterpost-spel.ts';
import { vertragingen } from './luisterpost-lampscherm.ts';
import type { EindeId } from './luisterpost-slot.ts';

// Verklapt het verhaal, dus pas laden als de groep er (bijna) is.
const slot = () => import('./luisterpost-slot.ts');

/**
 * Haalt het slot al op tijdens de draad, zodat een haperend netwerk de finale niet
 * ophoudt. Lukt het niet, dan probeert de scène zelf het later opnieuw.
 */
export function laadSlotAlvast(): void {
  void slot().catch(() => undefined);
}

const deuropening = () =>
  maak('img', {
    class: 'deuropening',
    src: '/experiences/luisterpost/kamers/deuropening.svg',
    alt: 'Een vrouw in verpleegstersuniform in de deuropening, met een olielamp naast haar.',
    width: 500,
    height: 640,
  });

export async function bouwWaarom(): Promise<Deel> {
  const s = await slot();
  const goed = naamKlopt();
  if (goed) spreek('waarom', 'Godelieve', s.GODELIEVE, false);
  return {
    el: maak(
      'section',
      { class: 'verhaal' },
      ...(goed ? [deuropening()] : []),
      maak(
        'div',
        {},
        maak('h1', {}, goed ? 'Het bericht is over de grens' : 'Jullie zijn erdoor'),
        ...(goed
          ? [
              maak('ol', { class: 'waarom' }, ...s.WAAROM.map(z => maak('li', {}, z))),
              maak('blockquote', {}, s.GODELIEVE),
            ]
          : [maak('p', {}, s.VERKEERD_WAAROM)]),
        maak(
          'div',
          { class: 'knoppen' },
          Object.assign(knop(goed ? 'Beslis over haar' : 'Verder', verder, 'hoofd'), {
            id: 'btn-waarom',
          }),
        ),
      ),
    ),
  };
}

const stem = (p: Post) => veld(`stem-${p}`);

export async function bouwStemming(): Promise<Deel> {
  const s = await slot();
  const ik = spel.keten.includes(spel.ik) ? spel.ik : 'pastorie';
  const knoppen = KEUZES.map(id => {
    const k = knop('', () => zet(`stem-${ik}`, id), 'stem');
    k.dataset.stem = id;
    k.append(maak('strong', {}, s.STEMKEUZES[id].titel), maak('span', {}, s.STEMKEUZES[id].tekst));
    return [id, k] as const;
  });
  const status = maak('p', { role: 'status', id: 'stem-status' });
  const lijst = maak('ul', { class: 'stand', id: 'stem-lijst' });
  const vast = knop('Dit is onze keuze', verder, 'hoofd');
  vast.id = 'btn-stem';
  return {
    el: maak(
      'section',
      { class: 'verhaal' },
      deuropening(),
      maak(
        'div',
        {},
        maak('h1', {}, 'Wat doen jullie met haar?'),
        maak('p', {}, 'Stem eerst alleen, zonder te overleggen. Geen van de drie is de juiste.'),
        maak(
          'div',
          { class: 'stemmen', role: 'group', 'aria-label': 'Jouw stem' },
          ...knoppen.map(k => k[1]),
        ),
        status,
        lijst,
        maak('div', { class: 'knoppen' }, vast),
      ),
    ),
    ververs: () => {
      for (const [id, k] of knoppen) k.setAttribute('aria-pressed', String(stem(ik) === id));
      const n = spel.keten.filter(stem).length;
      const alle = n === spel.keten.length;
      zetTekst(
        status,
        alle
          ? 'Alle stemmen liggen op tafel. Praat erover. Wie wil, verandert zijn stem.'
          : `${n} van de ${spel.keten.length} hebben gestemd.`,
      );
      lijst.replaceChildren(
        ...(alle
          ? spel.keten.map(p =>
              maak(
                'li',
                {},
                maak('span', {}, POST_NAMEN[p]),
                maak('span', {}, s.STEMKEUZES[stem(p) as Stemkeuze].titel),
              ),
            )
          : []),
      );
      vast.hidden = !alle;
    },
  };
}

function uitkomst(): EindeId {
  if (!naamKlopt()) return 'verkeerd';
  return telStemmen(Object.fromEntries(spel.keten.map(p => [p, stem(p)])), kruiper());
}

let getoond = false;

/**
 * Het eindscherm, één keer. `bel`: de klok is om. Laadt het slot niet, dan gooit dit en
 * mag je het opnieuw proberen.
 */
export async function toonEinde(bel = false): Promise<void> {
  if (getoond) return;
  const s = await slot();
  getoond = true;
  const id: EindeId = bel ? 'bel' : uitkomst();
  const einde = s.EINDES[id];
  requireEl('scherm').hidden = true;
  requireEl('scherm-einde').hidden = false;
  document.body.classList.remove('stil', 'praten');
  zetSfeer(null);
  scrollTo(0, 0);

  requireEl('einde-nr').textContent = `Einde ${einde.nr} van 5`;
  requireEl('einde-titel').textContent = einde.titel;
  requireEl('einde-tekst').replaceChildren(...einde.tekst.map(t => maak('p', {}, t)));
  requireEl('einde-echt').textContent = s.ECHT;
  requireEl('einde-verzonnen').textContent = s.VERZONNEN;

  const gestemd = !bel && id !== 'verkeerd';
  requireEl('einde-stemmen').replaceChildren(
    ...(gestemd
      ? spel.keten.map(p =>
          maak(
            'li',
            {},
            maak('span', {}, POST_NAMEN[p]),
            maak('span', {}, s.STEMKEUZES[stem(p) as Stemkeuze]?.titel ?? 'niet gestemd'),
          ),
        )
      : []),
  );
  // Wie het verhaal niet helemaal zag, krijgt het hier te lezen.
  requireEl('einde-oplossing').hidden = gestemd;
  requireEl('einde-snap').hidden = !gestemd;
  if (!gestemd)
    requireEl('oplossing-lijst').replaceChildren(...s.OPLOSSING.map(z => maak('li', {}, z)));

  const hints = Object.entries(spel.velden)
    .filter(([naam]) => naam.startsWith('hint-'))
    .reduce((som, [, n]) => som + Number(n), 0);
  const duur = spel.klokStart ? spel.fase.start - spel.klokStart : 0;
  const tijd = klokTekst(duur);
  if (!bel)
    requireEl('einde-tijd').textContent =
      `Jullie deden er ${tijd} minuten over, met ${hints} ${hints === 1 ? 'hint' : 'hints'}.`;

  koppelDeelKnop('btn-deel-resultaat', () =>
    bel
      ? 'Wij speelden De Luisterpost, de online escape room waarin je groep soms moet zwijgen. Ze stonden op de trap. https://bureau-x.be/luisterpost/'
      : `Wij kregen einde ${einde.nr} van 5 in De Luisterpost, "${einde.titel}", in ${tijd}. https://bureau-x.be/luisterpost/`,
  );
  koppelReviewFormulier('luisterpost', spel.code);
  requireEl('snap').addEventListener('click', e => {
    const waarde = (e.target as HTMLElement).dataset?.snap;
    if (!waarde) return;
    zet(`snap-${spel.ik}`, waarde);
    requireEl('snap')
      .querySelectorAll<HTMLElement>('button')
      .forEach(k => k.setAttribute('aria-pressed', String(k.dataset.snap === waarde)));
  });

  meetSpel(bel ? 'game_fail' : 'game_complete', spel.code);
  const meting = vatSamen(vertragingen);
  if (meting) void bewaarMeting(spel.code, spel.ik, meting);
  if (!bel) void rondAf(spel.code, id);
}
