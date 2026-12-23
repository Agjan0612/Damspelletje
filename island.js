// island.js — Dammies eiland onder het speelscherm (partijen, lessen en puzzels).
//
// De schermen zelf (ui.js, lessons-ui.js) weten bijna niets van het eiland:
// ze roepen alleen mountIsland() aan. Dit onderdeel zet het grote plaatje, de
// golven en de dieren (island-life.js) achter het scherm en rekent uit waar
// het bord, Dammie, de knoppen en de schatkist komen. Hoe alles eruitziet staat in
// island.css. Speelt het kind op een ander bord (Prijzenkast), dan gebeurt
// er niets en blijft het scherm zoals het was.
//
// Maten: `u` = een vakje van het 8x8-bord in beeldpunten. Het bordvlak is altijd
// 8u breed; bij 6x6 en 10x10 zijn de vakjes groter of kleiner. Het bord ligt licht
// schuin: een vakje is daardoor COS keer zo hoog als breed.

import { createLife } from './island-life.js';
import { loadSettings } from './storage.js';

export const COS = Math.cos(Math.PI / 6);
export const PLATES = { l: [21, 15], p: [16, 21] }; // liggend en staand, in vakjes
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

// Waar de buit ligt (midden, in vakjes vanaf het midden van het bord).
const LOOT = { l: { chest: [5.6, 3.15], towel: [4.1, 4.5] }, p: { chest: [3.3, 5.15], towel: [1.5, 5.05] } };

// Waar komt alles? Alleen rekenen, zodat de tests het kunnen controleren.
// w en h = het scherm, size = 6, 8 of 10.
export function islandLayout(w, h, size = 8) {
  const v = w / h > 1.02 ? 'l' : 'p';
  const [pw, ph] = PLATES[v];
  const big = size === 10; // kleine vakjes: minder zee, groter bord
  let u, cx, cy, dammie;
  if (v === 'l') {
    const right = big ? 6.25 : 6.4;
    const left = big ? 7.75 : 8.1;
    u = Math.max(Math.min(h / (big ? 9.1 : 9.7), w / (left + right)), w / (pw - 0.1), h / (ph - 0.1));
    cx = clamp(left * u + (w - (left + right) * u) / 2, w - (pw / 2 - 0.05) * u, (pw / 2 - 0.05) * u);
    cy = big ? 4.22 * u + (h - 9.1 * u) / 2 : h / 2 - 0.1 * u;
    const strip = cx - 4.65 * u;
    const dw = Math.min(strip - 12, 3.3 * u);
    dammie = { width: dw, left: (strip - dw) / 2, bottom: h - (cy + 1.95 * u), strip };
  } else {
    const phone = w < 600;
    u = Math.max(Math.min(w / (phone ? 9.5 : 12.6), h / 15.9), w / (pw - 0.1), h / (ph - 0.1));
    const half = (pw / 2 - 0.05) * u;
    cx = clamp(w / 2 + (phone ? 0 : Math.min(0.9 * u, (w - 9.5 * u) / 2)), w - half, half);
    cy = Math.max(h - (ph / 2 - 0.05) * u, Math.min(7.3 * u, h - 9.6 * u));
    dammie = { width: 3.1 * u, left: 4, bottom: 6, strip: w };
  }
  return { v, u, cx, cy, w, h, plate: PLATES[v], cell: (8 * u) / size, dammie, ...LOOT[v] };
}

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const islandOn = () => typeof document !== 'undefined' && document.documentElement.dataset.board === 'eiland';

// Eén eiland voor de hele app: het verhuist mee naar elk nieuw scherm. (Een iPad
// kan maar een paar tekenvlakken met golven tegelijk aan.)
let stage = null;
let main = null;
let size = 8;
let lay = null;
let quietUntil = 0;
let lastText = '';
let lastCheck = 0;
let quiet = false;
let running = false;

const make = (tag, cls, parent) => {
  const e = document.createElement(tag);
  e.className = cls;
  parent.append(e);
  return e;
};

function build() {
  const root = document.createElement('div');
  root.className = 'island-stage';
  root.setAttribute('aria-hidden', 'true');
  const plate = make('img', 'island-plate', root);
  const board = make('img', 'island-board', root);
  plate.alt = '';
  board.alt = '';
  const under = make('canvas', 'island-under', root);
  const sea = make('canvas', '', root);
  const canvas = make('canvas', '', root);
  const life = createLife({ seaCanvas: sea, underCanvas: under, canvas, calm: calm(), isQuiet: () => quiet });
  life.ready.catch(() => {}); // plaatjes niet geladen: dan een stil eiland
  root.addEventListener('click', (e) => {
    const r = root.getBoundingClientRect();
    life.tap(e.clientX - r.left, e.clientY - r.top);
  });
  stage = { root, plate, board, life };
  new ResizeObserver(layout).observe(root);
}

