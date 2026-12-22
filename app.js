// Browsers keep files for 10 minutes on GitHub Pages. index.html loads this file as app.js?v=<version>, and the same
// version goes on everything below, so nobody gets a mix of old and new files. tools/stamp.py updates the version.
const V = new URL(import.meta.url).search;
const [{ makeIndex, rank, makeEmbedder }, { MAX_IDEA, shareLink, ideaFromLink, shareImage }, { loadSpace, regionSpots, weighted, makeCamera, facing }, { SECTORS, sectorOf, sectorLabel }] =
  await Promise.all(['search', 'share', 'space', 'sectors'].map(name => import(`./${name}.js${V}`)));
const $ = i => document.getElementById(i), FILM = new URLSearchParams(location.search).has('film');
if (FILM) document.body.classList.add('film');
const cv = $('c'), g = cv.getContext('2d'), DPR = FILM ? 2 : Math.min(2, devicePixelRatio || 1);
const REGIONS = [['Healthcare', -.69, -.39], ['Biotech', -.9, -.08], ['Insurance', -.42, -.53], ['Robots and space', -.53, .55], ['Climate', -.64, .22], ['AI models', -.12, .7], ['Dev tools', .25, .62],
  ['Video', .7, .53], ['Social and games', .78, .25], ['Education', .95, .05], ['Hiring', .67, -.19], ['Food', .56, -.5], ['Marketplaces', .33, -.33], ['Payments', .19, -.68], ['Accounting', -.1, -.28], ['Legal', -.25, .0], ['Sales', .36, -.05], ['Factories', -.27, .36]];
const EX = ['AI video editor', 'Tinder for dogs', 'AI receptionist for dentists', 'umbrella sharing app'];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - (1 - clamp(x)) ** 3;
let W, H, C = [], ix, embed, yearStats = {}, sectorStats = SECTORS.map(() => ({})), space = null, spots = [], PX, PY, PN;
// The whole picture is a function of S, so a film can step it frame by frame.
const S = { x: 0, y: 0, z: 1, intro: 1, year: null, match: 0, labels: 1, result: null, sector: null, d: 0, low: 0, cam: { yaw: .6, pitch: -.25, zoom: 1, t: [0, 0, 0] } };
const lerp = (a, b, e) => a + (b - a) * e;   // S.d: 0 is the flat map, 1 is 3D

function size() { W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; cv.width = W * DPR; cv.height = H * DPR; }
const tall = () => H > W;
const view = () => tall() ? { cx: W / 2, cy: H * (FILM ? .6 : .56), k: FILM ? W / 1.72 : Math.min(W / 1.62, H / 2.75) } : { cx: W / 2 + (W > 800 ? 190 : 0), cy: H / 2, k: Math.min((W - (W > 800 ? 400 : 0)) / 2.15, H / 1.75) };
const flip = (x, y) => tall() ? [y, x] : [x, y];
function project(x, y, V = view()) { const [a, b] = flip(x, y); return [V.cx + (a - S.x) * V.k * S.z, V.cy + (b - S.y) * V.k * S.z]; }
const camera = (V = view()) => makeCamera(S.cam, V.cx, V.cy + S.low * H * .27, V.k * (tall() ? 1.02 : .9));
// Screen position and nearness (1 = middle distance) of every company, for drawing and for taps.
function place(V) {
  const cam = S.d > 0 ? camera(V) : null;
  for (let i = 0; i < C.length; i++) {
    let x = 0, y = 0, n = 1; if (S.d < 1) [x, y] = project(C[i].x, C[i].y, V);
    if (cam) { const p = cam(space[3 * i], space[3 * i + 1], space[3 * i + 2]); x = lerp(x, p[0], S.d); y = lerp(y, p[1], S.d); n = lerp(1, p[2], S.d); }
    PX[i] = x; PY[i] = y; PN[i] = n;
  }
}

