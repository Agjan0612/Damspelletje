// lessons-ui.js — de lessenkaart en het lesscherm.
//
// Het lesscherm gebruikt hetzelfde bord als "samen spelen" (board.js) en
// laat de lesmotor (lesson-engine.js) bepalen wat goed of "bijna" is.

import { legalMoves, moveToString, play } from './rules.js';
import { createBoardView } from './board.js';
import { LESSONS } from './lessons.js';
import { MINI_GAMES } from './minigames.js';
import {
  startExercise,
  onMove,
  onPick,
  onChoice,
  CHOICES,
  nextHint,
  canHint,
  currentHint,
  stars,
  lessonStars,
} from './lesson-engine.js';
import { loadProgress, saveLessonStars } from './storage.js';
import { el, dammieBubble, dammieFace, sentence, wait, feedbackText } from './shared.js';
import { nowYou } from './dammie.js';
import { speak, playSound } from './speech.js';
import { newBadges } from './badges.js';
import { badgeNote } from './rewards-ui.js';
import { mountIsland } from './island.js';
import { createLootTray, flyStars, cheer, confetti, starsOneByOne, FEAST_TEXT } from './celebrate.js';

export const starRow = (n, max = 3) =>
  el('span', { class: 'stars', 'aria-label': `${n} van de ${max} sterren` }, [
    ...Array.from({ length: max }, (_, i) => el('i', { class: i < n ? 'on' : 'off', text: '★' })),
  ]);

// ---------------------------------------------------------------------------
// Lessenkaart
// ---------------------------------------------------------------------------

export function showLessonMap(app, nav) {
  const progress = loadProgress();
  const nextIndex = LESSONS.findIndex((l) => !progress.lessons[l.id]);
  const { box, say } = dammieBubble(
    nextIndex === -1
      ? 'Je hebt alle lessen gedaan! Wil je er nog een keer een doen?'
      : nextIndex === 0
        ? 'Welkom! We beginnen bij les 1. Tik op de les die licht geeft.'
        : `Goed bezig! Tik op les ${nextIndex + 1} om verder te gaan.`,
  );

  const tiles = LESSONS.map((lesson, i) => {
    const got = progress.lessons[lesson.id]?.stars || 0;
    return el(
      'button',
      {
        class: `lesson-tile${i === nextIndex ? ' next' : ''}${got ? ' done' : ''}`,
        type: 'button',
        'aria-label': `Les ${i + 1}: ${lesson.title}${got ? `, ${got} sterren` : ''}`,
        onclick: () => showLesson(app, nav, i),
      },
      [
        el('span', { class: 'lesson-num', text: String(i + 1) }),
        el('span', { class: 'lesson-icon', text: lesson.icon }),
        el('strong', { class: 'lesson-title', text: lesson.title }),
        starRow(got),
      ],
    );
  });

  // Na sommige lessen een mini-partij tegen de computer (niet verplicht).
  const withMinis = [];
  LESSONS.forEach((lesson, i) => {
    withMinis.push(tiles[i]);
    for (const mini of MINI_GAMES.filter((m) => m.after === lesson.id)) {
      withMinis.push(miniTile(mini, i + 1, !!progress.lessons[lesson.id], !!progress.minigames?.[mini.id], nav, say));
    }
  });

  app.replaceChildren(
    el('main', { class: 'screen map' }, [
      el('header', { class: 'map-head' }, [
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Naar het begin', onclick: nav.home }, ['🏠']),
        el('h1', { text: 'Lessen' }),
      ]),
      box,
      el('div', { class: 'lesson-grid' }, withMinis),
    ]),
  );
  app.querySelector('.lesson-tile.next')?.scrollIntoView?.({ block: 'center' });
}

// Tegel voor een mini-partij: open als de les ervoor gehaald is.
function miniTile(mini, lessonNum, open, played, nav, say) {
  return el(
    'button',
    {
      class: `lesson-tile mini-tile${open ? '' : ' locked'}${played ? ' done' : ''}`,
      type: 'button',
      'aria-label': open
        ? `Mini-partij: ${mini.title}${played ? ', al gespeeld' : ''}`
        : `Mini-partij: ${mini.title}, gaat open na les ${lessonNum}`,
      onclick: () => {
        if (open) nav.miniGame(mini);
        else say(`Deze mini-partij gaat open als je les ${lessonNum} hebt gedaan.`);
      },
    },
    [
      el('span', { class: 'lesson-num mini-badge', text: '🎮' }),
      el('span', { class: 'lesson-icon', text: mini.icon }),
      el('strong', { class: 'lesson-title', text: mini.title }),
      el('span', { class: 'theme-count', text: open ? (played ? '✓ Gespeeld' : 'Speel tegen de computer') : `🔒 Eerst les ${lessonNum}` }),
    ],
  );
}

