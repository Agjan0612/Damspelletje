// celebrate.js — feest bij elk succes.
//
// Hoe groter het succes, hoe groter het feestje:
//   gewone zet   rustig (alleen het sprongetje van board.js)
//   slaan        de geslagen schijf wipt van het bord en vliegt naar het
//                buitbakje naast het bord (createLootTray, flyToTray)
//   dam halen    de schijf gloeit, er valt een kroontje op met glitters
//                (board.js, klasse 'crowning', met burst 'gold')
//   opdracht     sterretjes uit het veld, de verdiende sterren vliegen naar
//                het bolletje bovenaan, Dammie springt op (flyStars, cheer)
//   les uit      feestkaartje: sterren één voor één (ding, ding, ding) en
//                confetti (starsOneByOne, confetti)
//   partij       gewonnen: confetti en een stuiterende beker; verloren
//                tegen de computer: Dammie troost (zie ui.js)
//
// Alles is gewone CSS-animatie (style.css, deel "Feest"); de code zet alleen
// elementen neer en haalt ze daarna weer weg. Staat "minder beweging" aan
// (prefers-reduced-motion), dan vliegt en valt er niets: de sterren en de
// buit staan er meteen. Geluidjes klinken wel (speech.js, SOUNDS).
//
// Geen timers voor het kind, geen "kom terug": een feestje duurt hooguit
// een paar seconden en ruimt zichzelf op.

import { colorOf } from './rules.js';
import { playSound } from './speech.js';

export const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const FLY_MS = 520;        // zo lang vliegt een geslagen schijf of ster
export const FLY_GAP_MS = 140;    // bij een meerslag: plop, plop, plop
export const STAR_GAP_MS = 450;   // feestkaartje: ding, ding, ding
const CONFETTI_COLORS = ['#f0b400', '#2e8b57', '#e85d75', '#3a8dde', '#ff8a00', '#9b59d0'];

// Teksten van het feest (ook getest: goed uit te spreken, niets dat het kind
// opjaagt of terug laat komen).
export const FEAST_TEXT = {
  comfort: 'Goed geprobeerd! Volgende keer pak je hem!',
  lootMine: 'Jouw buit',
  lootWhite: 'Buit van wit',
  lootBlack: 'Buit van zwart',
};

// ---------------------------------------------------------------------------
// Buit tellen (los te testen)
// ---------------------------------------------------------------------------

// Hoeveel stukken van elke kleur zijn er weg sinds het begin?
// `lost.b` = geslagen zwarte stukken = de buit van wit.
// Een schijf die dam wordt, blijft gewoon één stuk.
export function lootCounts(startBoard, board) {
  const count = (b, c) => b.filter((p) => p !== '.' && colorOf(p) === c).length;
  return {
    w: Math.max(0, count(startBoard, 'w') - count(board, 'w')),
    b: Math.max(0, count(startBoard, 'b') - count(board, 'b')),
  };
}

// ---------------------------------------------------------------------------
// Buitbakje
// ---------------------------------------------------------------------------

// `trays` = welke bakjes, bijv. [{ holds: 'b', label: 'Jouw buit' }]:
// het bakje met `holds: 'b'` vangt de geslagen zwarte stukken (buit van wit).
export function createLootTray(trays) {
  const element = document.createElement('div');
  element.className = 'loot';
  const parts = trays.map(({ holds, label, owner }) => {
    const box = document.createElement('div');
    box.className = `loot-tray holds-${holds === 'w' ? 'white' : 'black'}`;
    box.setAttribute('role', 'img');
    const mark = document.createElement('span');
    mark.className = `loot-owner ${owner === 'w' ? 'white' : owner === 'b' ? 'black' : 'none'}`;
    mark.setAttribute('aria-hidden', 'true');
    const coins = document.createElement('span');
    coins.className = 'loot-coins';
    const count = document.createElement('span'); // het getal op de schatkist (eiland)
    count.className = 'loot-count';
    count.setAttribute('aria-hidden', 'true');
    box.append(mark, coins, count);
    element.append(box);
    return { holds, label, box, coins, count, shown: 0 };
  });

  function setCount(part, n, pop) {
    while (part.coins.children.length > n) part.coins.lastChild.remove();
    while (part.coins.children.length < n) {
      const coin = document.createElement('i');
      coin.className = `loot-coin ${part.holds === 'w' ? 'white' : 'black'}${pop && !reducedMotion() ? ' pop' : ''}`;
      part.coins.append(coin);
    }
    part.shown = n;
    part.count.textContent = n;
    part.box.setAttribute('aria-label', `${part.label}: ${n === 1 ? '1 stuk' : `${n} stukken`}`);
    part.box.classList.toggle('empty', n === 0);
  }
  parts.forEach((p) => setCount(p, 0, false));

  return {
    element,
    // Laat zien wat er nu geslagen is (ook na terugzetten: dan wordt het minder).
    update(startBoard, board, { pop = true } = {}) {
      const lost = lootCounts(startBoard, board);
      for (const p of parts) setCount(p, lost[p.holds], pop);
    },
    // Het bakje voor geslagen stukken van deze kleur (of null). `extra` =
    // hoeveel stukken er in dezelfde slag al eerder heen vliegen.
    target(color, extra = 0) {
      const p = parts.find((x) => x.holds === color);
      if (!p || !element.isConnected || !p.box.offsetParent) return null;
      // Schatkist (eiland): mik op het midden van de kist.
      if (!p.coins.offsetParent) {
        const k = p.box.getBoundingClientRect();
        return { x: k.left + k.width / 2, y: k.top + k.height / 2, box: p.box };
      }
      // Mik op de plek waar de volgende munt komt.
      const r = p.coins.getBoundingClientRect();
      const coin = r.height || 24;
      const x = r.left + Math.min(r.width, (p.shown + extra) * coin * 0.55) + coin / 2;
      return { x, y: r.top + r.height / 2, box: p.box };
    },
  };
}

