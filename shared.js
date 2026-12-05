// shared.js — gedeelde stukjes voor de schermen: Dammie, knoppen, teksten.

import { isKing, legalMoves, getGeometry } from './rules.js';
import { speak, canSpeak } from './speech.js';
import { DAMMIE_SVG, CROWN_SVG, splitBalloons, readMs, setMood, react, nod, startBlinking } from './dammie.js';

export { DAMMIE_SVG };

// Klein hulpje om HTML-elementen te maken.
export function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) e.append(c);
  return e;
}

// Dammie's gezicht is een knop: tik erop en hij zegt het nog eens.
// Kan hij praten, dan staat er een klein luidsprekertje bij.
// `mood` = het gezichtje (dammie.js, MOODS). Boven zijn hoofd kan een
// kroontje staan (trots) of drie denkpuntjes (nadenken).
export function dammieFace(getText, extraClass = '', mood = 'happy') {
  startBlinking();
  const face = el(
    'button',
    {
      class: `dammie-face${extraClass ? ` ${extraClass}` : ''}`,
      type: 'button',
      'aria-label': 'Dammie: nog eens horen',
      onclick: () => speak(getText(), { force: true }),
    },
    [
      el('span', { class: 'dammie-crown', 'aria-hidden': 'true', html: CROWN_SVG }),
      el('span', { class: 'dammie-svg', html: DAMMIE_SVG }),
      el('span', { class: 'dammie-dots', 'aria-hidden': 'true' }, [el('i'), el('i'), el('i')]),
      canSpeak() ? el('span', { class: 'dammie-speaker', 'aria-hidden': 'true', text: '🔊' }) : null,
    ],
  );
  face.dataset.mood = mood;
  return face;
}

// Een zin netjes afsluiten: "Super goed" + "!" als er nog geen leesteken staat.
export const sentence = (t) => (!t ? '' : /[.!?]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);