// ---------------------------------------------------------------------------
// Opdrachtscherm: bord + Dammie + knoppen. Gebruikt door lessen én puzzels.
//
//   exercises   lijst opdrachten (zie lesson-engine.js)
//   backLabel   uitleg voor de terugknop, backIcon het plaatje (standaard 🗺️)
//   onBack()    terugknop
//   onSolved(index, stars, screen)  opdracht gehaald; vul de knoppen met
//               screen.setActions([...]) (bijv. "Verder")
//   isDone(i)   (optioneel) was opdracht i al eerder gehaald? (voor de stipjes)
//   loot        (optioneel) buitbakje naast het bord: daar vliegen de
//               geslagen zwarte stukken heen (alleen zinvol na les "Slaan")
// ---------------------------------------------------------------------------

export function createExerciseScreen(app, { exercises, backLabel, backIcon = '🗺️', onBack, onSolved, isDone = () => false, loot = false }) {
  const backBtn = el('button', { class: 'icon-btn', type: 'button', 'aria-label': backLabel, onclick: () => onBack() }, [backIcon]);
  const hintBtn = el('button', { class: 'icon-btn hint-btn', type: 'button', 'aria-label': 'Hint' }, ['💡']);
  const againBtn = el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Opdracht opnieuw' }, ['↺']);
  const dots = el('div', { class: 'progress', 'aria-label': 'Voortgang' });
  const bar = el('header', { class: 'bar' }, [backBtn, dots, el('div', { class: 'bar-right' }, [hintBtn, againBtn])]);
  const { box: dammie, say, react, mood, nod } = dammieBubble('');
  const actions = el('div', { class: 'actions' });
  const tray = loot ? createLootTray([{ holds: 'b', owner: 'w', label: FEAST_TEXT.lootMine }]) : null;
  const side = el('div', { class: 'side' }, [bar, dammie, tray?.element, actions]);
  const boardWrap = el('div', { class: 'board-wrap' });
  const main = el('main', { class: `screen game lesson${tray ? ' has-loot' : ''}` }, [side, boardWrap]);
  app.replaceChildren(main);
  const island = mountIsland(main, { mode: 'treat' }); // dieren rusten; één na een goede oplossing

  let state = null;
  let busy = false;
  let index = 0;
  let lastSquare = null; // waar de laatste zet of tik van het kind eindigde (feestje)

  // Bord en buitbakje samen bijwerken.
  function show(game, pop = true) {
    island.setSize(game.size);
    view.setGame(game);
    tray?.update(state.start.board, game.board, { pop });
  }

  const view = createBoardView(boardWrap, {
    awake: 'all',
    onMove: handleMove,
    lootTarget: tray ? (color, extra) => tray.target(color, extra) : null,
    onFeedback: (result, g) => {
      const t = feedbackText(result, g, { showMust: state.ex.showMust !== false });
      if (t) say(t);
    },
  });

  function renderDots() {
    dots.replaceChildren(
      ...exercises.map((ex, i) => {
        const now = i === index;
        const done = (now && state?.done) || (!now && (i < index || isDone(i)));
        const cls = done ? 'done' : now ? 'current' : '';
        // Gehaald = een gouden bolletje met een ster erin (daar vliegen de sterren heen).
        return el('span', { class: `dot ${cls}${ex.boss ? ' boss' : ''}`, 'data-i': i, text: ex.boss ? '👑' : done ? '★' : '' });
      }),
    );
  }

  function decorate() {
    const { goal } = state.ex;
    const hint = currentHint(state);
    view.setDecorations({
      stars: state.done ? [] : goal.type === 'reach' ? [goal.square] : goal.land || [],
      glow: hint.glow,
      marks: hint.marks,
      picked: state.picked,
    });
    hintBtn.disabled = busy || !canHint(state);
    againBtn.disabled = busy || state.done;
  }

  async function start(i) {
    index = i;
    const ex = exercises[i];
    state = startExercise(ex, i);
    lastSquare = null;
    mood('happy');
    actions.replaceChildren();
    view.setInteractive(true);
    show(state.game, false);
    view.setShowMustCapture(ex.showMust !== false);
    view.setPickHandler(ex.goal.type === 'pick' ? handlePick : null);
    renderDots();
    const told = say(ex.text);
    decorate();
    if (ex.goal.type === 'choice') showChoices(ex);
    if (ex.demo) await playDemo(ex, told);
  }

  // Keuzevraag (bijv. "Is het remise?"): grote knoppen, het bord kijkt alleen.
  function showChoices(ex) {
    view.setInteractive(false);
    const buttons = CHOICES[ex.goal.ask].map((c) =>
      el('button', { class: 'big-btn choice-btn', type: 'button', onclick: () => handleChoice(c.value) }, [c.label]),
    );
    actions.replaceChildren(el('div', { class: 'choice-buttons' }, buttons));
  }

  function handleChoice(value) {
    if (busy || state.done) return;
    const out = onChoice(state, value);
    state = out.state;
    say(out.outcome.message);
    if (out.outcome.type === 'wrong' || out.outcome.type === 'retry') react('almost');
    decorate();
    if (out.outcome.type === 'done') solved();
  }

  // Dammie doet de zet eerst even voor, daarna staat alles weer klaar.
  // Eerst laat Dammie zijn uitleg uitpraten (`told`).
  async function playDemo(ex, told) {
    const move = legalMoves(state.game).find((m) => moveToString(m) === ex.demo);
    if (!move) return;
    busy = true;
    view.setInteractive(false);
    decorate();
    const my = state;
    await told;
    if (state !== my) return;
    await wait(600);
    await view.animateMove(move);
    await wait(900);
    show(state.game, false);
    busy = false;
    view.setInteractive(true);
    say(nowYou(ex.text));
    decorate();
  }

  async function handleMove(move) {
    if (busy) return;
    busy = true;
    decorate();
    lastSquare = move.to;
    const before = state.game;
    await view.animateMove(move);
    if (move.captures.length) {
      tray?.update(state.start.board, play(before, move).board);
      cheer(dammie, 'cheer', 700);
    }
    // Dammie reageert: juichen bij een slag, trots bij een dam, anders een knikje.
    if (move.promotes) react('king');
    else if (move.captures.length) react('capture');
    else nod();
    view.setInteractive(false); // pas weer aan als de volgende stand klaarstaat
    const out = onMove(state, move);
    state = out.state;
    const { type, message, reply, between, after } = out.outcome;
    say(message);
    if (type === 'retry' || type === 'reset') react('almost');
    if (reply) {
      // Zwart zet terug (of laat zien wat er misgaat), met een sprongetje.
      // Het bord blijft uit tot de nieuwe stand klaarstaat.
      show(between);
      await wait(600);
      await view.animateMove(reply);
      await wait(type === 'retry' ? 1800 : 400);
      if (after && type === 'continue') say(`${message} ${after}`);
    } else if (type === 'retry' || type === 'reset') {
      await wait(type === 'reset' ? 1600 : 1200);
    }
    show(state.game);
    busy = false;
    if (type !== 'done') view.setInteractive(true);
    if (type === 'done') solved();
    else decorate();
  }

  function handlePick(tapInfo) {
    if (busy || state.done) return;
    const out = onPick(state, tapInfo);
    state = out.state;
    if (tapInfo.sq) lastSquare = tapInfo.sq;
    say(out.outcome.message);
    if (out.outcome.type === 'wrong') {
      view.flash(tapInfo.row, tapInfo.col);
      react('almost');
    }
    decorate();
    if (out.outcome.type === 'done') solved();
  }

  const screen = {
    start,
    say,
    get index() { return index; },
    setActions(buttons) {
      actions.replaceChildren(...buttons);
      actions.querySelector('button')?.focus({ preventScroll: true });
    },
  };

  // Opdracht goed: sterretjes uit het veld, de verdiende sterren vliegen naar
  // het bolletje bovenaan en Dammie springt op (celebrate.js).
  function solved() {
    playSound('success');
    view.setInteractive(false);
    view.setPickHandler(null);
    renderDots();
    decorate();
    const got = stars(state);
    if (lastSquare) view.burstAt(lastSquare, 'stars');
    cheer(dammie, 'cheer', 1100);
    react('solved');
    island.treat();
    const from = (lastSquare && view.squareCenter(lastSquare)) || centerOf(view.element);
    flyStars(from, dots.querySelector(`[data-i="${index}"]`), got);
    onSolved(index, got, screen);
  }

  hintBtn.addEventListener('click', () => {
    if (busy || !canHint(state)) return;
    const out = nextHint(state);
    state = out.state;
    if (out.hint.text) say(out.hint.text);
    react('hint');
    view.clearSelection();
    decorate();
  });

  againBtn.addEventListener('click', () => {
    if (busy || state.done) return;
    // Opnieuw beginnen, maar gebruikte hints blijven meetellen.
    state = { ...state, game: state.start, moveCount: 0, picked: [] };
    show(state.game, false);
    say(state.ex.text);
    decorate();
  });

  return screen;
}