// Een geslagen stuk (element op het bord) wipt omhoog en vliegt naar het
// bakje. Het origineel is dan al onzichtbaar; dit is een kopie die
// vrij over het scherm vliegt.
export async function flyToTray(pieceEl, target, delay = 0) {
  if (!pieceEl || !target || reducedMotion()) return;
  const from = pieceEl.getBoundingClientRect();
  const disc = pieceEl.querySelector('.disc');
  const ghost = document.createElement('div');
  ghost.className = `${pieceEl.className} flying`.replace(/\b(captured|selected|must|moving|hop)\b/g, '');
  ghost.innerHTML = disc ? disc.outerHTML : '';
  ghost.style.cssText =
    `position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;` +
    `--dx:${target.x - (from.left + from.width / 2)}px;--dy:${target.y - (from.top + from.height / 2)}px;` +
    `animation-delay:${delay}ms`;
  document.body.append(ghost);
  await wait(delay + FLY_MS);
  ghost.remove();
  playSound('loot');
  target.box?.classList.remove('bump');
  void target.box?.offsetWidth;
  target.box?.classList.add('bump');
}

// ---------------------------------------------------------------------------
// Sterretjes, glitters en confetti
// ---------------------------------------------------------------------------

// Sterretjes (of gouden glitters) springen uit een punt. `layer` is een
// element met position: relative/absolute; x en y in procenten daarvan.
// `kind`: 'stars' (opdracht goed) of 'gold' (dam).
export function burst(layer, x, y, { kind = 'stars', count = 10 } = {}) {
  if (!layer || reducedMotion()) return;
  const wrap = document.createElement('div');
  wrap.className = `burst ${kind}`;
  wrap.style.left = `${x}%`;
  wrap.style.top = `${y}%`;
  for (let i = 0; i < count; i++) {
    const s = document.createElement('i');
    const angle = (360 / count) * i + (i % 2 ? 12 : -8);
    const dist = 70 + (i % 3) * 30; // % van een veld
    s.style.setProperty('--a', `${angle}deg`);
    s.style.setProperty('--d', `${dist}%`);
    s.style.setProperty('--delay', `${(i % 4) * 30}ms`);
    s.textContent = kind === 'gold' ? '✦' : i % 3 === 0 ? '✨' : '★';
    wrap.append(s);
  }
  layer.append(wrap);
  setTimeout(() => wrap.remove(), 1100);
}

// De verdiende sterren vliegen van het bord naar het bolletje bovenaan.
export async function flyStars(from, toEl, n) {
  if (!toEl || !from || n <= 0) return;
  if (reducedMotion()) {
    toEl.classList.add('got');
    return;
  }
  const to = toEl.getBoundingClientRect();
  const tx = to.left + to.width / 2;
  const ty = to.top + to.height / 2;
  const stars = [];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.className = 'flying-star';
    s.textContent = '★';
    const sx = from.x + (i - (n - 1) / 2) * 26;
    s.style.cssText = `left:${sx}px;top:${from.y}px;--dx:${tx - sx}px;--dy:${ty - from.y}px;animation-delay:${i * 120}ms`;
    document.body.append(s);
    stars.push(s);
  }
  await wait(FLY_MS + (n - 1) * 120 + 100);
  stars.forEach((s) => s.remove());
  playSound('sparkle');
  toEl.classList.remove('got');
  void toEl.offsetWidth;
  toEl.classList.add('got');
}

// Confetti over het hele scherm (les uit, partij gewonnen).
export function confetti({ count = 46 } = {}) {
  if (typeof document === 'undefined' || reducedMotion()) return;
  document.querySelector('.confetti')?.remove();
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i++) {
    const c = document.createElement('i');
    // Verspreid, maar zonder toeval: elke keer even mooi.
    const x = (i * 37) % 100;
    c.style.left = `${x}%`;
    c.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    c.style.setProperty('--delay', `${(i * 53) % 700}ms`);
    c.style.setProperty('--dur', `${1600 + ((i * 97) % 900)}ms`);
    c.style.setProperty('--spin', `${(i % 2 ? 1 : -1) * (360 + ((i * 41) % 360))}deg`);
    c.style.setProperty('--drift', `${((i * 29) % 60) - 30}px`);
    if (i % 3 === 0) c.classList.add('round');
    layer.append(c);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3400);
}

// Zet een klasse even op een element (Dammie springt, danst, ...).
export function cheer(target, cls = 'cheer', ms = 1000) {
  if (!target || reducedMotion()) return;
  target.classList.remove(cls);
  void target.offsetWidth;
  target.classList.add(cls);
  setTimeout(() => target.classList.remove(cls), ms);
}

// Feestkaartje: de sterren komen één voor één binnen, elk met een hogere
// "ding". `row` = de sterrenrij (starRow in lessons-ui.js).
export async function starsOneByOne(row, n) {
  const stars = [...row.querySelectorAll('i')];
  stars.forEach((s) => s.classList.add('waiting'));
  await wait(350);
  for (let i = 0; i < stars.length; i++) {
    if (!row.isConnected) return;
    stars[i].classList.remove('waiting');
    if (i < n) {
      stars[i].classList.add('arrive');
      playSound(`star${i + 1}`);
      await wait(STAR_GAP_MS);
    }
  }
}
