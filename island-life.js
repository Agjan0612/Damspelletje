// island-life.js — leven op het eiland: golven langs de kustlijn, haai, vissen, aapjes en krab.
// De plaatjes en de kustlijn (eiland/) komen uit tools/eiland. island.js zet dit onder het bord.
// Alles in bordmaat (1 = een vakje), gerekend op het scherm: x naar rechts, y naar beneden, midden van het bord = 0,0.
const COS = Math.cos(Math.PI / 6), TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k);

// Waar alles gebeurt, voor een liggend (l) en een staand (p) scherm.
const PLACES = {
  l: { crab: [-3.7, 2.3, 4.5], bay: [-6.95, 3.8, 1.15, .62], bigRest: .3, small: .66, low: 0,
    shark: [[-9.9, -3.5], [-8.7, -3.6], [-7.3, -3.25], [-6.45, -3.7], [-7.1, -4.3], [-7.95, -3.8], [-7.2, -3.25], [-6.4, -4], [-6.5, -5.2], [-6.8, -6.2]] },
  p: { crab: [-2, .1, 4.85], bay: [-4.7, 6.1, 1.6, .7], bigRest: .3, small: .66, low: 0,
    shark: [[6.7, -5.8], [5, -6], [2.6, -5.75], [.4, -6.3], [-1.6, -6.1], [-1.7, -5.6], [.2, -5.55], [2.2, -6], [4.4, -5.8], [7.6, -6.3]] },
};

const FRAG = `precision highp float;
uniform sampler2D F,M; uniform vec4 V; uniform vec2 R,B; uniform float T;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float n2(vec2 p){return n(p)*.65+n(p*2.3+7.)*.35;}
void over(inout vec4 a,vec3 c,float o){o=clamp(o,0.,1.);a=vec4(c*o+a.rgb*(1.-o),o+a.a*(1.-o));}
void main(){
  vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y), P=(px-V.xy)/V.z, uv=P/B+.5;
  vec4 q=texture2D(F,uv); float s=q.r*2.55-1.;
  float free=1.-texture2D(M,uv).r; vec4 o=vec4(0.);
  if(s>-.75&&free>.02){
    float wob=(n2(P*2.1+T*.06)-.5)*.16; s+=wob*smoothstep(-.1,.5,s)+(n(P*3.7)-.5)*.05;
    float k=fract(T/7.5+n(P*.33)*1.5);                               // elke plek van de kust op zijn eigen moment
    float A=.2+.2*n(P*.8+3.), r=k<.34?smoothstep(0.,1.,k/.34):1.-smoothstep(0.,1.,(k-.34)/.66);
    float f=.05-A*r;                                                 // zo ver staat het water nu op het strand
    float wet=k>.34?mix(1.,.5,(k-.34)/.66):.5;
    over(o,vec3(.62,.42,.2),.34*wet*smoothstep(-A-.07,-A+.05,s)*(1.-smoothstep(f-.01,f+.04,s)));
    over(o,vec3(.70,.96,.91),.62*smoothstep(f-.01,f+.05,s)*(1.-smoothstep(.02,.3,s)));
    float lace=smoothstep(.56,.74,n2(P*5.+vec2(0.,T*.1)));
    over(o,vec3(1.),.6*lace*smoothstep(f,f+.05,s)*(1.-smoothstep(f+.1,f+.42,s))*(.35+.65*r));
    float w=.035+.05*n(P*4.+1.)*(.4+r);
    over(o,vec3(1.),(.45+.55*max(r,1.-k*3.))*smoothstep(f-.015,f+.015,s)*(1.-smoothstep(f+w*.6,f+w*1.7,s)));
    float z=(k-.38)/.62, c=mix(1.15,.05,z);                          // de volgende golf komt eraan
    if(z>0.)over(o,vec3(1.),.75*smoothstep(0.,.5,z)*smoothstep(.3,.55,n2(P*1.7+9.)+.25*z)*smoothstep(c-.05,c,s)*(1.-smoothstep(c+.02,c+.1+.08*n(P*5.),s)));
  }
  if(s>.15&&free>.02){                                               // lichtlijntjes op het water
    vec2 p=P*1.5+vec2(n(P+T*.12),n(P+9.-T*.1))*1.3; float l=1.-abs(n(p+T*.05)*2.-1.);
    over(o,vec3(1.),(.13+.2*smoothstep(1.55,.9,s))*smoothstep(.9,1.,l)*smoothstep(.15,.6,s));
  }
  gl_FragColor=o*free;
}`;

const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

