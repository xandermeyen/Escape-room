/** luisterpost-lobby.ts: een post kiezen, en oefenen met de lamp tot iedereen er is. */
import { knop, kopieer, maak, zetTekst } from './luisterpost-dom.ts';
import { koppelZender } from './luisterpost-lamp.ts';
import { isBezet, neemPosten, stemPostenAf } from './luisterpost-posten.ts';
import { POST_NAMEN, type Post } from './luisterpost-regels.ts';
import { spel, verder, zet, type Deel } from './luisterpost-spel.ts';
import { seinkaart } from './luisterpost-stilte.ts';

const ROL: Record<Post, [rol: string, uitleg: string]> = {
  molen: ['Molenaar', 'Jij ziet het verst.'],
  zolder: ['Waarnemer', 'Jij telt de treinen.'],
  wolwinkel: ['Winkelier', 'Bij jou komt volk over de vloer.'],
  seinhuis: ['Seinwachter', 'Jij kent het uur.'],
  pastorie: ['Huishoudster', 'Jij verbergt mensen en papieren.'],
};

/** `teken` tekent het scherm opnieuw nadat iemand een post koos. */
export function bouwLobby(teken: () => void): Deel {
  const posten = maak('ul', { class: 'posten', id: 'posten' });
  const status = maak('p', { id: 'lobby-stand', role: 'status' });
  const start = knop('Iedereen is er, start', verder, 'hoofd');
  start.id = 'btn-start';
  const aantallen = [3, 4, 5].map(n => {
    const k = knop(`${n} spelers`, () => zet('aantal', String(n)));
    k.dataset.aantal = String(n);
    return k;
  });
  const oefen = bouwOefenlamp();
  let getekend = '';
  return {
    el: maak(
      'section',
      { class: 'lobby', id: 'scherm-lobby' },
      maak('h1', {}, 'Kies je post'),
      maak(
        'p',
        {},
        'Bel elkaar nu al op. Iedereen neemt een andere post op een eigen toestel, en niemand deelt zijn scherm. Straks zie je enkel wat er in jouw huis ligt.',
      ),
      maak(
        'div',
        { class: 'kiesrij', role: 'group', 'aria-label': 'Aantal spelers' },
        ...aantallen,
      ),
      posten,
      status,
      maak(
        'div',
        { class: 'knoppen' },
        knop('Kopieer de link', () => void deelLink()),
        start,
      ),
      oefen.el,
    ),
    ruimOp: oefen.ruimOp,
    ververs: () => {
      aantallen.forEach(k =>
        k.setAttribute('aria-pressed', String(Number(k.dataset.aantal) === spel.aantal)),
      );
      const bezet = spel.keten.filter(isBezet).length;
      const alle = bezet >= spel.keten.length;
      start.disabled = !alle || !spel.mijn.length;
      zetTekst(
        status,
        alle
          ? 'Alle posten zijn bezet.'
          : `${bezet} van de ${spel.keten.length} posten ${bezet === 1 ? 'is' : 'zijn'} bezet.${spel.keten.length > 3 ? ' Zijn jullie met minder? Kies hierboven een ander aantal.' : ''}`,
      );
      const nu = `${spel.aantal}/${spel.mijn.join()}/${spel.keten.map(isBezet).join()}`;
      if (nu === getekend) return;
      getekend = nu;
      posten.replaceChildren(
        ...spel.keten.map(p => {
          const mijn = spel.mijn.includes(p);
          const vol = isBezet(p);
          const k = knop(mijn ? 'Jouw post' : vol ? 'Bezet, overnemen' : 'Neem deze post', () => {
            spel.mijn = [];
            neemPosten([p]);
            stemPostenAf();
            teken();
          });
          k.dataset.post = p;
          k.setAttribute('aria-pressed', String(mijn));
          return maak(
            'li',
            { class: vol ? 'bezet' : '' },
            maak('span', { class: 'huis', 'aria-hidden': 'true' }),
            maak('strong', {}, POST_NAMEN[p]),
            maak('span', { class: 'zacht' }, ROL[p][0]),
            maak('span', {}, ROL[p][1]),
            k,
          );
        }),
      );
    },
  };
}

/** Oefenen met de lamp terwijl je wacht. Blijft op dit toestel. */
function bouwOefenlamp(): Deel {
  const reeks = maak('span', { class: 'reeks', role: 'img', 'aria-label': 'Nog niets' });
  const uitleg = maak('p', { role: 'status' }, 'Tik voor kort, hou in voor lang.');
  const lamp = maak('button', { type: 'button', class: 'lamp klein' }, 'Lamp');
  const zender = koppelZender({
    knop: lamp,
    begin: null,
    nu: () => Date.now(),
    zend: () => undefined,
    toon: r =>
      reeks.replaceChildren(...[...r].map(c => maak('i', { class: c === 'L' ? 'lang' : 'kort' }))),
    gesloten: sein => {
      zetTekst(
        uitleg,
        typeof sein === 'number'
          ? `Dat is een ${sein}.`
          : {
              roep: 'Dat betekent: ben je daar? Of als antwoord: ja, zend maar.',
              begrepen: 'Dat betekent: begrepen.',
              opnieuw: 'Dat betekent: opnieuw, ik ben niet mee.',
              onleesbaar: 'Dat staat niet op de kaart. Probeer nog eens.',
            }[sein],
      );
    },
  });
  return {
    el: maak(
      'div',
      { class: 'oefenen' },
      maak('div', {}, maak('h2', {}, 'Oefen alvast met de lamp'), seinkaart()),
      maak('div', { class: 'zenden' }, uitleg, reeks, lamp),
    ),
    ruimOp: zender.wis,
  };
}

function deelLink(): Promise<void> {
  const link = `${location.origin}${location.pathname}?sessie=${encodeURIComponent(spel.code)}`;
  return kopieer(link, document.activeElement as HTMLElement);
}