// Dammie met een tekstballon. `say(tekst)` verandert wat hij zegt, en hij
// zegt het ook hardop (speech.js). Een lange tekst komt in twee korte
// ballonnen na elkaar (dammie.js, splitBalloons): eerst de uitleg, dan de
// opdracht. Tik op Dammie = alles nog eens horen.
//   say(t, { silent: true })  alleen laten zien, niet hardop (bijv. "Jij
//                             bent aan zet." na elke gewone zet)
//   react(gebeurtenis)        gezichtje (dammie.js, REACTIONS)
//   nod()                     klein knikje
export function dammieBubble(text, extraClass = '') {
  const textEl = el('p', { class: 'bubble-text', 'aria-live': 'polite' });
  const bubble = el('div', { class: 'bubble' }, [textEl]);
  let full = '';
  const face = dammieFace(() => full);
  const box = el('div', { class: `dammie ${extraClass}` }, [face, bubble]);
  let token = 0; // een nieuwe zin maakt de vorige ballonnen ongeldig

  // Geeft een belofte terug die klaar is als Dammie alles gezegd heeft
  // (of als er iets nieuws komt).
  let finish = () => {};
  function show(t, { silent = false } = {}) {
    finish();
    let resolve;
    const done = new Promise((r) => (resolve = r));
    finish = resolve;
    const my = ++token;
    full = t || '';
    const parts = splitBalloons(full);
    let i = 0;
    const step = () => {
      if (my !== token) return;
      const part = parts[i] || '';
      textEl.textContent = part;
      bubble.classList.toggle('more', i < parts.length - 1);
      if (i > 0) {
        bubble.classList.remove('next');
        void bubble.offsetWidth;
        bubble.classList.add('next');
      }
      const last = i >= parts.length - 1;
      i += 1;
      if (last) {
        let ended = false;
        const end = () => {
          if (ended) return;
          ended = true;
          resolve();
        };
        const spoke = !silent && speak(part, { onend: end });
        setTimeout(end, spoke ? readMs(part) * 2 : readMs(part));
        return;
      }
      // Volgende ballon als Dammie klaar is met praten, of na een rustige
      // leestijd (als hij niet praat, of als de stem niets laat weten).
      let moved = false;
      const go = () => {
        if (moved) return;
        moved = true;
        setTimeout(step, 350);
      };
      const spoke = !silent && speak(part, { onend: go });
      setTimeout(go, spoke ? readMs(part) * 2 : readMs(part));
    };
    step();
    return done;
  }

  show(text);
  return {
    box,
    say: show,
    react: (event) => react(face, event),
    mood: (m, ms = 0) => setMood(face, m, ms),
    nod: () => nod(face),
  };
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const colorName = (c) => (c === 'w' ? 'Wit' : 'Zwart');
export const colorNameLower = (c) => (c === 'w' ? 'wit' : 'zwart');
const pieceWord = (piece) => (isKing(piece) ? 'dam' : 'schijf');
export const piecesText = (n) => (n === 1 ? '1 stuk' : `${n} stukken`);

// "Wit is aan zet" of "Wit, je moet slaan!". Met `you` (tegen de computer)
// praat Dammie tegen het kind: "Jij bent aan zet." / "Je moet slaan!".
export function turnText(game, { showMust = true, you = false } = {}) {
  const moves = legalMoves(game);
  const who = colorName(game.turn);
  if (moves.length && moves[0].captures.length > 0 && game.options.slagplicht) {
    const look = showMust ? ' Kijk naar de oranje ring.' : '';
    const max = moves[0].captures.length;
    const must = you ? 'Je moet slaan!' : `${who}, je moet slaan!`;
    return max > 1 ? `${must} Je kunt ${max} stukken slaan.${look}` : `${must}${look}`;
  }
  return you ? 'Jij bent aan zet.' : `${who} is aan zet.`;
}

// Wat zegt Dammie als het kind op het bord tikt (zie input.js voor de soorten)?
export function feedbackText(result, game, { showMust = true } = {}) {
  const piece = result.from ? pieceWord(game.board[result.from]) : 'schijf';
  switch (result.type) {
    case 'select':
      return isKing(game.board[result.from])
        ? 'Een dam mag ver vliegen! Tik op een groene stip.'
        : 'Tik op een groene stip.';
    case 'deselect':
      return turnText(game, { showMust });
    case 'blocked':
      if (result.reason === 'minder-slaan') {
        return `Bijna! Deze ${piece} kan ${piecesText(result.count)} slaan, maar er is een slag van ${piecesText(result.best)}. Meerslag gaat voor!`;
      }
      if (result.reason === 'moet-slaan') {
        return showMust
          ? `Deze ${piece} kan niet slaan. Kijk naar de oranje ring!`
          : `Deze ${piece} kan niet slaan. Er is een schijf die wél kan slaan. Zoek hem!`;
      }
      return `Deze ${piece} kan nu niet zetten. Probeer een andere.`;
    case 'opponent':
      return `Dat is een stuk van ${colorNameLower(game.turn === 'w' ? 'b' : 'w')}. ${colorName(game.turn)} is aan zet.`;
    case 'empty':
      return `Tik eerst op een ${game.turn === 'w' ? 'witte' : 'zwarte'} schijf.`;
    case 'invalid-target':
      return 'Daar mag hij niet heen. Kies een groene stip.';
    case 'route':
      if (result.step) return 'Goed zo! Spring verder: tik op de volgende groene stip.';
      return 'Er zijn meer wegen naar dit veld! Tik op het veld waar je stuk tussendoor landt.';
    default:
      return null;
  }
}

// Klein bordje met de beginstand (bordkeuze, bordthema's).
export function miniBoard(size) {
  const geo = getGeometry(size);
  const cells = [];
  const rows = size / 2 - 1;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const dark = geo.squareAt[r][c] > 0;
      let dot = null;
      if (dark && r < rows) dot = el('i', { class: 'b' });
      if (dark && r >= size - rows) dot = el('i', { class: 'w' });
      cells.push(el('span', { class: dark ? 'd' : 'l' }, dot ? [dot] : []));
    }
  }
  return el('div', { class: 'mini', style: `--n:${size}` }, cells);
}
