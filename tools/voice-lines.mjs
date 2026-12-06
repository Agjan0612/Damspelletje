// tools/voice-lines.mjs — welke zinnen kan Dammie zeggen?
//
// Maakt voice/lines.json: alle zinnen die vooraf ingesproken moeten worden
// voor Dammie's eigen stem (zie voice.js). Draaien met:
//
//     node tools/voice-lines.mjs
//
// Daarna maakt tools/make-voice.py de ontbrekende bestandjes.
//
// Waar komen de zinnen vandaan?
// 1. De data: lessen, puzzels, badges, bordthema's, dieren, niveaus en
//    mini-partijen.
// 2. De teksten in de code (tussen aanhalingstekens). Zit er een stukje in
//    dat verandert (`${...}`), dan vullen we het in met alles wat daar kan
//    staan (FILL hieronder). Kennen we het stukje niet (bijv. een naam die
//    het kind typte), dan slaan we die zin over; dan zegt de stem van het
//    apparaat hem.
// Een zin te veel kost alleen een paar kB; een zin te weinig betekent dat
// de iPad-stem die tekst zegt.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { cleanForSpeech } from '../speech.js';
import { voiceKey, voiceSentences } from '../voice.js';
import { nowYou } from '../dammie.js';
import { LESSONS } from '../lessons.js';
import { THEMES } from '../puzzles.js';
import { BADGES, BOARD_THEMES, badgeHow } from '../badges.js';
import { ANIMALS } from '../storage.js';
import { LEVELS } from '../ai.js';
import { MINI_GAMES } from '../minigames.js';
import { FEAST_TEXT } from '../celebrate.js';

const ROOT = new URL('../', import.meta.url);

// Bestanden met teksten voor het kind.
const SOURCES = [
  'shared.js', 'ui.js', 'lessons-ui.js', 'lesson-engine.js', 'puzzles-ui.js', 'puzzles.js',
  'celebrate.js', 'profiles-ui.js', 'rewards-ui.js', 'minigames.js', 'badges.js', 'input.js', 'lessons.js',
];

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
const pieces = range(1, 8).map((n) => (n === '1' ? '1 stuk' : `${n} stukken`));
const levelNames = LEVELS.map((l) => l.name);
const animalNames = ANIMALS.map((a) => a.name);

// Wat kan er op de plek van `${...}` staan? Eerste patroon dat past, wint.
const NUMBERS = range(0, 20);
const FILL = [
  [/piecesText/, pieces],
  [/^must$/, ['Je moet slaan!', 'Wit, je moet slaan!', 'Zwart, je moet slaan!']], // turnText
  [/^look$/, ['', ' Kijk naar de oranje ring.']],
  [/'witte'\s*:\s*'zwarte'/, ['witte', 'zwarte']],
  [/'wit'\s*:\s*'zwart'|colorNameLower/, ['wit', 'zwart']],
  [/colorName|^who$|^loser$|^winner$/, ['Wit', 'Zwart']],
  [/^piece$/, ['schijf', 'dam']],
  [/opp\.name|advice\.name|level\.name|^name$/, [...levelNames, 'Wit', 'Zwart']],
  [/\.icon$|^icon$/, ['']],
  [/lesson\.title|lessonTitle/, LESSONS.map((l) => l.title)],
  [/BADGES\.length/, [String(BADGES.length)]],
  [/t\.name|theme\.name/, BOARD_THEMES.map((t) => t.name)],
  [/a\.name\.toLowerCase/, animalNames.map((n) => n.toLowerCase())],
  [/profileName|profileLabel/, animalNames],
  [/b\.title|exclaim/, BADGES.map((b) => b.title)],
  [/^(max|left|n|count|got|solvedThisVisit|lessonNum|lessonNumber.*|nextIndex \+ 1|lessonIndex \+ 1|i \+ 1|stars|total|done)$/, NUMBERS],
];

function fillFor(expr) {
  const e = expr.trim();
  for (const [re, values] of FILL) if (re.test(e)) return values;
  return null;
}