function centerOf(element) {
  const r = element.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export const bigButton = (label, onclick) => el('button', { class: 'big-btn', type: 'button', onclick }, [label]);

// Een kaartje midden op het scherm (les klaar, even pauze, ...).
// `extra` = nog iets onder de tekst (nieuwe badge, invulvakje, ...).
// Dammie zegt het kaartje hardop (na wat hij nog aan het zeggen was).
// `spoken: false` voor kaartjes die voor ouders zijn.
// `feast: true` = feestkaartje (les uit): de sterren komen één voor één
// binnen, er valt confetti en Dammie danst.
export function showDialog({ title, text = null, label, starsCount = null, extra = null, buttons, spoken = true, feast = false }) {
  document.querySelector('.result')?.remove();
  const sayText = [sentence(title), sentence(text), extra?.dataset?.say].filter(Boolean).join(' ');
  if (spoken) speak(sayText, { queue: true });
  if (extra?.dataset?.sound) playSound(extra.dataset.sound);
  const row = starsCount != null ? starRow(starsCount) : null;
  const dialog = el('div', { class: `result${feast ? ' feast' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label || title }, [
    el('div', { class: 'result-card' }, [
      dammieFace(() => (spoken ? sayText : ''), `big${feast ? ' dance' : ''}`, feast ? 'proud' : 'happy'),
      el('h2', { text: title }),
      text ? el('p', { text }) : null,
      row ? el('div', { class: 'big-stars' }, [row]) : null,
      extra,
      el('div', { class: 'result-buttons' }, buttons),
    ]),
  ]);
  document.body.append(dialog);
  if (feast) {
    confetti();
    if (row) starsOneByOne(row, starsCount);
  }
  return dialog;
}

export const closeDialog = () => document.querySelector('.result')?.remove();

// ---------------------------------------------------------------------------
// Lesscherm
// ---------------------------------------------------------------------------

// Het buitbakje staat er vanaf de les "Slaan" (daarvoor wordt er niet geslagen).
const LOOT_FROM = LESSONS.findIndex((l) => l.id === 'slaan');

export function showLesson(app, nav, lessonIndex) {
  const lesson = LESSONS[lessonIndex];
  const results = []; // sterren per opdracht
  const toMap = () => {
    closeDialog();
    showLessonMap(app, nav);
  };
  const again = (i) => () => {
    closeDialog();
    showLesson(app, nav, i);
  };

  function finishLesson() {
    const got = lessonStars(results);
    const before = loadProgress();
    const after = saveLessonStars(lesson.id, got);
    const next = LESSONS[lessonIndex + 1];
    const title = got === 3 ? 'Super goed!' : got === 2 ? 'Goed gedaan!' : 'Je hebt het gehaald!';
    showDialog({
      title,
      label: `Les klaar: ${title}`,
      text: `Les ${lessonIndex + 1}, ${lesson.title}, is klaar.`,
      starsCount: got,
      feast: true,
      extra: badgeNote(newBadges(before, after)),
      buttons: [
        next ? bigButton('▶ Volgende les', again(lessonIndex + 1)) : null,
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Les nog een keer', onclick: again(lessonIndex) }, ['↺']),
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Naar de lessenkaart', onclick: toMap }, ['🗺️']),
      ],
    });
  }

  const screen = createExerciseScreen(app, {
    exercises: lesson.exercises,
    loot: lessonIndex >= LOOT_FROM,
    backLabel: 'Naar de lessenkaart',
    onBack: toMap,
    onSolved(i, got, scr) {
      results[i] = got;
      const last = i === lesson.exercises.length - 1;
      scr.setActions([last ? bigButton('🏁 Klaar!', finishLesson) : bigButton('▶ Verder', () => scr.start(i + 1))]);
    },
  });
  screen.start(0);
}
