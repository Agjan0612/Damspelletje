// Speelbare proef: hetzelfde damspel in drie vooraf gerenderde 3D-werelden.
import { createGame, legalMoves, play, gameStatus, getGeometry, colorOf, isKing } from '../../rules.js';
import { chooseMove } from '../../ai.js';
import { tap, emptySelection, highlights } from '../../input.js';

const $ = (id) => document.getElementById(id);
const COS = Math.cos(Math.PI / 6), N = 8, geo = getGeometry(N);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 60) : ms));
// buit = waar geslagen schijven heen vliegen (bordmaat, midden = 0,0)
const WORLDS = {
  eiland: { name: 'Eiland', sea: '#1391cf', buit: [-5.6, -3.6], spark: ['#ffffff', '#fff3b0', '#9df3e0'], hi: 'Welkom op mijn eiland! Jij bent wit.', take: 'Hop, de schatkist in!' },
  hout: { name: 'Speeltafel', sea: '#e3c49a', buit: [6.6, -3.2], spark: ['#ffe2a0', '#ffffff', '#f0b060'], hi: 'Gezellig, een potje dammen! Jij bent wit.', take: 'Ja! Die is voor jou.' },
  ruimte: { name: 'Ruimte', sea: '#150c48', buit: [-6.4, -3.0], spark: ['#7df0ff', '#ff9adf', '#ffffff'], hi: 'Drie, twee, één, dammen! Jij bent wit.', take: 'Zoef, de raket in!' },
};
let world = 'eiland', game, sel, busy = false, u = 80, cx = 0, cy = 0, els = {}, run = 0, fxOn = true;
const stage = $('stage'), pieces = $('pieces'), hits = $('hits'), dam = $('dam'), say = $('say');

const xy = (sq) => { const { row, col } = geo.coords[sq]; return [cx + (col - N / 2 + .5) * u, cy + (row - N / 2 + .5) * u * COS]; };
const FACE = `<svg class="f" viewBox="0 0 100 86" aria-hidden="true"><g class="shut" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M20 40q10 9 20 0M60 40q10 9 20 0"/></g><g class="open lid"><ellipse cx="30" cy="38" rx="10" ry="12" fill="var(--e)"/><ellipse cx="70" cy="38" rx="10" ry="12" fill="var(--e)"/><g class="eye" fill="var(--p)"><circle cx="32" cy="35" r="4.6"/><circle cx="72" cy="35" r="4.6"/></g></g><path class="smile" d="M39 57q11 11 22 0" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><ellipse class="oh" cx="50" cy="62" rx="7" ry="8" fill="currentColor"/></svg>`;

function make(sq) {
  const p = game.board[sq], c = colorOf(p), k = isKing(p), d = document.createElement('div');
  d.className = `pc${k ? ' k' : ''}`;
  d.style.cssText = c === 'w' ? '--e:#33231b;--p:#fff;color:#33231b' : '--e:#fff;--p:#15182a;color:#fff';
  d.style.setProperty('--bd', `${-Math.random() * 5}s`);
  d.innerHTML = `<img class="sh" alt="" src="img/${world}-s.webp"><div class="up"><img alt="" src="img/${world}-${c}${k ? 'k' : ''}.webp">${FACE}</div>`;
  put(d, ...xy(sq)); pieces.append(d); els[sq] = d;
}
function put(d, x, y, lift = 0) { d._ = [x, y]; d.style.transform = `translate(${x}px,${y}px)`; d.style.zIndex = Math.round(y); d.querySelector('.up').style.transform = lift ? `translateY(${-lift}px)` : ''; }
function draw() { pieces.replaceChildren(); els = {}; for (let s = 1; s < game.board.length; s++) if (game.board[s] !== '.') make(s); mark(); }

function mark() {
  const mine = game.turn === 'w' && !busy && !gameStatus(game).over;
  const h = mine ? highlights(game, sel) : { movable: [], mustCapture: [], targets: [], selected: null };
  for (const [s, d] of Object.entries(els)) {
    const q = Number(s);
    d.classList.toggle('sel', h.selected === q);
    d.classList.toggle('awake', h.movable.includes(q));
    d.classList.toggle('must', h.mustCapture.includes(q) && h.selected == null);
  }
  for (const b of hits.children) b.classList.toggle('t', h.targets.includes(Number(b.dataset.s)));
}
let moodT;
function mood(m, text, ms) { clearTimeout(moodT); dam.dataset.m = m; dam.className = m; if (text) say.textContent = text; if (ms) moodT = setTimeout(() => mood('happy'), ms); placeSay(); }