// A faint globe around the dots, brighter at the front, so 3D reads as 3D even when nothing is moving.
const RINGS = [-.8, -.4, 0, .4, .8].map(y => t => [Math.cos(t) * Math.sqrt(1 - y * y), y, Math.sin(t) * Math.sqrt(1 - y * y)])
  .concat([0, 1, 2, 3].map(k => t => [Math.cos(t) * Math.cos(k * Math.PI / 4), Math.sin(t), Math.cos(t) * Math.sin(k * Math.PI / 4)]));
function globe(V, R = 1.14, N = 48) {
  const cam = camera(V); g.strokeStyle = '#fff'; g.lineWidth = 1.2;
  for (const ring of RINGS) {
    let a = cam(...ring(0).map(v => v * R));
    for (let i = 1; i <= N; i++) { const b = cam(...ring(i / N * 2 * Math.PI).map(v => v * R)); g.globalAlpha = S.d * S.intro * clamp((b[2] - .7) * .55, .05, .42); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); a = b; }
  }
  g.globalAlpha = 1;
}
function draw() {
  const V = view(), r0 = clamp(Math.min(W, H) / 290, 1.3, 2.4) * Math.sqrt(lerp(S.z, S.cam.zoom, S.d)), yr = S.year, hit = new Map();
  if (S.result && S.match > 0) S.result.top.slice(0, S.rows || 5).forEach((m, k) => hit.set(m.i, clamp(S.match * 2.2 - k * .25)));
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#1631e0'; g.fillRect(0, 0, W, H);
  place(V); if (S.d > 0) globe(V);
  const dim = S.result ? 1 - .55 * clamp(S.match * 2) : 1;
  for (const pass of [0, 1]) for (let i = 0; i < C.length; i++) {
    const c = C[i], h = hit.get(i); if ((h !== undefined) !== !!pass) continue;
    let x = PX[i], y = PY[i], r = r0 * PN[i] ** 1.5, al = .86 * dim, col = FILM ? '#fff' : SECTORS[c.k].color; const off = S.sector !== null && c.k !== S.sector; const deep = clamp(PN[i] ** 3.2 * .75, .16, 1);
    if (S.intro < 1) { const e = ease(S.intro * 1.7 - c.r * .7), a = c.r * 97, R = Math.max(W, H) * (.75 + c.r2 * .4); x += Math.cos(a) * R * (1 - e); y += Math.sin(a) * R * (1 - e); }
    if (yr !== null) { const age = yr - (c.t + c.r * .22); if (age < 0 || off) continue; col = '#fff'; const p = 1 - clamp(age / .3); r *= 1 + p * 1.9; al = c.a ? 1 : .7; if (c.a) { col = '#ffe600'; r *= 1.3; } }
    if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue;
    if (off) { al *= .13; r *= .75; }
    if (S.d > 0) al *= lerp(1, S.sector !== null && !off ? Math.max(.6, deep) : deep, S.d);
    if (h !== undefined) { r = r0 * PN[i] * (1 + 2.1 * ease(h)); al = 1; col = h > 0 ? '#ffe600' : '#fff'; }
    g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  const close = S.d > .5 ? S.cam.zoom * 1.6 : S.z;
  if (close > 5 && yr === null) {                 // close up, dots get their names where there is room
    const fs = FILM ? 19 : 14, used = []; g.font = `700 ${fs}px IT`; g.textAlign = 'left'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#1631e0';
    const order = [...hit.keys()], rest = []; for (let i = C.length - 1; i >= 0; i--) if (!hit.has(i) && (S.sector === null || C[i].k === S.sector)) rest.push(i);
    if (S.d > .5) rest.sort((a, b) => PN[b] - PN[a]); order.push(...rest);
    for (const i of order) {
      const x = PX[i], y = PY[i]; if (S.d > .5 && PN[i] < .95) break; if (x < 4 || y < 0 || x > W - 40 || y > H) continue;
      const h = hit.has(i), b = [x + r0 * (h ? 3.4 : 1.8), y - fs / 2, g.measureText(C[i].n).width, fs]; if (b[0] + b[2] > W - 6 || (S.quiet || []).some(([a, z]) => y > a && y < z)) continue;
      if (used.some(u => b[0] < u[0] + u[2] + 10 && u[0] < b[0] + b[2] + 10 && b[1] < u[1] + u[3] + 9 && u[1] < b[1] + b[3] + 9)) continue;
      used.push(b); g.globalAlpha = clamp((close - 5) / 1.5) * (h || !hit.size ? 1 : .55); g.fillStyle = h ? '#ffe600' : '#fff'; g.strokeText(C[i].n, b[0], y + fs * .35); g.fillText(C[i].n, b[0], y + fs * .35);
    }
    g.globalAlpha = 1;
  } else if (S.labels > 0 && yr === null) {
    g.font = `700 ${clamp(W / 34, 13, 19)}px IT`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#1631e0'; g.fillStyle = '#fff';
    g.globalAlpha = S.labels * (S.result && S.match > 0 ? .75 : 1) * (S.sector === null ? 1 : .5);
    const base = g.globalAlpha, fs = clamp(W / 34, 13, 19), cam = S.d > 0 ? camera(V) : null, used = [];
    const names = REGIONS.map(([t, a, b], i) => { let [x, y] = project(a, b, V), n = 1; if (cam) { const p = cam(...spots[i].slice(1)); x = lerp(x, p[0], S.d); y = lerp(y, p[1], S.d); n = lerp(1, p[2], S.d); } return [t, x, y, n]; }).sort((a, b) => b[3] - a[3]);
    for (const [t, x, y, n] of names) {
      const w = g.measureText(t).width / 2 + 5; if (x < 20 || x > W - 20) continue;
      if (S.d > .5) { if (used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < fs + 3)) continue; used.push([x, y, w]); g.globalAlpha = base * clamp((n - .72) * 2.6, .12, 1); }
      g.strokeText(t, x, y); g.fillText(t, x, y);
    }
    g.globalAlpha = 1;
  }
  if (S.result && S.match > 0) {
    let [qx, qy] = project(S.result.x, S.result.y, V); if (S.d > 0) { const p = camera(V)(...S.result.s); qx = lerp(qx, p[0], S.d); qy = lerp(qy, p[1], S.d); } const e = ease(S.match * 1.6);
    g.strokeStyle = '#ffe600'; g.lineWidth = 2.5;
    S.result.top.slice(0, S.rows || 5).forEach((m, k) => { const p = ease(S.match * 2.2 - k * .25 - .1), x = PX[m.i], y = PY[m.i]; g.beginPath(); g.moveTo(qx, qy); g.lineTo(qx + (x - qx) * p, qy + (y - qy) * p); g.stroke(); });
    g.fillStyle = '#ffe600'; const s = 11 * e; g.fillRect(qx - s, qy - s, 2 * s, 2 * s); g.fillStyle = '#070d3d'; g.fillRect(qx - s * .45, qy - s * .45, s * .9, s * .9);
  }
  if (S.tip !== undefined && C[S.tip]) { const x = PX[S.tip], y = PY[S.tip]; g.strokeStyle = '#ffe600'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r0 + 6, 0, 7); g.stroke(); }
}
function row(c, full) {
  const a = document.createElement('a'); a.className = 'r'; a.href = 'https://www.ycombinator.com/companies/' + encodeURIComponent(c.u); a.target = '_blank'; a.rel = 'noopener';
  for (const [t, s] of [['b', c.p], ['span', c.n + (c.s === 'Active' ? '' : ' · ' + c.s.toLowerCase())], ['span', c.b]]) { const e = document.createElement(t); e.textContent = s; a.append(e); }
  if (!FILM) {
    const dot = document.createElement('i'); dot.style.background = SECTORS[c.k].color; dot.title = SECTORS[c.k].name; a.children[1].prepend(dot);
    if (full) { const e = document.createElement('span'); e.className = 'sec'; e.textContent = sectorLabel(c.g); a.append(e); }
  }
  return a;
}
function shareBar(r) {
  // The image is drawn now, because phones only open the share sheet straight after a tap.
  const bar = document.createElement('div'), link = shareLink(r.q); let file; bar.className = 'share';
  const button = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => fn(b); bar.append(b); return b; };
  const say = (b, text) => { const old = b.dataset.label ??= b.textContent; b.textContent = text; clearTimeout(b.timer); b.timer = setTimeout(() => { b.textContent = old; }, 1800); };
  const save = b => { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9999); say(b, 'Saved'); };
  const img = button('Save image', save); img.disabled = true;
  button('Copy link', async b => { try { await navigator.clipboard.writeText(link); say(b, 'Copied'); } catch { say(b, 'Copy failed'); } });
  shareImage(r, C).then(f => {
    file = f; img.disabled = false;
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) {
      img.textContent = 'Share';
      img.onclick = async () => { try { await navigator.share({ files: [f], text: `"${r.q}": ${r.verdict}. Check your idea: ${link}` }); } catch (e) { if (e.name !== 'AbortError') save(img); } };
    }
  }).catch(e => { console.error(e); img.remove(); });
  return bar;
}
let shown = '';
function panel(r, n = 5, open = 1) {           // open 0..1 reveals rows one at a time
  const k = r ? Math.round(clamp(open) * n) : -1, key = r ? r.q + k : ''; if (key === shown) return; shown = key;
  $('res').replaceChildren(); if (!r) return;
  const v = document.createElement('div'); v.className = 'v'; v.textContent = r.verdict; $('res').append(v, ...r.top.slice(0, k).map(m => row(C[m.i])));
  if (!FILM) $('res').append(shareBar(r));
}
function years() {
  const on = S.year !== null, y = Math.min(2026, Math.floor(on ? S.year : 0)), st = (S.sector === null ? yearStats : sectorStats[S.sector])[y];
  $('big').textContent = on ? y : ''; $('pct').replaceChildren();
  if (on && st) { const i = document.createElement('i'); const few = st[0] < 20;   // a percentage of a handful of companies would mislead
    i.textContent = few ? `${st[1]} of ${st[0]}` : Math.round(st[1] / st[0] * 100) + '%'; $('pct').append(i, ' mention AI'); }
}
async function find(q) {
  embed ??= await makeEmbedder();
  const r = rank(ix, q, await embed(q));
  let w = 0, x = 0, y = 0; for (const m of r.top.slice(0, 3)) { const a = m.score ** 6; w += a; x += a * C[m.i].x; y += a * C[m.i].y; }
  r.x = x / w; r.y = y / w;
  if (space) { const near = r.top.slice(0, 3); r.s = weighted(space, near.map(m => m.i), near.map(m => m.score ** 6)); }
  return r;
}
async function load() {
  size();
  const [c, v] = await Promise.all([fetch('data/companies.json' + V).then(r => r.json()), fetch('data/vectors.bin' + V).then(r => r.arrayBuffer()), document.fonts.load('700 16px IT')]);
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  C = c.map(o => ({ ...o, r: rnd(), r2: rnd(), k: sectorOf(o.g) })); ix = makeIndex(C, new Int8Array(v)); PX = new Float32Array(C.length); PY = new Float32Array(C.length); PN = new Float32Array(C.length);
  if (!FILM) try { space = await loadSpace(C, V); spots = regionSpots(REGIONS, C, space); S.d = 1; } catch (e) { console.error(e); }
  for (const o of C) { const y = Math.floor(o.t); for (const all of [yearStats, sectorStats[o.k]]) { const k = all[y] ??= [0, 0]; k[0]++; k[1] += o.a; } }
}
const cache = {};
export const demo = window.demo = {
  // Film contract: `await demo.prepare(opts)` once, then `demo.frame(state)` for every frame.
  ready: load().then(() => { if (!FILM) live(); }),
  async prepare({ queries = [] } = {}) { await this.ready; for (const q of queries) cache[q] = await find(q); return Object.fromEntries(Object.entries(cache).map(([q, r]) => [q, { verdict: r.verdict, x: r.x, y: r.y, top: r.top.map(m => ({ ...C[m.i], score: m.score })) }])); },
  frame(st) {
    const r = cache[st.query] || null;
    Object.assign(S, { x: 0, y: 0, z: 1, intro: 1, year: null, match: 0, labels: 1, quiet: null }, st, { result: st.match > 0 ? r : null });
    if (r && st.follow) { const [a, b] = flip(r.x, r.y); S.x = a * st.follow; S.y = b * st.follow; }
    $('f').style.visibility = st.search === false ? 'hidden' : 'visible'; $('q').value = (st.typed || '') + (st.caret ? '|' : '');
    S.rows = st.rows || 3; panel(st.match > 0 ? r : null, S.rows, st.open ?? 1); years(); draw();
  }, stats: () => ({ total: C.length, years: yearStats })
};