// Alle teksten tussen aanhalingstekens in een bestand.
function literals(src) {
  const out = [];
  const re = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
  let m;
  while ((m = re.exec(src))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

const looksSpoken = (s) => /^[A-ZÀ-Ý]/.test(s) && /[a-zà-ý]{2}/.test(s) && !/[<>=/\\_{}]|\.js|--/.test(s);

// Een tekst (eventueel met `${...}`) → alle zinnen die eruit kunnen komen.
function expand(raw, add) {
  const parts = [];
  const exprs = [];
  const re = /\$\{((?:[^{}]|\{[^{}]*\})*)\}/g;
  let last = 0;
  let m;
  while ((m = re.exec(raw))) {
    parts.push(raw.slice(last, m.index));
    exprs.push(m[1]);
    last = re.lastIndex;
  }
  parts.push(raw.slice(last));
  if (!exprs.length) return add(raw, { label: false });
  // Zet merktekens op de plek van de stukjes en knip in zinnen.
  let marked = parts[0];
  exprs.forEach((e, i) => (marked += `\u0001${i}\u0002` + parts[i + 1]));
  for (const sentence of marked.match(/[^.!?…]+(?:[.!?…]+|$)/g) || []) {
    const ids = [...sentence.matchAll(/\u0001(\d+)\u0002/g)].map((x) => Number(x[1]));
    const fills = ids.map((i) => fillFor(exprs[i]));
    if (fills.some((f) => !f)) continue; // onbekend stukje: overslaan
    // Twee wisselende getallen in één zin ("3 van de 7 sterren"): te veel
    // combinaties. Die zegt de stem van het apparaat.
    if (fills.filter((f) => f === NUMBERS || f === pieces).length > 1) continue;
    // Stukjes die bij elkaar horen (les 3 heet altijd "Slaan") staan in
    // PAIRED hieronder; alle combinaties zouden er veel te veel zijn.
    if (fills.reduce((n, f) => n * f.length, 1) > 100) continue;
    let variants = [sentence];
    ids.forEach((id, k) => {
      variants = variants.flatMap((v) => fills[k].map((f) => v.replace(`\u0001${id}\u0002`, f)));
    });
    for (const v of variants) if (!/\u0001/.test(v)) add(v, { label: false });
  }
}

export function collectLines() {
  const lines = new Map(); // sleutel → zin
  const add = (text, { label = true } = {}) => {
    for (const s of voiceSentences(cleanForSpeech(text))) {
      if (!label && !/[.!?]$/.test(s)) continue; // knoppen en kopjes zegt Dammie niet
      const key = voiceKey(s);
      if (key.length >= 2 && /^[\p{L}\p{N}]/u.test(key) && /\p{L}/u.test(key) && !lines.has(key)) lines.set(key, s);
    }
  };
  // 1. De data.
  for (const l of LESSONS) {
    add(l.title);
    for (const ex of l.exercises) for (const t of [ex.text, ex.tip, ex.success, ex.wrong, ex.notBest]) if (t) add(t);
    for (const ex of l.exercises) add(nowYou(ex.text));
  }
  for (const t of THEMES) {
    for (const x of [t.title, t.text, t.tip]) if (x) add(x);
    for (const p of t.puzzles) for (const x of [p.text, p.tip]) if (x) add(x);
  }
  for (const b of BADGES) add(`${b.title}!`), add(b.title), add(badgeHow(b));
  for (const t of BOARD_THEMES) add(t.name);
  for (const a of ANIMALS) add(a.name);
  for (const l of LEVELS) add(l.name);
  for (const m of MINI_GAMES) for (const x of [m.title, m.intro]) if (x) add(x);
  for (const t of Object.values(FEAST_TEXT)) if (typeof t === 'string') add(t);
  // Zinnen met stukjes die bij elkaar horen.
  const lessonNo = (id) => LESSONS.findIndex((l) => l.id === id) + 1;
  LESSONS.forEach((l, i) => add(`Les ${i + 1}, ${l.title}, is klaar.`));
  for (const who of [...levelNames, 'Wit', 'Zwart']) for (let n = 2; n <= 8; n++) add(`${who} sloeg ${n} stukken in één keer.`);
  for (let n = 2; n <= 8; n++) add(`Wauw, ${n} stukken in één keer!`);
  // ui.js: "<tekst> 🙂 Speels denkt na…" (een sjabloon in een sjabloon, dat
  // leest de zoeker hieronder niet goed).
  for (const who of levelNames) add(`${who} denkt na.`);
  for (const t of THEMES) add(`Dit thema gaat open na les ${lessonNo(t.unlock)}: ${LESSONS[lessonNo(t.unlock) - 1].title}.`);
  // 2. De teksten in de code.
  for (const file of SOURCES) {
    const src = readFileSync(new URL(file, ROOT), 'utf8');
    for (const lit of literals(src)) {
      const plain = lit.replace(/\\(.)/g, '$1');
      if (!looksSpoken(cleanForSpeech(plain.replace(/\$\{[^}]*\}/g, 'X')))) continue;
      expand(plain, add);
    }
  }
  // { sleutel: zin }, op volgorde (dan zie je in git goed wat er verandert).
  return Object.fromEntries([...lines.entries()].sort((a, b) => a[0].localeCompare(b[0], 'nl')));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const lines = collectLines();
  const list = Object.values(lines);
  mkdirSync(new URL('voice/', ROOT), { recursive: true });
  writeFileSync(new URL('voice/lines.json', ROOT), JSON.stringify(lines, null, 1) + '\n');
  const chars = list.reduce((n, s) => n + s.length, 0);
  console.log(`${list.length} zinnen (${chars} tekens) in voice/lines.json`);
}