function layout() {
  const w = stage.clientWidth, vh = innerHeight, tall = w < 760, hh = $('seg').closest('header').offsetHeight;
  let h;
  if (tall) { u = Math.min(w / 9.5, Math.max(vh - hh, 440) / 12.2); h = u * 12.2; cy = u * 4.75; } else {
    h = Math.max(Math.min(vh - hh, 900), 520, w * .46); u = Math.max(Math.min(h / 9.7, w / 12.6), w / 21, h / 15); cy = h / 2 - u * .1;
  }
  stage.style.height = `${h}px`; stage.classList.toggle('tall', tall); stage.style.setProperty('--u', `${u}px`);
  cx = tall ? w / 2 : Math.min(w / 2 + Math.max(0, (21 * u - w) / 2), w / 2 + u * .9, w - 4.95 * u);
  Object.assign($('plate').style, { width: `${21 * u}px`, height: `${15 * u}px`, left: `${cx - 10.5 * u}px`, top: `${cy - 7.5 * u}px` });
  for (const b of hits.children) { const [x, y] = xy(Number(b.dataset.s)); Object.assign(b.style, { left: `${x - u / 2}px`, top: `${y - u * COS / 2}px`, width: `${u}px`, height: `${u * COS}px` }); }
  const dw = tall ? u * 3.3 : Math.min(cx - 4.5 * u, u * 3.5), dl = tall ? 4 : (cx - 4.65 * u - dw) / 2, dt = tall ? h - dw - 4 : cy - dw * .42;
  Object.assign(dam.style, { width: `${dw}px`, height: `${dw}px`, left: `${dl}px`, top: `${dt}px` });
  layout.d = { dw, dl, dt, tall, w, h };
  for (const [s, d] of Object.entries(els)) put(d, ...xy(Number(s)));
  const c = $('fx'), r = Math.min(devicePixelRatio || 1, 2); c.width = w * r; c.height = h * r; ctx.setTransform(r, 0, 0, r, 0, 0); placeSay();
}
function placeSay() {
  const d = layout.d; if (!d) return;
  if (d.tall) Object.assign(say.style, { left: `${d.dl + d.dw + 8}px`, right: '12px', bottom: '74px', top: 'auto', width: 'auto' });
  else Object.assign(say.style, { left: `${Math.max(10, d.dl - 6)}px`, right: 'auto', width: `${d.dw + 12}px`, top: 'auto', bottom: `${d.h - d.dt + 4}px` });
}

