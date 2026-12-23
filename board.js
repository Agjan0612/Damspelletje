// board.js — het dambord op het scherm.
//
// Tekent een bord van elke grootte, laat stukken oplichten, en vertaalt
// tikken en slepen naar zetten (via input.js). Dit onderdeel weet niets van
// menu's of Dammie: het meldt alleen wat er gebeurt via `onMove` en `onFeedback`.
// Later gebruiken de lessen hetzelfde bord.

import { getGeometry, legalMoves, colorOf, isKing } from './rules.js';
import { tap, emptySelection, highlights } from './input.js';
import { playSound } from './speech.js';
import { reducedMotion, burst, flyToTray, FLY_GAP_MS } from './celebrate.js';

const STEP_MS = 260;      // tijd per sprong bij een slag
const FADE_MS = 280;      // geslagen stukken verdwijnen
const CROWN_MS = 750;     // kroontje valt op de nieuwe dam
const DRAG_START_PX = 8;  // zoveel moet je schuiven voordat het "slepen" is

const CROWN_SVG =
  '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>';

// Gezichtje op een schijf (alleen op het eiland, zie island.css). Ogen open
// (klasse 'awake') = deze schijf doet mee; geslagen = een verbaasd mondje.
const FACE_SVG =
  '<svg class="face" viewBox="0 0 100 86" aria-hidden="true"><g class="shut" fill="none" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"><path d="M20 40q10 9 20 0M60 40q10 9 20 0"/></g>'
  + '<g class="open" fill="var(--ink)"><ellipse cx="30" cy="38" rx="10" ry="12"/><ellipse cx="70" cy="38" rx="10" ry="12"/><g fill="var(--pupil)"><circle cx="32" cy="35" r="4.6"/><circle cx="72" cy="35" r="4.6"/></g></g>'
  + '<path class="smile" d="M39 57q11 11 22 0" fill="none" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/><ellipse class="oh" cx="50" cy="62" rx="7" ry="8" fill="var(--ink)"/></svg>';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// `lootTarget(color, extra)` (optioneel): waar een geslagen stuk van die kleur
