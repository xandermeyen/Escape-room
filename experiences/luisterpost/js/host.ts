/**
 * host.ts: maakt een sessie voor het prototype van De Luisterpost en toont live
 * wat we willen weten: hoe snel het licht aankomt en of stil zijn spannend is.
 *
 * Een sessie later opnieuw bekijken kan met host.html?sessie=CODE.
 */
import '../../../shared/js/sentry.ts';
import { koppelHostAuth } from '../../../shared/js/host-auth.ts';
import { koppelActies } from '../../../shared/js/acties.ts';
import { nieuweSessieCode } from '../../../shared/js/host-sessies.ts';
import { foutTekst } from '../../../shared/js/host-ui.ts';
import {
  haalAantalSpelers,
  maakSessie,
  normaliseerSessieCode,
} from '../../../shared/js/session.ts';
import { requireEl } from '../../../shared/js/utils.ts';
import { POST_NAMEN, ketenVoor } from './luisterpost-regels.ts';
import { kopieer } from './luisterpost-scherm.ts';
import { luisterNaarStand, zetBeginstand, type Stand } from './luisterpost-sessie.ts';

const FASEN = [
  'in de lobby',
  'de lamp',
  'aan het praten',
  'de eerste klik',
  'aan het afspreken',
  'de vrije deur',
  'klaar',
];
const MENINGEN = ['', 'saai', 'gaat wel', 'spannend'];

let link = '';
let stop: (() => void) | null = null;

async function volg(code: string): Promise<void> {
  link = new URL(`./?sessie=${encodeURIComponent(code)}`, location.href).href;
  const a = requireEl<HTMLAnchorElement>('sessie-link');
  a.href = link;
  a.textContent = link;
  requireEl('sessie').hidden = false;
  history.replaceState(null, '', `?sessie=${encodeURIComponent(code)}`);
  const aantal = await haalAantalSpelers(code);
  stop?.();
  stop = luisterNaarStand(code, stand => toonLive(aantal, stand));
}

function toonLive(aantal: number | null, stand: Stand | null): void {
  const rijen: [string, string][] = stand
    ? [
        ['Nu', FASEN[stand.fase.nr] ?? '?'],
        ['Pogingen bij de deur', String(stand.keuze?.poging ?? 0)],
        ...ketenVoor(aantal).map((p): [string, string] => {
          const lamp = stand.lamp?.[p];
          const m = stand.meting?.[p];
          return [
            POST_NAMEN[p],
            [
              lamp ? `${lamp.n} reeksen, ${lamp.onleesbaar} onleesbaar` : 'nog geen licht',
              m ? `${m.mediaan} ms, traagst ${m.max} ms` : '',
              MENINGEN[stand.mening?.[p] ?? 0] ?? '',
            ]
              .filter(Boolean)
              .join(' · '),
          ];
        }),
      ]
    : [['Nu', 'geen sessie van De Luisterpost']];
  requireEl('live').replaceChildren(
    ...rijen.map(rij => {
      const li = document.createElement('li');
      for (const t of rij)
        li.append(Object.assign(document.createElement('span'), { textContent: t }));
      return li;
    }),
  );
}

async function maak(): Promise<void> {
  const knop = requireEl<HTMLButtonElement>('btn-maak');
  const status = requireEl('maak-status');
  const code = nieuweSessieCode('LUI-');
  knop.disabled = true;
  status.textContent = 'Even geduld.';
  try {
    const gelukt = await maakSessie(code, {
      ervaringsId: 'luisterpost',
      aantalSpelers: Number(requireEl<HTMLSelectElement>('aantal').value),
      puzzelIds: ['p0', 'p3'],
    });
    if (!gelukt) throw new Error('Die code bestond al, probeer opnieuw.');
    await zetBeginstand(code);
    status.textContent = `Sessie ${code} staat klaar.`;
    await volg(code);
  } catch (err) {
    status.textContent = `Aanmaken mislukt: ${foutTekst(err)}`;
  } finally {
    knop.disabled = false;
  }
}

koppelActies({
  maak: () => void maak(),
  kopieer: el => void kopieer(link, el),
});
koppelHostAuth(() => {
  const code = normaliseerSessieCode(new URLSearchParams(location.search).get('sessie') ?? '');
  if (code) void volg(code);
});