const tween = (ms, f) => new Promise((done) => { if (calm) { f(1); done(); return; } const t0 = performance.now(); const go = (t) => { const k = Math.min(1, (t - t0) / ms); f(Math.max(0, k)); k < 1 ? requestAnimationFrame(go) : done(); }; requestAnimationFrame(go); });
async function animate(m) {
  const d = els[m.from]; d.classList.remove('sel', 'must'); d.classList.add('go', 'awake'); const up = d.querySelector('.up'); up.style.transition = 'none';
  for (const s of m.path.slice(1)) {
    const [x0, y0] = d._, [x1, y1] = xy(s), far = Math.hypot(x1 - x0, y1 - y0) / u, top = u * (m.captures.length ? .85 : .4);
    await tween(170 + far * 75, (k) => { const e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2; put(d, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, Math.sin(Math.PI * k) * top); d.style.zIndex = 900; });
    put(d, x1, y1); burst(x1, y1, m.captures.length ? 12 : 5); if (!calm) up.animate([{ transform: 'scale(1.1,.88)' }, { transform: 'scale(.97,1.04)' }, { transform: 'none' }], 190);
  }
  d.classList.remove('go'); up.style.transition = '';
  await Promise.all(m.captures.map(async (s, i) => {
    const e = els[s]; e.classList.add('hit', 'awake', 'go'); await wait(120 + i * 150);
    const [x0, y0] = e._, W = WORLDS[world].buit, x1 = cx + W[0] * u, y1 = cy - W[1] * u * COS; e.querySelector('.sh').style.opacity = 0;
    e.querySelector('.up').style.transition = 'none'; burst(x0, y0, 14);
    await tween(620, (k) => { const q = k * k * (3 - 2 * k); e.style.transform = `translate(${x0 + (x1 - x0) * q}px,${y0 + (y1 - y0) * q - Math.sin(Math.PI * k) * u * 2.2}px) rotate(${k * 300}deg) scale(${1 - k * .5})`; e.style.zIndex = 950; });
    e.remove(); burst(x1, y1, 16);
  }));
}
async function doMove(m, me) {
  const id = run; busy = true; const crown = m.promotes; mark(); await animate(m); if (id !== run) return;
  game = play(game, m); sel = emptySelection(); draw();
  if (crown) { const [x, y] = xy(m.to); burst(x, y - u * .3, 40, ['#ffd84d', '#fff3b0', '#ffb300']); }
  const st = gameStatus(game);
  if (st.over) { busy = false; mark(); const w = st.winner; if (w === 'w') { mood('cheer', 'Gewonnen! Wat goed van jou!'); for (let i = 0; i < 7; i++) setTimeout(() => burst(Math.random() * stage.clientWidth, Math.random() * stage.clientHeight * .7, 30), i * 180); } else mood('happy', w ? 'Goed gespeeld! Nog een potje?' : 'Gelijkspel! Nog een potje?'); return; }
  if (me) {
    if (crown) mood('cheer', 'Een dam! Wauw!'); else if (m.captures.length) mood('cheer', m.captures.length > 1 ? `Wat een slag! ${m.captures.length} tegelijk!` : WORLDS[world].take); else mood('think', 'Even denken…');
    await wait(crown || m.captures.length ? 1500 : 650); if (id !== run) return;
    doMove(chooseMove(game, 2), false);
  } else {
    busy = false; mark(); const must = legalMoves(game).some((x) => x.captures.length);
    if (m.captures.length) mood('oh', must ? 'Oei! Maar jij kunt ook slaan!' : 'Oei! Jij bent weer.', 2600); else mood('happy', must ? 'Kijk, jij kunt slaan!' : 'Jij bent aan zet.');
  }
}
function onTap(s) {
  if (busy || game.turn !== 'w' || gameStatus(game).over) return;
  const out = tap(game, sel, s); sel = out.selection; const r = out.result;
  if (r.type === 'play') { doMove(r.move, true); return; }
  if (r.type === 'blocked') { const d = els[s]; d.classList.remove('no'); void d.offsetWidth; d.classList.add('no'); mood('think', r.reason === 'geen-zet' ? 'Deze kan nu niet. Kies een schijf met open ogen!' : 'Een andere schijf kan slaan. Die gaat voor!', 2600); }
  if (r.type === 'select') mood('happy', 'Tik op een groene stip.');
  if (r.type === 'route') mood('happy', 'Goed zo! Spring verder.');
  mark(); const h = highlights(game, sel);
  if (h.selected && h.targets[0]) { const [a, b] = xy(h.selected), [c, e] = xy(h.targets[0]); look(els[h.selected], c - a, e - b); }
}
const look = (d, x, y) => { const l = Math.hypot(x, y) || 1, e = d?.querySelector('.eye'); if (e) e.style.transform = `translate(${x / l * 4 - 2}px,${y / l * 5}px)`; };
stage.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; for (const d of pieces.children) if (d._ && d.classList.contains('awake')) look(d, x - d._[0], y - d._[1]); const D = layout.d, a = x - D.dl - D.dw / 2, b = y - D.dt - D.dw / 2, l = Math.hypot(a, b) || 1; $('dp').style.transform = `translate(${a / l * 4 - 2}px,${b / l * 4 + 2}px)`; });

