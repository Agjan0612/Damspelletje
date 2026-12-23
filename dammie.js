// dammie.js — Dammie leeft: gezichtjes, knipperen, knikken en korte ballonnen.
//
// Gezichtjes (MOODS): blij, juichen, verbaasd, nadenken, knipoog, trots en
// troostend. Het zijn allemaal stukjes van één tekening (DAMMIE_SVG); CSS
// laat alleen de ogen en mond van het gekozen gezichtje zien
// (data-mood op .dammie-face, zie style.css "Dammie leeft").
//
// Welk gezichtje hoort bij wat er gebeurt? Zie REACTIONS en moodFor(). Na
// een paar seconden kijkt Dammie vanzelf weer blij. "Nadenken" blijft staan
// tot de computer zijn zet gedaan heeft.
//
// Knipperen: om de paar seconden (niet precies op de maat) knippert een
// Dammie die blij kijkt. Staat "minder beweging" aan, dan niet.
//
// Korte ballonnen (splitBalloons): een lange tekst wordt twee ballonnen na
// elkaar. Eerst de uitleg, dan de opdracht; de opdracht blijft staan.
// Dit bestand raakt bij het laden het scherm niet aan, zodat de tests in
// Node het kunnen gebruiken.

export const MOODS = ['happy', 'cheer', 'surprised', 'think', 'wink', 'proud', 'comfort'];

// Wat er gebeurt → welk gezichtje, en hoe lang (ms; 0 = tot iets anders).
export const REACTIONS = {
  capture: { mood: 'cheer', ms: 1800 },      // het kind slaat
  king: { mood: 'proud', ms: 2600 },         // het kind haalt een dam
  lost: { mood: 'surprised', ms: 2200 },     // de computer (of zwart) slaat een stuk van het kind
  giveaway: { mood: 'surprised', ms: 0 },    // "Oei! Nu kan ... slaan" (tot het kind kiest)
  thinking: { mood: 'think', ms: 0 },        // de computer denkt na
  hint: { mood: 'wink', ms: 2000 },          // een hint
  almost: { mood: 'comfort', ms: 2200 },     // "Bijna! ..."
  solved: { mood: 'cheer', ms: 2200 },       // opdracht goed
  win: { mood: 'cheer', ms: 0 },             // partij gewonnen (kaartje)
  feast: { mood: 'proud', ms: 0 },           // les uit (feestkaartje)
  loss: { mood: 'comfort', ms: 0 },          // verloren tegen de computer
  draw: { mood: 'happy', ms: 0 },            // remise
};

export function moodFor(event) {
  return REACTIONS[event] || null;
}

// ---------------------------------------------------------------------------
// Korte ballonnen (los te testen)
// ---------------------------------------------------------------------------

export const BALLOON_MAX = 90; // tekens per ballon

// Knipt een tekst in zinnen. "Goed zo! Sla nu." → ["Goed zo!", "Sla nu."]
export function sentences(text) {
  const t = String(text ?? '').trim();
  if (!t) return [];
  return t.match(/[^.!?…]+(?:[.!?…]+|$)/g).map((s) => s.trim()).filter(Boolean);
}

// Een tekst als ballonnen: kort genoeg = één ballon. Anders twee: de laatste
// zin(nen) zijn de opdracht, de rest is de uitleg ervoor. Lukt twee niet,
// dan zoveel als nodig (de tests zorgen dat dat bij vaste teksten niet
// voorkomt).
export function splitBalloons(text, max = BALLOON_MAX) {
  const t = String(text ?? '').trim();
  if (t.length <= max) return t ? [t] : [];
  const s = sentences(t);
  if (s.length < 2) return [t];
  const join = (a) => a.join(' ');
  // Liefst een korte opdracht aan het eind: zo weinig mogelijk zinnen in
  // ballon 2, maar wel allebei kort genoeg.
  for (let k = s.length - 1; k >= 1; k--) {
    const first = join(s.slice(0, k));
    const second = join(s.slice(k));
    if (first.length <= max && second.length <= max) return [first, second];
  }
  // Te lang voor twee ballonnen: vul ze één voor één.
  const out = [];
  let cur = '';
  for (const part of s) {
    if (cur && `${cur} ${part}`.length > max) {
      out.push(cur);
      cur = part;
    } else cur = cur ? `${cur} ${part}` : part;
  }
  if (cur) out.push(cur);
  return out;
}

// Na het voordoen: "Nu jij!" en alleen de opdracht (de uitleg was er al).
export const nowYou = (text) => `Nu jij! ${splitBalloons(text).at(-1) || ''}`.trim();

// Hoe lang een ballon blijft staan als Dammie niet praat (of als de stem
// niet laat weten dat hij klaar is): rustig leestempo.
export const readMs = (text) => Math.min(9000, 1800 + String(text).length * 55);

// ---------------------------------------------------------------------------
// De tekening: één gezicht, met per gezichtje eigen ogen en mond.
// ---------------------------------------------------------------------------