function live() {
  let anim = 0, playing = 0, rest = 0, last = 0; const cam = S.cam;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // A slow turn is what makes the depth visible. It swings around a search result, and waits while someone is dragging.
  const turnBy = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; if (still || S.d < 1 || t < rest || pts.size || S.tip !== undefined) return false; cam.yaw += dt * (S.result ? .11 * Math.cos((t - rest) / 1900) : .12); return true; };
  const idle = t => { if (S.d < 1 || still) { anim = 0; return; } if (turnBy(t)) draw(); anim = requestAnimationFrame(idle); };
  const tick = fn => { cancelAnimationFrame(anim); const t0 = performance.now(), f = t => { const more = fn((t - t0) / 1000, t) !== false; draw(); anim = requestAnimationFrame(more ? f : idle); }; anim = requestAnimationFrame(f); };
  const pts = new Map(); let moved = 0, gap = 0;
  tick((t, now) => { S.intro = still ? 1 : clamp(t / 1.8); turnBy(now); return S.intro < 1; });
  addEventListener('resize', () => { size(); draw(); });
  for (const e of EX) { const b = document.createElement('button'); b.textContent = e; b.onclick = () => { $('q').value = e; go(e); }; $('ex').append(b); }
  // Legend: tap a sector to show only that one, tap it again for all.
  const keys = SECTORS.map((s, k) => {
    const b = document.createElement('button'), dot = document.createElement('i'), n = document.createElement('span'); dot.style.background = s.color; n.textContent = C.filter(c => c.k === k).length.toLocaleString('en');
    b.append(dot, s.name, n); b.onclick = () => pickSector(S.sector === k ? null : k); $('key').append(b); return b;
  });
  const pickSector = k => { S.sector = k; keys.forEach((b, i) => { b.setAttribute('aria-pressed', i === k); b.classList.toggle('off', k !== null && i !== k); }); if (S.tip !== undefined) { S.tip = undefined; shown = ''; $('res').replaceChildren(); panel(S.result); } years(); draw(); };
  let turn = 0;
  async function go(q) {
    q = q.trim(); if (!q) return; const me = ++turn; playing = 0; S.year = null; years(); $('play').textContent = 'Play the years';
    if (!embed) $('msg').textContent = 'Loading the search model, about 38 MB the first time…';
    try { const r = await find(q); if (me !== turn) return; $('msg').textContent = ''; S.intro = 1; S.result = r; S.tip = undefined; $('ex').hidden = innerWidth < 800 || innerHeight < 760; panel(r); const [a, b] = flip(r.x, r.y), f = { x: S.x, y: S.y, z: S.z, low: S.low, ...cam }, to = r.s && facing(r.s, cam.yaw);
      tick(t => { const e = still ? 1 : ease(t / .9); S.x = f.x + (a * .6 - f.x) * e; S.y = f.y + (b * .6 - f.y) * e; S.z = f.z + (1.35 - f.z) * e;
        if (to) { cam.yaw = lerp(f.yaw, to.yaw - .3, e); cam.pitch = lerp(f.pitch, clamp(to.pitch, -1.2, 1.2) * .8, e); cam.zoom = lerp(f.zoom, 1.25, e); cam.t = f.t.map((v, k) => lerp(v, r.s[k] * .55, e)); S.low = lerp(f.low, tall() ? 1 : 0, e); }
        rest = performance.now(); S.match = still ? 1 : clamp(t / 1.1); return S.match < 1; });
    } catch (e) { console.error(e); embed = undefined; $('msg').textContent = 'The search model did not load here. Try again, or open the page in Chrome or Safari.'; }
  }
  $('q').maxLength = MAX_IDEA;
  const fromLink = () => { const q = ideaFromLink(); if (q) { $('q').value = q; go(q); } };
  addEventListener('hashchange', fromLink); fromLink();
  $('f').onsubmit = e => { e.preventDefault(); go($('q').value); };
  const home = () => { Object.assign(cam, { zoom: 1, t: [0, 0, 0], pitch: -.25 }); S.low = 0; rest = 0; };
  const mode = $('mode'), modeName = () => { mode.textContent = S.d > .5 ? 'Flat map' : '3D map'; $('hint').hidden = S.d <= .5; };
  if (space) { mode.hidden = false; modeName(); }
  mode.onclick = () => {
    const from = S.d, to = from > .5 ? 0 : 1; if (playing) { playing = 0; S.year = null; years(); $('play').textContent = 'Play the years'; }
    S.intro = 1; if (S.result) S.match = 1; else { Object.assign(S, { x: 0, y: 0, z: 1 }); home(); }
    tick(t => { S.d = still ? to : lerp(from, to, 1 - (1 - clamp(t / 1.1)) ** 3); if (t >= 1.1) S.d = to; modeName(); return S.d !== to; });
    mode.textContent = to ? 'Flat map' : '3D map';
  };
  $('play').onclick = () => {
    if (playing) { playing = 0; S.year = null; years(); $('play').textContent = 'Play the years'; tick(() => false); return; }
    playing = 1; turn++; S.intro = 1; S.result = null; S.tip = undefined; $('q').value = ''; $('ex').hidden = false; panel(null); Object.assign(S, { x: 0, y: 0, z: 1 }); home(); $('play').textContent = 'Back to the full map';
    tick((t, now) => { if (!playing) return false; turnBy(now); S.year = Math.min(2027, 2005 + t * 1.6); years(); return S.year < 2027; });
  };
  const zoom = (k, x, y) => { if (S.d > .5) { cam.zoom = clamp(cam.zoom * k, .6, 7); return; } const V = view(), K = V.k * S.z, mx = (x - V.cx) / K + S.x, my = (y - V.cy) / K + S.y; S.z = clamp(S.z * k, .7, 14); const K2 = V.k * S.z; S.x = mx - (x - V.cx) / K2; S.y = my - (y - V.cy) / K2; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; gap = 0; };
  cv.onpointermove = e => {
    const p = pts.get(e.pointerId); if (!p) return; const K = view().k * S.z / pts.size, dx = e.clientX - p[0], dy = e.clientY - p[1];
    moved += Math.abs(dx) + Math.abs(dy); if (S.d > .5) { const f = .006 / pts.size / Math.max(1, cam.zoom * .7); cam.yaw -= dx * f; cam.pitch = clamp(cam.pitch + dy * f, -1.5, 1.5); } else { S.x -= dx / K; S.y -= dy / K; } pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; }
    if (!playing) draw();
  };
  cv.onpointerup = cv.onpointercancel = e => {
    pts.delete(e.pointerId); gap = 0; rest = performance.now() + 3000; if (moved > 8 || pts.size) return;
    let best = 22, at; C.forEach((c, i) => { if ((S.year !== null && c.t > S.year) || (S.sector !== null && c.k !== S.sector)) return; const d = Math.hypot(PX[i] - e.clientX, PY[i] - e.clientY) / (S.d > .5 ? PN[i] ** 2 : 1); if (d < best) { best = d; at = i; } });
    S.tip = at; if (at !== undefined) { shown = ''; $('res').replaceChildren(row(C[at], true)); } draw();
  };
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); rest = Math.max(rest, performance.now() + 1500); if (!playing) draw(); }, { passive: false });
}