// deeltjes en sfeer
const ctx = $('fx').getContext('2d'); let bits = []; const amb = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 6.3, s: .5 + Math.random() }));
function burst(x, y, n, cols = WORLDS[world].spark) { if (calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = u * (1 + Math.random() * 2.6); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - u * 1.4, r: u * (.03 + Math.random() * .055), c: cols[i % cols.length], t: 0, l: .45 + Math.random() * .5 }); } }
const starShape = (x, y, r) => { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .32 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.fill(); };
const onBoard = (x, y) => Math.abs(x - cx) < 4.7 * u && Math.abs(y - cy) < 4.3 * u;
let last = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; if (!fxOn || !layout.d) return;
  const { w, h } = layout.d; ctx.clearRect(0, 0, w, h); const T = t / 1000;
  if (world === 'eiland') {
    ctx.fillStyle = '#fff'; for (const a of amb) { const x = a.x * w, y = a.y * h, g = Math.sin(T * 1.6 * a.s + a.p); if (g < .55 || Math.abs(x - cx) < 5.6 * u && Math.abs(y - cy) < 5.3 * u) continue; ctx.globalAlpha = (g - .55) * 2; starShape(x, y, u * .12 * a.s); }
  } else if (world === 'hout') {
    ctx.fillStyle = '#fff6da'; for (const a of amb) { const x = ((a.x + T * .006 * a.s) % 1) * w, y = ((a.y + Math.sin(T * .3 + a.p) * .03 + 1) % 1) * h; ctx.globalAlpha = .35 + .3 * Math.sin(T + a.p); ctx.beginPath(); ctx.arc(x, y, u * .025 * a.s, 0, 7); ctx.fill(); }
  } else {
    ctx.fillStyle = '#fff'; for (const a of amb) { const x = a.x * w, y = a.y * h; if (onBoard(x, y)) continue; ctx.globalAlpha = Math.max(0, Math.sin(T * 1.4 * a.s + a.p)); starShape(x, y, u * .11 * a.s); }
    const k = T % 7; if (k < .9) { const x = w * (.95 - k * .9), y = h * (.04 + k * .3), g = ctx.createLinearGradient(x, y, x + u * 2.2, y - u * .75); g.addColorStop(0, '#fff'); g.addColorStop(1, '#fff0'); ctx.globalAlpha = 1 - k; ctx.strokeStyle = g; ctx.lineWidth = u * .05; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + u * 2.2, y - u * .75); ctx.stroke(); }
  }
  bits = bits.filter((b) => (b.t += dt) < b.l);
  for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += u * 6 * dt; ctx.globalAlpha = 1 - b.t / b.l; ctx.fillStyle = b.c; starShape(b.x, b.y, b.r * 1.8); }
  ctx.globalAlpha = 1;
}

function start() { run++; busy = false; game = createGame({ size: N }); sel = emptySelection(); draw(); mood('happy', WORLDS[world].hi); }
function choose(id) {
  for (const b of $('seg').children) b.setAttribute('aria-pressed', b.dataset.w === id);
  $('old').hidden = id !== 'nu'; if (id === 'nu') return;
  world = id; stage.style.background = WORLDS[id].sea; $('plate').src = `img/${id}.webp`; if (!busy) { draw(); mood('happy', WORLDS[id].hi); } else for (const [s, d] of Object.entries(els)) { const p = game.board[s], c = colorOf(p); if (!c) continue; d.querySelector('.sh').src = `img/${id}-s.webp`; d.querySelector('.up img').src = `img/${id}-${c}${isKing(p) ? 'k' : ''}.webp`; }
}
for (const [id, n] of [['nu', 'Nu'], ...Object.entries(WORLDS).map(([k, v]) => [k, v.name])]) { const b = document.createElement('button'); b.dataset.w = id; b.textContent = n; b.onclick = () => choose(id); $('seg').append(b); }
for (let s = 1; s <= 32; s++) { const b = document.createElement('button'); b.className = 'sq'; b.dataset.s = s; b.setAttribute('aria-label', `veld ${s}`); b.onclick = () => onTap(s); hits.append(b); }
$('again').onclick = start;
$('faces').onclick = () => { const off = stage.classList.toggle('nofaces'); $('faces').textContent = off ? 'Gezichtjes aan' : 'Gezichtjes uit'; $('faces').setAttribute('aria-pressed', !off); };
dam.onclick = () => mood('cheer', 'Hihi, dat kietelt!', 1700);
game = createGame({ size: N }); sel = emptySelection(); choose('eiland'); layout(); draw();
new ResizeObserver(layout).observe(stage.parentElement); addEventListener('resize', layout);
new IntersectionObserver((e) => { fxOn = e[0].isIntersecting; }).observe(stage);
if (!calm) requestAnimationFrame(frame);
fetch('img/kaart.json').then((r) => r.json()).then((P) => P.forEach(([x, y], i) => { const b = document.createElement('b'); b.textContent = i + 1; b.style.cssText = `left:${x * 100}%;top:${y * 100}%`; $('map').append(b); if (i < 5) { const s = document.createElement('b'); s.className = 'st'; s.textContent = '★★★'; s.style.cssText = b.style.cssText; $('map').append(s); } })).catch(() => {});
// alvast laden, zodat wisselen vlot gaat
setTimeout(() => { for (const k of Object.keys(WORLDS)) for (const f of ['', '-w', '-b', '-wk', '-bk', '-s']) new Image().src = `img/${k}${f}.webp`; }, 800);