const INK = '#2b1d12';
const eye = (x, y, r = 4.2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + r / 3}" cy="${y - r / 3}" r="${r / 3}" fill="#fff"/>`;
const line = (d, w = 3) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`;
// Ogen dicht van plezier: ^ ^
const happyEyes = line('M20 28.5 q4 -6 8 0') + line('M36 28.5 q4 -6 8 0');

const FACES = {
  happy: `<g class="eyes">${eye(24, 27)}${eye(40, 27)}</g>${line('M23 37 q9 8 18 0')}`,
  cheer:
    happyEyes +
    `<path d="M21.5 35.5 q10.5 13 21 0 z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M27.5 41.6 q4.5 -3.6 9 0 q-4.5 2.6 -9 0 z" fill="#e8737a"/>`,
  surprised:
    line('M19 18.5 q5 -3.5 10 -0.5', 2.4) + line('M35 18 q5 -3 10 0.5', 2.4) +
    `<g class="eyes">${eye(24, 27, 5)}${eye(40, 27, 5)}</g>` +
    `<ellipse cx="32" cy="41" rx="3.6" ry="4.4" fill="${INK}"/>`,
  think:
    line('M19 21 q5 -1.5 10 0', 2.4) + line('M35 18.5 q5 -3 10 0', 2.4) +
    `<g class="eyes"><circle cx="24" cy="27" r="4.2" fill="${INK}"/><circle cx="40" cy="27" r="4.2" fill="${INK}"/>` +
    `<circle cx="25.8" cy="24.6" r="1.5" fill="#fff"/><circle cx="41.8" cy="24.6" r="1.5" fill="#fff"/></g>` +
    line('M27 39.5 q5 1.5 10 -1.5', 2.8),
  wink: `<g class="eyes">${eye(24, 27)}</g>${line('M36 27.5 q4 3.5 8 0')}${line('M23 36.5 q10 9 19 -1')}`,
  proud: happyEyes + line('M22 36 q10 9 20 0'),
  comfort:
    line('M19.5 21.5 q4.5 -2.5 9 -1', 2.2) + line('M35.5 20.5 q4.5 -1.5 9 1', 2.2) +
    line('M20.5 27 q3.5 3.5 7 0', 2.6) + line('M36.5 27 q3.5 3.5 7 0', 2.6) +
    line('M26.5 38 q5.5 4 11 0', 2.6),
};

export const DAMMIE_SVG = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <g class="flat"><circle cx="32" cy="34" r="27" fill="#7a4a24"/>
  <circle cx="32" cy="31" r="27" fill="#fff6e6" stroke="#7a4a24" stroke-width="2.5"/>
  <circle cx="32" cy="31" r="19" fill="none" stroke="#e7d3b3" stroke-width="2.5"/></g>
  <circle class="cheek" cx="18" cy="35" r="3" fill="#f6b8a8" opacity=".8"/><circle class="cheek" cx="46" cy="35" r="3" fill="#f6b8a8" opacity=".8"/>
  ${MOODS.map((m) => `<g class="mood mood-${m}">${FACES[m]}</g>`).join('\n  ')}
</svg>`;

// Kroontje boven Dammie (gezichtje "trots").
export const CROWN_SVG = `
<svg viewBox="0 0 40 24" aria-hidden="true">
  <path d="M4 21 L2 6 L12 13 L20 2 L28 13 L38 6 L36 21 Z" fill="#f0b400" stroke="#a87400" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="20" cy="15" r="2.6" fill="#e85d75"/><circle cx="11" cy="17" r="1.8" fill="#3a8dde"/><circle cx="29" cy="17" r="1.8" fill="#3a8dde"/>
</svg>`;

// ---------------------------------------------------------------------------
// In de browser: gezichtje zetten, knikken, knipperen
// ---------------------------------------------------------------------------

const reduced = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Zet een gezichtje op een .dammie-face (of iets waar er een in zit). Met
// `ms` > 0 kijkt Dammie daarna vanzelf weer blij.
export function setMood(target, mood = 'happy', ms = 0) {
  const face = target?.classList?.contains('dammie-face') ? target : target?.querySelector?.('.dammie-face');
  if (!face || !MOODS.includes(mood)) return;
  clearTimeout(face._moodTimer);
  face.dataset.mood = mood;
  if (ms > 0) face._moodTimer = setTimeout(() => (face.dataset.mood = 'happy'), ms);
}

// Reageer op iets dat gebeurt (REACTIONS).
export function react(target, event) {
  const r = moodFor(event);
  if (r) setMood(target, r.mood, r.ms);
}

// Een klein knikje (bij een gewone zet), maar niet bij elke zet: dat
// maakte Dammie onrustig (de kinderen merkten het). Hij knikt bij de
// eerste gewone zet, en daarna hooguit eens per NOD_EVERY gewone zetten
// en nooit binnen NOD_GAP_MS na het vorige knikje.
export const NOD_EVERY = 4;
export const NOD_GAP_MS = 10000;

// Telt een gewone zet in memo ({ moves, last }) en zegt of Dammie nu knikt.
export function nodDue(memo, now = Date.now()) {
  memo.moves = (memo.moves || 0) + 1;
  if (memo.last == null || (memo.moves >= NOD_EVERY && now - memo.last >= NOD_GAP_MS)) {
    memo.moves = 0;
    memo.last = now;
    return true;
  }
  return false;
}

const nodMemo = new WeakMap(); // per Dammie op het scherm

export function nod(target) {
  const face = target?.classList?.contains('dammie-face') ? target : target?.querySelector?.('.dammie-face');
  if (!face || reduced()) return;
  if (!nodMemo.has(face)) nodMemo.set(face, {});
  if (!nodDue(nodMemo.get(face))) return;
  face.classList.remove('nod');
  void face.offsetWidth;
  face.classList.add('nod');
  setTimeout(() => face.classList.remove('nod'), 600);
}

// Knipperen: één rustige lus voor alle Dammies op het scherm.
let blinking = false;
export function startBlinking() {
  if (blinking || typeof document === 'undefined') return;
  blinking = true;
  const next = () => setTimeout(blink, 2500 + Math.random() * 3500);
  function blink() {
    if (!reduced()) {
      for (const f of document.querySelectorAll('.dammie-face')) {
        const mood = f.dataset.mood || 'happy';
        if (mood !== 'happy' && mood !== 'surprised' && mood !== 'think') continue;
        f.classList.add('blink');
        setTimeout(() => f.classList.remove('blink'), 160);
      }
    }
    next();
  }
  next();
}