function createWaves(canvas) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  // Een iPad mag het tekenvlak afpakken (andere app open). Komt het terug: opnieuw beginnen.
  let on = null, data = null;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); on = null; });
  canvas.addEventListener('webglcontextrestored', () => { on = start(); if (data) on?.load(...data); });
  on = start(); if (!on) return null;
  return { load(...a) { data = a; on?.load(...a); }, draw(...a) { on?.draw(...a); } };

  function start() {
  const shader = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['F', 'M', 'V', 'R', 'B', 'T'].map((k) => [k, gl.getUniformLocation(p, k)]));
  const used = []; const tex = (unit, set) => { gl.deleteTexture(used[unit] || null); const t = used[unit] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); set(); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  return {
    load(field, w, h, mask) {
      tex(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, field)); tex(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, mask));
      gl.uniform1i(U.F, 0); gl.uniform1i(U.M, 1);
    },
    draw(L, T) { const d = canvas.width / L.w; gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform4f(U.V, L.cx * d, L.cy * d, L.u * d, 0); gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform2f(U.B, ...L.plate); gl.uniform1f(U.T, T); gl.drawArrays(gl.TRIANGLES, 0, 3); },
  };
  }
}

// `mode`: 'free' = om de beurt een dier (partij), 'treat' = alleen na treat() (lessen en puzzels),
// 'off' = alleen golven (een ouder zette de dieren uit).
export function createLife({ seaCanvas, underCanvas, canvas, isQuiet, calm }) {
  const top = canvas.getContext('2d'), under = underCanvas.getContext('2d'), waves = createWaves(seaCanvas), sets = {}, img = {};
  let ctx = top, L = null, S = null, id = 'l', T = 0, speed = 0, act = null, rest = 3, turn = 0, wish = null, mode = 'free', gift = false, quality = 2, slow = 0, tick = 0;
  const crab = { x: 0, f: 8, dir: 1 }, big = { at: 0, f: 13, k: .92 }, baby = { at: 0, f: 13, k: .66 }, shark = { on: false, trail: [] };
  const fish = Array.from({ length: 5 }, (_, i) => ({ a: i * 1.02 + (i % 2) * .25, r: .62 + .42 * ((i * 2) % 5) / 4, dy: (((i * 3) % 5) / 4 - .5) * .45, kind: i % 5 === 1 || i === 4 ? 1 : 0, tail: i, h: 0, size: .5 + .08 * ((i * 2) % 3), flee: 9, fx: 0, fy: 0 }));
  let swim = 0;

  const ready = Promise.all([...['krab', 'aap', 'aapje', 'vis-0', 'vis-1', 'haai'].map(async (n) => { img[n] = await loadImage(`eiland/${n}.webp`); }), ...['l', 'p'].map(async (v) => {
    const [d, mask, crown] = await Promise.all([fetch(`eiland/${v}.json`).then((r) => r.json()), loadImage(`eiland/${v}-masker.webp`), loadImage(`eiland/${v}-kruin.webp`)]);
    d.mask = mask; d.crown = crown; d.fine = refine(d); sets[v] = d;
  })]).then(() => {
    use(id); if (calm && L) still();
  });

  // kustlijn fijner maken (4x) zodat 256 stapjes per meting geen trapjes geven
  function refine({ w, h, d }) {
    const k = 4, W = (w - 1) * k + 1, H = (h - 1) * k + 1, out = new Uint8Array(Math.ceil(W / 4) * 4 * H), row = Math.ceil(W / 4) * 4;
    for (let y = 0; y < H; y++) for (let x = 0; x < row; x++) { const X = Math.min(x, W - 1) / k, Y = y / k, i = Math.min(w - 2, X | 0), j = Math.min(h - 2, Y | 0), a = X - i, b = Y - j, q = j * w + i; const v = lerp(lerp(d[q], d[q + 1], a), lerp(d[q + w], d[q + w + 1], a), b) / 100; out[y * row + x] = clamp(Math.round((v + 1) * 100), 0, 255); }
    return { out, W: row, H };
  }
  const shoreAt = (x, y) => { if (!S) return 9; const [bw, bh] = S.size, i = clamp(Math.round((x / bw + .5) * (S.w - 1)), 0, S.w - 1), j = clamp(Math.round((y / bh + .5) * (S.h - 1)), 0, S.h - 1); return S.d[j * S.w + i] / 100; };

  function use(v) {
    id = v; if (!sets[v]) return; S = sets[v]; waves?.load(S.fine.out, S.fine.W, S.fine.H, S.mask); const P = PLACES[v];
    act = null; rest = Math.max(rest, 2); shark.on = false; swim = 0; crab.x = P.crab[0]; crab.f = 8; big.at = P.bigRest; baby.at = P.low; big.f = baby.f = 13; baby.k = P.small; for (const f of fish) f.x = undefined;
  }

  // --- wie doet wat. Elke beurt is een generator: yield = wacht op het volgende beeldje, dt komt terug
  function* walk(from, to, v) { for (let x = from; Math.abs(to - x) > .01;) { const dt = yield; const s = Math.sign(to - x) * Math.min(Math.abs(to - x), v * dt); x += s; crab.x = x; crab.dist = (crab.dist || 0) + s; crab.f = ((Math.floor(crab.dist * 9) % 8) + 8) % 8; } crab.f = 10; }
  function* pause(sec) { for (let t = 0; t < sec;) t += yield; }
  function* snip(n) { for (let i = 0; i < n; i++) { crab.f = 8; yield* pause(.12); crab.f = 9; yield* pause(.28); crab.f = 8; yield* pause(.08); crab.f = 10; yield* pause(.22); } }
  function* climb(m, to, v) { // zijkant -> rug naar ons -> klimmen -> weer opzij gaan hangen
    m.f = 12; yield* pause(.28);
    while (Math.abs(to - m.at) > .002) { const dt = yield; const d = Math.sign(to - m.at) * Math.min(Math.abs(to - m.at), v * dt / trunkLength()); m.at += d; m.dist = (m.dist || 0) + d * trunkLength(); m.f = ((Math.floor(m.dist * 22 / m.k) % 12) + 12) % 12; }
    m.f = 12; yield* pause(.28); m.f = 13;
  }
  function* wave(m, n) { for (let i = 0; i < n; i++) for (const f of [14, 15, 16, 15]) { m.f = f; yield* pause(.17); } m.f = 13; }
  function* both(...g) { for (const q of g) q.next(); let live = g; while (live.length) { const dt = yield; live = live.filter((q) => !q.next(dt).done); } }
  function* chain(...g) { for (const q of g) yield* q; }
  const ACTS = {
    krab: function* () { const [a, b] = PLACES[id].crab, to = Math.abs(crab.x - a) < Math.abs(crab.x - b) ? b : a, mid = lerp(crab.x, to, .45); yield* walk(crab.x, mid, .55); yield* pause(.5); yield* snip(3); yield* pause(.7); yield* walk(mid, to, .55); yield* pause(.4); yield* snip(2); },
    vissen: function* () { for (let t = 0; t < 14;) { const dt = yield; t += dt; swim = .62 * ease(clamp(t / 2)) * ease(clamp((14 - t) / 3)); } swim = 0; },
    haai: function* () {
      const P = PLACES[id].shark; shark.on = true; shark.trail = []; let k = 0; const at = (q) => { const i = Math.min(P.length - 2, q | 0), t = q - i, p = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; return [0, 1].map((c) => .5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t ** 3)); };
      while (k < P.length - 1) { const dt = yield; const [x, y] = at(k), [x2, y2] = at(Math.min(P.length - 1.001, k + .04)), dx = x2 - x, dy = (y2 - y) / COS, l = Math.hypot(dx, dy) || .01; k += Math.min(.1, .55 * dt * .04 / l); shark.x = x; shark.y = y; shark.h = Math.atan2(dy, dx); shark.t = (shark.t || 0) + dt; const e = shark.trail[0]; for (const q of shark.trail) q.t += dt; if (!e || Math.hypot(e.x - x, e.y - y) > .08) shark.trail.unshift({ x, y, h: shark.h, t: 0 }); while (shark.trail.length && shark.trail.at(-1).t > 3) shark.trail.pop(); }
      shark.on = false;
    },
    aapjes: function* () { const { bigRest: R, low } = PLACES[id]; yield* both(chain(climb(big, .96, .42), pause(1.4), climb(big, R, .42), pause(.5), wave(big, 3)), chain(pause(1.2), climb(baby, low + .2, .26), wave(baby, 2), pause(3), climb(baby, low, .26))); },
  };
  const ORDER = ['haai', 'krab', 'aapjes', 'vissen'];
  function begin(name) { act = ACTS[name](); act.name = name; act.next(); }

  // --- tekenen
  const trunkLength = () => { const p = S.palm; let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
  const onTrunk = (k) => { const p = S.palm, q = clamp(k) * (p.length - 1), i = Math.min(p.length - 2, q | 0); return [lerp(p[i][0], p[i + 1][0], q - i), lerp(p[i][1], p[i + 1][1], q - i)]; };
  function sprite(im, count, f, x, y, wide) { const w = im.width / count, h = wide * im.height / w; ctx.drawImage(im, f * w, 0, w, im.height, x - wide / 2, y - h / 2, wide, h); }
  /** een plaatje van boven, gedraaid in het vlak van de zee, met een kwispelende staart */
  function swimmer(im, x, y, h, wide, phase, amp, shadow) {
    const n = 24, sw = im.width / n, dw = wide / n, hh = wide * im.height / im.width;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, COS); ctx.rotate(h);
    if (shadow) { // zachte schaduw op de bodem: hoe verder weg, hoe dieper het water lijkt
      ctx.save(); ctx.rotate(-h); ctx.translate(shadow, shadow * 1.5); ctx.rotate(h); ctx.scale(wide * .46, wide * .19); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#04506e70'); g.addColorStop(.5, '#04506e48'); g.addColorStop(1, '#04506e00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill(); ctx.restore();
    }
    for (let i = 0; i < n; i++) { const b = 1 - (i + .5) / n, off = amp * wide * b * b * Math.sin(phase - b * 2.4) + .006 * Math.sin(T * 2.2 + i * .55 + x * 3); // plus een rimpeling van het water
      ctx.drawImage(im, i * sw, 0, sw, im.height, -wide / 2 + i * dw, off - hh / 2, dw * 1.06, hh); }
    ctx.restore();
  }
  function drawShark() {
    if (!shark.on || shark.x === undefined) return; const { x, y, h, t = 0 } = shark, c = Math.cos(h), s = Math.sin(h) * COS;
    ctx = under; swimmer(img.haai, x, y + .1, h, 2.25, t * 3.4, .08, .24); ctx = top;
    // V-spoor
    ctx.strokeStyle = '#fff'; ctx.lineCap = 'butt'; for (const sd of [-1, 1]) for (let i = 1; i < shark.trail.length; i++) { const [p, q] = [shark.trail[i - 1], shark.trail[i]], o = (e) => [e.x - Math.sin(e.h) * sd * (.06 + e.t * .15), e.y + Math.cos(e.h) * COS * sd * (.06 + e.t * .15)]; ctx.globalAlpha = .55 * (1 - q.t / 3); ctx.lineWidth = .035; ctx.beginPath(); ctx.moveTo(...o(p)); ctx.lineTo(...o(q)); ctx.stroke(); }
    // vin: rechtop op het water (omhoog telt op het scherm half)
    const g = (a, z) => [x + c * a * .95, y + s * a * .95 - z * .3]; ctx.globalAlpha = .4; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y, .07 + .19 * Math.abs(c), .05 + .15 * Math.abs(Math.sin(h)), 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(...g(.21, 0)); ctx.quadraticCurveTo(...g(.09, .5), ...g(-.2, .74)); ctx.quadraticCurveTo(...g(-.1, .32), ...g(-.19, 0)); ctx.closePath(); ctx.fillStyle = '#6f9cb8'; ctx.strokeStyle = '#6f9cb8'; ctx.lineWidth = .055; ctx.stroke(); ctx.fill(); ctx.strokeStyle = '#b4d3e4'; ctx.lineWidth = .025; ctx.beginPath(); ctx.moveTo(...g(.2, .08)); ctx.quadraticCurveTo(...g(.08, .5), ...g(-.19, .73)); ctx.stroke();
  }
  function moveFish(dt, real) {
    const [bx, by, rx, ry] = PLACES[id].bay;
    for (const f of fish) {
      f.a += swim * dt * (1.05 - .1 * f.r); f.flee += real; const k = f.flee < .45 ? 1 - (1 - f.flee / .45) ** 3 : 1 - ease(clamp((f.flee - .9) / 2.6));
      const x = bx + Math.cos(f.a) * rx * f.r + f.fx * k + .03 * Math.sin(T * .7 + f.tail), y = by + Math.sin(f.a) * ry * f.r + f.dy * .5 + f.fy * k * COS;
      if (f.x === undefined) f.h = Math.atan2(Math.cos(f.a) * ry / COS, -Math.sin(f.a) * rx); else { const dx = x - f.x, dy = (y - f.y) / COS, v = Math.hypot(dx, dy) / Math.max(real, .001); if (v > .12) { const d = Math.atan2(Math.sin(Math.atan2(dy, dx) - f.h), Math.cos(Math.atan2(dy, dx) - f.h)); f.h += d * clamp(real * (v > 1 ? 14 : 5)); } f.v = lerp(f.v || 0, v, clamp(real * 6)); }
      f.x = x; f.y = y; f.ph = (f.ph || f.tail) + dt * 2.2 + real * Math.min(18, (f.v || 0) * 11);
    }
  }
  function draw() {
    for (const [c, k] of [[underCanvas, under], [canvas, top]]) { const d = c.width / L.w; k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, c.width, c.height); k.setTransform(L.u * d, 0, 0, L.u * d, L.cx * d, L.cy * d); }
    ctx = under; for (const f of [...fish].sort((a, b) => a.y - b.y)) if (f.x !== undefined) swimmer(img[`vis-${f.kind}`], f.x, f.y, f.h, f.size * 1.5, f.ph, .1, .2);
    ctx = top;
    drawShark(); ctx.globalAlpha = 1;
    sprite(img.krab, 11, crab.f, crab.x, PLACES[id].crab[2] - .1, 1.25);
    // plaatje: 9 naast elkaar, 2 rijen; de stam loopt op .2 links van het midden. Het kleintje hangt aan de andere kant.
    for (const [m, im, flip] of [[baby, img.aapje, -1], [big, img.aap, 1]]) { const [x, y] = onTrunk(m.at), k = m.k, w = im.width / 9, h = im.height / 2; ctx.save(); ctx.translate(x, y); ctx.scale(flip * k, k); ctx.drawImage(im, m.f % 9 * w, (m.f / 9 | 0) * h, w, h, .2 - 1.9 * w / h / 2, -.468 - .95, 1.9 * w / h, 1.9); ctx.restore(); }
    const [a, b, c, e] = S.kruin; ctx.drawImage(S.crown, a, b, c - a, e - b);
  }
  function still() { swim = 0; moveFish(0, 0); draw(); waves?.draw(L, 2.6); }

  // Hapert het (oude iPad)? Dan eerst grovere en minder golfbeeldjes, daarna staan de golven stil.
  function watchSpeed(real) {
    slow = lerp(slow, real, .02);
    if (quality > 0 && tick > 150 && slow > (quality === 2 ? .03 : .04)) { quality -= 1; tick = 0; slow = 0; sizeCanvases(); if (!quality) waves?.draw(L, T); }
  }
  function sizeCanvases() {
    const r = window.devicePixelRatio || 1;
    for (const [c, q] of [[canvas, Math.min(r, 2)], [underCanvas, Math.min(r, 1.5)], [seaCanvas, quality === 2 ? Math.min(r, 1.5) : 1]]) { c.width = Math.round(L.w * q); c.height = Math.round(L.h * q); }
  }
  return {
    ready, shoreAt,
    layout(l, v) { L = l; sizeCanvases(); if (v !== id || !S) use(v); if (S && img.krab) still(); },
    setMode(m) { mode = m; gift = false; wish = null; rest = 3; if (S) use(id); },
    /** een cadeautje na een goede oplossing: één dier komt langs */
    treat() { if (mode === 'treat' && !act) { gift = true; begin(ORDER[turn++ % ORDER.length]); } },
    frame(real) {
      if (!S || !L || !img.haai || !sets[id]) return; T += real; tick += 1; watchSpeed(real);
      speed += ((isQuiet() && !gift ? 0 : 1) - speed) * clamp(real * 4); const dt = real * (speed < .02 ? 0 : speed);
      if (act) { if (act.next(dt).done) { act = null; gift = false; rest = 4 + Math.random() * 3; } } else if (wish) { begin(wish); wish = null; } else if (mode === 'free' && (rest -= dt) < 0) begin(ORDER[turn++ % ORDER.length]);
      moveFish(dt, real); draw(); if (quality && tick % (quality === 2 ? 2 : 3) === 0) waves?.draw(L, T);
    },
    /** tik op het scherm: dichtbij de vissen schieten ze weg */
    tap(px, py) { if (!L) return false; const x = (px - L.cx) / L.u, y = (py - L.cy) / L.u; if (!fish.some((f) => Math.hypot(f.x - x, f.y - y) < .75)) return false; for (const f of fish) { if (f.flee < 1.2) continue; const a = Math.atan2(f.y - y, f.x - x) + (f.tail - 2) * .12, r = .55 + .15 * f.tail % .6; f.fx = Math.cos(a) * r; f.fy = Math.sin(a) * r; f.flee = 0; } return true; },
    /** alleen om in de browser te controleren */
    show(name) { if (!S || act?.name === name) return; act = null; shark.on = false; swim = 0; crab.f = 10; big.f = baby.f = 13; rest = 1; wish = name; },
    get busy() { return act?.name || null; },
    peek: () => ({ mode, quality, act: act?.name || null, speed, crab: crab.x, big: big.at, shark: shark.on ? [shark.x, shark.y] : null, fish: fish.map((f) => [f.x, f.y]) }),
  };
}