// De dieren houden zich stil als het kind een stuk vast heeft, er een stuk
// beweegt, Dammie praat of net iets nieuws zei, of er een kaartje open is.
function checkQuiet(now) {
  if (now - lastCheck < 150) return;
  lastCheck = now;
  const text = main.querySelector('.bubble-text')?.textContent || '';
  if (text !== lastText) {
    lastText = text;
    quietUntil = now + 1400 + text.length * 45;
  }
  quiet =
    now < quietUntil ||
    document.body.classList.contains('talking') ||
    !!document.querySelector('.result') ||
    !!main.querySelector('.piece.selected, .piece.moving, .piece.dragging');
}

let last = 0;
function frame(now) {
  if (!stage.root.isConnected) {
    running = false; // ander scherm: het eiland slaapt
    return;
  }
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  checkQuiet(now);
  stage.life.frame(dt);
}

function layout() {
  if (!main?.isConnected) return;
  const w = main.clientWidth;
  const h = main.clientHeight;
  if (!w || !h) return;
  const L = (lay = islandLayout(w, h, size));
  const px = (n) => `${Math.round(n * 10) / 10}px`;
  const src = `eiland/${L.v}.webp`;
  if (stage.plate.getAttribute('src') !== src) stage.plate.src = src;
  const [pw, ph] = L.plate;
  Object.assign(stage.plate.style, { width: px(pw * L.u), height: px(ph * L.u), left: px(L.cx - (pw / 2) * L.u), top: px(L.cy - (ph / 2) * L.u) });
  stage.board.hidden = size === 8;
  if (size !== 8) {
    const b = `eiland/bord-${size}.webp`;
    if (stage.board.getAttribute('src') !== b) stage.board.src = b;
    Object.assign(stage.board.style, { width: px(8.08 * L.u), height: px(8.08 * L.u * COS), left: px(L.cx - 4.04 * L.u), top: px(L.cy - 4.04 * L.u * COS) });
  }
  main.classList.toggle('wide', L.v === 'l');
  main.classList.toggle('tall', L.v === 'p');
  const vars = {
    u: L.u, cell: L.cell, bx: L.cx - 4 * L.u, by: L.cy - 4 * L.u * COS, cx: L.cx, cy: L.cy,
    dw: L.dammie.width, dl: L.dammie.left, db: L.dammie.bottom, strip: L.dammie.strip,
    kx: L.cx + L.chest[0] * L.u, ky: L.cy + L.chest[1] * L.u, tx: L.cx + L.towel[0] * L.u, ty: L.cy + L.towel[1] * L.u,
  };
  for (const [k, n] of Object.entries(vars)) main.style.setProperty(`--${k}`, px(n));
  stage.life.layout(L, L.v);
}

// Zet het eiland achter een speelscherm (main.screen.game).
//   mode   'free' = om de beurt een dier (partij); 'treat' = de dieren rusten,
//          tot treat() (lessen en puzzels: één dier na een goede oplossing)
// Geeft setSize(6/8/10) en treat() terug.
export function mountIsland(screen, { mode = 'free' } = {}) {
  if (!islandOn()) return { setSize() {}, treat() {} };
  if (!stage) build();
  main = screen;
  main.classList.add('island');
  main.prepend(stage.root);
  lastText = '';
  stage.life.setMode(loadSettings().animals ? mode : 'off');
  layout();
  if (!running && !calm()) {
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  return {
    setSize(n) {
      if (n === size) return;
      size = n;
      layout();
    },
    treat() {
      if (!calm()) stage.life.treat();
    },
  };
}

// Alvast laden op het startscherm, zodat het eiland er bij de eerste partij meteen is.
export function preloadIsland() {
  if (!islandOn()) return;
  const v = window.innerWidth / window.innerHeight > 1.02 ? 'l' : 'p';
  for (const f of [v, 'stuk-w', 'stuk-b', 'stuk-s', 'dammie-sta', 'dammie-juich']) new Image().src = `eiland/${f}.webp`;
}

// Alleen om in de browser te controleren.
export const peekIsland = () => ({ lay, size, quiet, ...stage?.life.peek() });
export const showAnimal = (name) => stage?.life.show(name);