// heen vliegt (het buitbakje, zie celebrate.js). Zonder bakje vervaagt het.
// `awake`: welke schijven hun ogen open hebben: 'movable' = die mogen zetten,
// 'all' = alle schijven van wie aan zet is (lessen en puzzels: niets verklappen).
export function createBoardView(container, { onMove = () => {}, onFeedback = () => {}, lootTarget = null, awake = 'movable' } = {}) {
  const el = document.createElement('div');
  el.className = 'board';
  el.setAttribute('role', 'grid');
  el.setAttribute('aria-label', 'Dambord');
  container.replaceChildren(el);

  const squaresLayer = document.createElement('div');
  squaresLayer.className = 'squares';
  const piecesLayer = document.createElement('div');
  piecesLayer.className = 'pieces';
  el.append(squaresLayer, piecesLayer);

  let game = null;
  let moves = [];
  let selection = emptySelection();
  let interactive = true;
  let busy = false;
  let size = 0;
  let squareEls = [];  // squareEls[veld] = element
  let pieceEls = [];   // pieceEls[veld] = element
  let pickHandler = null; // lessen: velden aantikken in plaats van zetten
  let showMust = true;    // oranje ring bij slagplicht
  let deco = { stars: [], glow: [], marks: [], picked: [] };
  let shownHops = 0;      // stap voor stap: zoveel sprongen staan al op het bord

  // --- tekenen -------------------------------------------------------------

  function buildSquares() {
    const geo = getGeometry(size);
    el.style.setProperty('--n', size);
    squaresLayer.replaceChildren();
    squareEls = [null];
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const sq = geo.squareAt[row][col];
        const d = document.createElement('div');
        d.className = sq ? 'sq dark' : 'sq light';
        d.dataset.row = row;
        d.dataset.col = col;
        if (sq) {
          d.dataset.sq = sq;
          d.setAttribute('role', 'gridcell');
          d.setAttribute('aria-label', `veld ${sq}`);
          squareEls[sq] = d;
        }
        squaresLayer.append(d);
      }
    }
  }

  function placePiece(p, sq) {
    const { row, col } = getGeometry(size).coords[sq];
    p.style.setProperty('--r', row);
    p.style.setProperty('--c', col);
  }

  function makePiece(piece, sq) {
    const p = document.createElement('div');
    p.className = `piece ${colorOf(piece) === 'w' ? 'white' : 'black'}${isKing(piece) ? ' king' : ''}`;
    p.innerHTML = `<div class="disc">${CROWN_SVG}${FACE_SVG}</div>`;
    placePiece(p, sq);
    return p;
  }

  function renderPieces() {
    piecesLayer.replaceChildren();
    pieceEls = [null];
    for (let sq = 1; sq < game.board.length; sq++) {
      const piece = game.board[sq];
      if (piece === '.') continue;
      const p = makePiece(piece, sq);
      pieceEls[sq] = p;
      piecesLayer.append(p);
    }
  }

  function renderHighlights() {
    const h = interactive && !busy && !pickHandler ? highlights(game, selection, moves) : null;
    const last = game.lastMove;
    for (let sq = 1; sq < squareEls.length; sq++) {
      const s = squareEls[sq];
      s.classList.toggle('target', !!h && h.targets.includes(sq));
      s.classList.toggle('route', !!h && h.route.includes(sq));
      s.classList.toggle('route-target', !!h && h.routeTarget === sq);
      s.classList.toggle('last', !!last && (last.from === sq || last.to === sq));
      s.classList.toggle('star', deco.stars.includes(sq));
      s.classList.toggle('hint-mark', deco.marks.includes(sq));
      s.classList.toggle('picked', deco.picked.includes(sq));
    }
    for (let sq = 1; sq < pieceEls.length; sq++) {
      const p = pieceEls[sq];
      if (!p) continue;
      p.classList.toggle('awake', !!h && (awake === 'all' ? colorOf(game.board[sq]) === game.turn : h.movable.includes(sq)));
      p.classList.toggle('selected', !!h && h.selected === sq);
      p.classList.toggle('must', !!h && showMust && h.mustCapture.includes(sq) && h.selected !== sq);
      p.classList.toggle('hint-glow', deco.glow.includes(sq) && !(h && h.selected === sq));
    }
  }

  // --- invoer --------------------------------------------------------------

  function handleTap(sq) {
    if (!interactive || busy || !game || !sq) return;
    const before = selection;
    const out = tap(game, selection, sq, moves);
    selection = out.selection;
    const { result } = out;
    if (result.type === 'play') {
      renderHighlights();
      onMove(result.move);
      return;
    }
    showRoutePiece(before);
    if (result.type === 'blocked' || result.type === 'opponent') wiggle(sq);
    if (result.type === 'invalid-target' && before.from) wiggle(before.from);
    renderHighlights();
    onFeedback(result, game);
  }

  // Stap voor stap: zet het gekozen stuk op het laatst gekozen tussenveld (met
  // een sprongetje). De geslagen stukken blijven nog staan, zoals de regel zegt.
  // Zonder route gaat het stuk terug naar zijn eigen veld.
  function showRoutePiece(before) {
    const typed = selection.route ? selection.route.typed : [];
    const oldFrom = before && before.from;
    if (oldFrom != null && oldFrom !== selection.from && pieceEls[oldFrom]) placePiece(pieceEls[oldFrom], oldFrom);
    const from = selection.from;
    const p = from != null ? pieceEls[from] : null;
    if (!p) {
      shownHops = 0;
      return;
    }
    if (typed.length !== shownHops) {
      placePiece(p, typed.length ? typed[typed.length - 1] : from);
      if (typed.length > shownHops && !reducedMotion()) {
        p.classList.remove('hop');
        void p.offsetWidth;
        p.classList.add('hop');
        setTimeout(() => p.classList.remove('hop'), STEP_MS);
      }
      shownHops = typed.length;
    }
  }

  function resetRoutePiece() {
    if (shownHops && selection.from != null && pieceEls[selection.from]) {
      placePiece(pieceEls[selection.from], selection.from);
    }
    shownHops = 0;
  }

  function wiggle(sq) {
    const p = pieceEls[sq];
    if (!p || reducedMotion()) return;
    p.classList.remove('wiggle');
    void p.offsetWidth; // animatie opnieuw starten
    p.classList.add('wiggle');
    setTimeout(() => p.classList.remove('wiggle'), 450);
  }

  // Lessen: tik op een veld (ook een licht veld) en meld rij en kolom.
  function handlePick(x, y) {
    const hit = document.elementFromPoint(x, y);
    const s = hit && hit.closest ? hit.closest('.sq') : null;
    if (!s || !el.contains(s)) return;
    const tapInfo = {
      sq: s.dataset.sq ? Number(s.dataset.sq) : null,
      row: Number(s.dataset.row),
      col: Number(s.dataset.col),
    };
    pickHandler(tapInfo);
  }

  // Kort oplichten van een veld (bijv. bij "bijna" in een tik-opdracht).
  function flash(row, col) {
    const s = squaresLayer.children[row * size + col];
    if (!s) return;
    s.classList.remove('flash');
    void s.offsetWidth;
    s.classList.add('flash');
    setTimeout(() => s.classList.remove('flash'), 600);
  }

  const squareAtPoint = (x, y) => {
    const hit = document.elementFromPoint(x, y);
    const s = hit && hit.closest ? hit.closest('.sq.dark') : null;
    return s && el.contains(s) ? Number(s.dataset.sq) : null;
  };

  // Tikken en slepen met "pointer events": werkt voor vinger, muis en pen.
  let pointer = null;

  el.addEventListener('pointerdown', (e) => {
    if (!interactive || busy || !game || pointer) return;
    if (pickHandler) {
      pointer = { id: e.pointerId, pick: true };
      return;
    }
    const sq = squareAtPoint(e.clientX, e.clientY);
    if (!sq) return;
    pointer = { id: e.pointerId, sq, x: e.clientX, y: e.clientY, dragging: false, handled: false };
    // Eigen stuk dat nog niet geselecteerd is: meteen selecteren, zodat de
    // groene stippen al tijdens het slepen zichtbaar zijn.
    if (colorOf(game.board[sq]) === game.turn && selection.from !== sq && !selection.route) {
      handleTap(sq);
      pointer.handled = true;
    }
    el.setPointerCapture(e.pointerId);
  });

  el.addEventListener('pointermove', (e) => {
    if (!pointer || e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x;
    const dy = e.clientY - pointer.y;
    if (!pointer.dragging && Math.hypot(dx, dy) > DRAG_START_PX && selection.from === pointer.sq) {
      pointer.dragging = true;
      pieceEls[pointer.sq]?.classList.add('dragging');
    }
    if (pointer.dragging) {
      const p = pieceEls[pointer.sq];
      if (p) p.style.transform = `translate(${dx}px, ${dy}px)`;
    }
  });

  function endPointer(e, cancelled) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const ptr = pointer;
    pointer = null;
    if (ptr.pick) {
      if (!cancelled && pickHandler && interactive && !busy) handlePick(e.clientX, e.clientY);
      return;
    }
    const p = pieceEls[ptr.sq];
    if (ptr.dragging && p) {
      p.classList.remove('dragging');
      p.style.transform = '';
    }
    if (cancelled) return;
    const sq = squareAtPoint(e.clientX, e.clientY);
    if (ptr.dragging) {
      if (sq && sq !== ptr.sq) {
        dropped = true;
        handleTap(sq);
        dropped = false;
      }
    } else if (!ptr.handled) {
      handleTap(sq ?? ptr.sq);
    }
  }
  let dropped = false;

  el.addEventListener('pointerup', (e) => endPointer(e, false));
  el.addEventListener('pointercancel', (e) => endPointer(e, true));

  // --- animatie ------------------------------------------------------------

  // Laat een zet zien: het stuk maakt per veld een sprongetje, en pas aan het eind
  // verdwijnen de geslagen stukken (zoals de regel het voorschrijft).
  async function animateMove(move) {
    const p = pieceEls[move.from];
    if (!p) return;
    busy = true;
    renderHighlights();
    const quick = reducedMotion() || (dropped && move.captures.length === 0);
    const skip = shownHops; // sprongen die het kind al stap voor stap zag
    shownHops = 0;
    p.classList.add('moving');
    if (!quick) {
      for (const sq of move.path.slice(1 + skip)) {
        p.classList.remove('hop');
        void p.offsetWidth; // sprong-animatie opnieuw starten
        p.classList.add('hop');
        placePiece(p, sq);
        playSound('hop');
        await wait(STEP_MS);
      }
      p.classList.remove('hop');
    } else {
      placePiece(p, move.to);
      if (move.captures.length) playSound('hop');
    }
    // Een gewone zet landt met een zacht houten "tok".
    if (!move.captures.length && !move.promotes) playSound('tok');
    if (move.captures.length > 0) {
      playSound('capture');
      // Elk geslagen stuk wipt van het bord en vliegt naar het buitbakje:
      // plop, plop, plop. Zonder bakje (of met minder beweging) vervaagt het.
      const flights = move.captures.map((sq, i) => {
        const el2 = pieceEls[sq];
        const target = lootTarget && !reducedMotion() ? lootTarget(colorOf(game.board[sq]), i) : null;
        el2?.classList.add('captured');
        return target ? flyToTray(el2, target, i * FLY_GAP_MS) : null;
      });
      if (flights.some(Boolean)) await Promise.all(flights);
      else if (!reducedMotion()) await wait(FADE_MS);
    }
    if (move.promotes) {
      // Dam! De schijf gloeit en er valt een kroontje op, met glitters.
      p.classList.add('king');
      playSound('king');
      if (!reducedMotion()) {
        p.classList.add('crowning');
        burstAt(move.to, 'gold');
        await wait(CROWN_MS);
        p.classList.remove('crowning');
      }
    }
    p.classList.remove('moving');
    busy = false;
  }

  // Sterretjes of glitters uit het midden van een veld.
  function burstAt(sq, kind = 'stars') {
    if (!sq || !size) return;
    const { row, col } = getGeometry(size).coords[sq];
    burst(piecesLayer, ((col + 0.5) * 100) / size, ((row + 0.5) * 100) / size, { kind, count: kind === 'gold' ? 12 : 10 });
  }

  // Midden van een veld op het scherm (voor sterren die wegvliegen).
  function squareCenter(sq) {
    const s = squareEls[sq];
    if (!s) return null;
    const r = s.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // --- buitenkant ----------------------------------------------------------

  return {
    element: el,
    setGame(next) {
      game = next;
      shownHops = 0;
      moves = legalMoves(game);
      selection = emptySelection();
      if (game.size !== size) {
        size = game.size;
        buildSquares();
      }
      renderPieces();
      renderHighlights();
    },
    animateMove,
    setInteractive(on) {
      interactive = on;
      if (!on) {
        resetRoutePiece();
        selection = emptySelection();
      }
      if (game) renderHighlights();
    },
    clearSelection() {
      resetRoutePiece();
      selection = emptySelection();
      if (game) renderHighlights();
    },
    // Lessen: velden aantikken i.p.v. zetten (null = weer gewoon zetten).
    setPickHandler(fn) {
      pickHandler = fn;
      resetRoutePiece();
      selection = emptySelection();
      el.classList.toggle('pick-mode', !!fn);
      if (game) renderHighlights();
    },
    setShowMustCapture(on) {
      showMust = on;
      if (game) renderHighlights();
    },
    // Ster (doel), blauwe hint-gloed op stukken, blauwe ringen, afgevinkte velden.
    setDecorations(d) {
      deco = { stars: [], glow: [], marks: [], picked: [], ...d };
      if (game) renderHighlights();
    },
    flash,
    burstAt,
    squareCenter,
  };
}
