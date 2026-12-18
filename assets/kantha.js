/* Shared engine: cross-stitched headings, the running thread, and one small module per page. No dependencies. */
(() => {
'use strict';
const ROOT = new URL('../', document.currentScript.src).pathname;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const page = document.body.dataset.page;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const dpr = () => Math.min(devicePixelRatio || 1, 2);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const shade = (h, k) => `rgb(${hex(h).map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))})`;
const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const small = innerWidth < 700, size = (cv, w, h, d = dpr()) => { cv.width = Math.round(w * d); cv.height = Math.round(h * d); const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.lineCap = 'round'; return c; };
const pinned = el => { const r = el.getBoundingClientRect(), s = r.height - innerHeight; return s > 0 ? clamp(-r.top / s) : 0; };
/* getPropertyValue on a custom property already resolves nested var() */
const colour = (n, el = document.body) => getComputedStyle(el).getPropertyValue(n).trim();
const TH1 = colour('--th1'), TH2 = colour('--th2'), INK = colour('--ink');

/* scroll: one rAF for everybody */
const jobs = []; let tick = false;
const run = () => { tick = false; jobs.forEach(f => f()); };
const ask = () => { if (!tick) { tick = true; requestAnimationFrame(run); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);

/* ---------- menu ---------- */
const menu = $('.menu');
menu?.addEventListener('click', () => { const o = document.body.classList.toggle('open'); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu'; });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('open')) { menu.click(); menu.focus(); } });

/* ---------- text to stitches ---------- */
const redo = []; /* headings to sew again if the font arrives late */
const ROW = 20, FONT = px => `850 ${px}px Anybody, sans-serif`;
const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function rasterWord(text, rows = ROW){
  const S = 6, fs = rows * S; probe.font = FONT(fs);
  const w = Math.ceil(probe.measureText(text).width / S) + 1, h = Math.ceil(rows * 1.08);
  probe.canvas.width = w * S; probe.canvas.height = h * S; probe.font = FONT(fs); probe.fillStyle = '#000'; probe.fillText(text, 0, rows * .82 * S);
  const d = probe.getImageData(0, 0, w * S, h * S).data, cells = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0;
    for (let j = 1; j < S; j += 2) for (let i = 1; i < S; i += 2) a += d[((y * S + j) * w * S + x * S + i) * 4 + 3];
    if (a / 9 > 120) cells.push([x, y]); }
  return { w, cells };
}
function layout(text, maxCols, rows = ROW){
  const words = text.split(/\s+/).map(t => rasterWord(t, rows)), space = Math.round(rows * .28), lines = [];
  const cols = Math.max(maxCols, ...words.map(w => w.w)); let cur = null;
  words.forEach(w => { if (!cur || cur.w + space + w.w > cols) lines.push(cur = { w: 0, items: [] }); const x = cur.w ? cur.w + space : 0; cur.items.push([x, w]); cur.w = x + w.w; });
  const lh = Math.round(rows * .98), cells = [];
  lines.forEach((l, i) => l.items.forEach(([x, w]) => w.cells.forEach(c => cells.push([c[0] + x, c[1] + i * lh, i]))));
  const top = Math.min(...cells.map(c => c[1])); cells.forEach(c => c[1] -= top);
  return { cells, cols: Math.max(...lines.map(l => l.w)), rows: Math.max(...cells.map(c => c[1])) + 1, lines: lines.length };
}
/* one cross: the second arm lies on top of the first, so it is lighter */
function crosses(c, list, s, col){
  c.lineWidth = s * .36; const a = s * .16, b = s * .84;
  c.strokeStyle = shade(col, -.2); c.beginPath(); for (const p of list) { c.moveTo(p[0] * s + a, p[1] * s + a); c.lineTo(p[0] * s + b, p[1] * s + b); } c.stroke();
  c.strokeStyle = col; c.beginPath(); for (const p of list) { c.moveTo(p[0] * s + b, p[1] * s + a); c.lineTo(p[0] * s + a, p[1] * s + b); } c.stroke();
}
function stitchHeading(el){
  const text = el.textContent.trim(); el.classList.add('stitched'); el.innerHTML = `<span class="sr">${text}</span><canvas aria-hidden="true"></canvas>`;
  const cv = $('canvas', el); let c, L, s, W = 0, prog = reduced ? 1 : 0, live = false, mx = -1e4, my = -1e4, start = 0;
  const build = () => { if (el.clientWidth === W) return; W = el.clientWidth;
    const cell = clamp(W / 168, 4.3, 8); L = layout(text, Math.floor(W / cell)); s = Math.min(cell, W / L.cols);
    L.cells.forEach(q => { q.o = q[0] / L.cols * .62 + q[2] / L.lines * .3 + noise(q[0], q[1]) * .08; q.k = 0; });
    const H = L.rows * s; el.style.height = H + 'px'; c = size(cv, W + 2, H + 2); cv.style.width = W + 2 + 'px'; cv.style.height = H + 2 + 'px'; draw(); };
  const draw = () => { c.clearRect(0, 0, W + 2, L.rows * s + 2); const calm = [], hot = [];
    for (const q of L.cells) if (q.o <= prog) (q.k > .02 ? hot : calm).push(q);
    crosses(c, calm, s, TH1);
    /* near the cursor each stitch twists and swaps thread */
    hot.forEach(q => { c.save(); c.translate((q[0] + .5) * s, (q[1] + .5) * s); c.rotate(q.k * 1.57); c.scale(1 + q.k * .45, 1 + q.k * .45); const r = s * .34; c.lineWidth = s * .36; c.strokeStyle = q.k > .35 ? TH2 : TH1;
      c.beginPath(); c.moveTo(-r, -r); c.lineTo(r, r); c.moveTo(r, -r); c.lineTo(-r, r); c.stroke(); c.restore(); }); };
  const loop = t => { let busy = false; if (prog < 1) { start ||= t; prog = clamp((t - start) / 1500); busy = true; }
    for (const q of L.cells) { const d = Math.hypot((q[0] + .5) * s - mx, (q[1] + .5) * s - my), want = clamp(1 - d / 80); q.k += (want - q.k) * .16; if (q.k > .02) busy = true; }
    draw(); if (busy) requestAnimationFrame(loop); else live = false; };
  const wake = () => { if (!live) { live = true; requestAnimationFrame(loop); } };
  build(); addEventListener('resize', build); redo.push(() => { W = 0; build(); });
  if (reduced) return;
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { wake(); o.disconnect(); } }).observe(el);
  if (fine) { el.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; wake(); }); el.addEventListener('pointerleave', () => { mx = my = -1e4; wake(); }); }
}

/* ---------- border patterns ---------- */
const mod = (a, n) => ((a % n) + n) % n;
const PAT = [
  (x, y) => { const d = Math.abs(mod(x, 10) - 5) + Math.abs(y - 4); return d === 4 ? 1 : d <= 1 ? 2 : 0; },
  (x, y) => { const z = Math.abs(mod(x, 14) - 7); return z === y || z === y - 1 ? 1 : z === y + 4 ? 2 : 0; },
  (x, y) => { const w = Math.round(2 + 1.8 * Math.sin(x / 2.6)); return y === w || y === w + 3 ? 1 : y === w + 5 ? 2 : 0; },
  (x, y) => { const a = Math.abs(mod(x, 8) - 4), b = Math.abs(y - 4); return (a === 0 && b < 4) || (b === 0 && a < 4) ? 1 : a === 2 && b === 2 ? 2 : 0; },
  (x, y) => { const k = mod(x + Math.abs(y - 4), 8); return k < 2 ? 1 : k === 4 ? 2 : 0; },
  (x, y) => { const q = noise(mod(Math.floor(x / 2), 40), Math.floor(y / 3)); return y % 3 === 2 ? 0 : q > .62 ? 1 : q > .5 ? 2 : 0; },
  (x, y) => { const a = mod(x, 12) - 6, b = y - 4, r = Math.hypot(a, b), p = Math.cos(Math.atan2(b, a) * 4); return r < 1.2 ? 2 : r < 2.6 + p * 1.7 ? 1 : 0; },
  (x, y) => +(['..11.11..', '.1111111.', '111...111', '11.222.11', '.1.222.1.', '11.222.11', '111...111', '.1111111.', '..11.11..'][y]?.[mod(x, 11)] || 0) || 0,
];
function band(cv, n, cols, s, phase = 0, upto = 1){
  const W = cv.clientWidth, rows = 9, c = cv._c || (cv._c = size(cv, W, rows * s)); c.clearRect(0, 0, W, rows * s);
  const N = Math.floor(W / s * upto), one = [], two = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < rows; y++) { const v = PAT[n](x + phase, y); if (v) (v === 1 ? one : two).push([x, y]); }
  crosses(c, one, s, cols[0]); crosses(c, two, s, cols[1]);
}

/* ---------- the running thread ---------- */
function thread(){
  const main = $('main'); if (!main || innerWidth < 700) return;
  const svgNS = 'http://www.w3.org/2000/svg', make = () => { const s = document.createElementNS(svgNS, 'svg'); s.setAttribute('aria-hidden', 'true'); return s; };
  const faint = make(), win = document.createElement('div'), yarn = make(), needle = make(); faint.setAttribute('class', 'thread'); win.className = 'thread thread-win'; needle.setAttribute('class', 'thread thread-needle'); win.append(yarn); main.prepend(faint, win, needle);
  needle.setAttribute('width', 76); needle.setAttribute('height', 16); needle.setAttribute('viewBox', '-60 -8 76 16'); needle.innerHTML = `<path d="M-58 0 Q-20 -6 14 0 Q-20 6 -58 0Z" fill="${INK}"/><ellipse cx="-44" cy="0" rx="7" ry="1.6" fill="${TH2}"/>`;
  let table = [], H = 0;
  const build = () => { const W = main.clientWidth, secs = $$(':scope > section', main).filter(s => !s.hasAttribute('data-nothread')); if (!secs.length) { needle.remove(); return; }
    const base = main.getBoundingClientRect().top, inset = Math.max(16, W * .018); let side = 1, d = '', px, py; table = [];
    secs.forEach((s, i) => { const r = s.getBoundingClientRect(), t = r.top - base + (i ? 70 : 110), b = r.bottom - base - 40, x = side > 0 ? W - inset : inset;
      d += i ? ` C${px} ${py + 110} ${x} ${t - 110} ${x} ${t}` : `M${x} ${t}`; d += ` L${x} ${b}`;
      if (i) for (let n = 1; n < 24; n++) { const u = n / 24, v = 1 - u; table.push([v ** 3 * py + 3 * v * v * u * (py + 110) + 3 * v * u * u * (t - 110) + u ** 3 * t, (v ** 3 + 3 * v * v * u) * px + (3 * v * u * u + u ** 3) * x]); }
      table.push([t, x], [b, x]); px = x; py = b; side *= -1; });
    H = main.clientHeight; [faint, yarn].forEach(s => { s.setAttribute('width', W); s.setAttribute('height', H); }); win.style.width = W + 'px'; win.style.height = H + 'px';
    faint.innerHTML = `<path d="${d}" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="2"/>`; yarn.innerHTML = `<path d="${d}" fill="none" stroke="${TH2}" stroke-width="4" stroke-linecap="round" stroke-dasharray="17 12"/>`;
    if (reduced) needle.remove(); else move(); };
  const move = () => { if (!table.length) return; const y = clamp(innerHeight * .62 - main.getBoundingClientRect().top, table[0][0], table.at(-1)[0]); let a = 0, b = table.length - 1; while (b - a > 1) { const m = (a + b) >> 1; table[m][0] < y ? a = m : b = m; }
    const [ay, ax] = table[a], [by, bx] = table[b], x = ax + (bx - ax) * clamp((y - ay) / (by - ay || 1)); win.style.transform = `translate3d(0,${y - H}px,0)`; yarn.style.transform = `translate3d(0,${H - y}px,0)`;
    needle.style.transform = `translate3d(${x}px,${y}px,0) rotate(${Math.atan2(by - ay, bx - ax)}rad)`; };
  let h = 0; new ResizeObserver(() => { if (main.clientHeight !== h) { h = main.clientHeight; build(); } }).observe(main);
  if (!reduced) jobs.push(move);
}

/* ================= pages ================= */
const pages = {
home(){
  /* quilt: each patch carries its own border */
  $$('.patch').forEach((p, i) => { const cv = $('canvas', p); const go = () => { cv._c = null; cv.style.width = p.clientWidth - 40 + 'px'; cv.style.height = '63px'; band(cv, i, [colour('--p1', p), colour('--p2', p)], 7); }; go(); addEventListener('resize', go); });

  /* portrait: sewn from the photo in fourteen threads; the cursor opens a window onto the real picture */
  const box = $('.portrait'), cv = $('canvas', box), img = new Image(); img.src = ROOT + 'assets/img/me.jpg';
  const T = ['#1B0E14', '#3A2020', '#5E3527', '#8A4B33', '#B56E4A', '#D49A6A', '#EBC79B', '#F6E6BD', '#FFC22E', '#C9A25A', '#A80F4A', '#D9344B', '#FF5A1F', '#4D5230'], RGB = T.map(hex);
  img.decode().then(() => { const C = 78, R = 96, o = document.createElement('canvas'); o.width = C; o.height = R; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high';
    const src = [165, 165, 660, 660 * R / C]; x.drawImage(img, ...src, 0, 0, C, R); const d = x.getImageData(0, 0, C, R).data, by = T.map(() => []);
    for (let i = 0; i < C * R; i++) { let b = 0, bd = 1e9; RGB.forEach((t, k) => { const q = (t[0] - d[i * 4]) ** 2 * .3 + (t[1] - d[i * 4 + 1]) ** 2 * .59 + (t[2] - d[i * 4 + 2]) ** 2 * .18; if (q < bd) { bd = q; b = k; } }); by[b].push([i % C, Math.floor(i / C)]); }
    let sew, W, H, c;
    const build = () => { W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; c = size(cv, W, H); sew = document.createElement('canvas'); const s = W / C, k = size(sew, W, H);
      by.forEach((l, n) => { k.fillStyle = shade(T[n], -.34); l.forEach(([a, b]) => k.fillRect(a * s, b * s, s + .6, s + .6)); }); by.forEach((l, n) => crosses(k, l, s, T[n])); paint(); };
    let lx = .5, ly = .38, r = 0, want = 0, tx = .5, ty = .38, live = false;
    const paint = () => { c.drawImage(sew, 0, 0, W, H); if (r < 1) return; c.save(); c.beginPath(); c.arc(lx * W, ly * H, r, 0, 7); c.clip(); c.drawImage(img, ...src, 0, 0, W, H); c.restore();
      c.strokeStyle = '#FFC22E'; c.lineWidth = 4; c.setLineDash([13, 9]); c.beginPath(); c.arc(lx * W, ly * H, r, 0, 7); c.stroke(); c.setLineDash([]); };
    const loop = () => { r += (want - r) * .13; lx += (tx - lx) * .2; ly += (ty - ly) * .2; paint(); if (Math.abs(want - r) > .4 || Math.hypot(tx - lx, ty - ly) > .002) requestAnimationFrame(loop); else live = false; };
    const wake = () => { if (!live) { live = true; requestAnimationFrame(loop); } };
    box.addEventListener('pointermove', e => { const q = box.getBoundingClientRect(); tx = (e.clientX - q.left) / q.width; ty = (e.clientY - q.top) / q.height; want = W * .27; wake(); });
    box.addEventListener('pointerleave', () => { want = 0; wake(); });
    build(); addEventListener('resize', build);
  }).catch(() => { box.innerHTML = '<img src="' + ROOT + 'assets/img/me.jpg" alt="" style="width:100%;height:100%;object-fit:cover">'; });
},
work(){
  const li = $$('.case-steps li'), im = $$('.screen-view img'), view = $('.screen-view');
  const go = () => { let n = 0; li.forEach((l, i) => { if (l.getBoundingClientRect().top < innerHeight * .55) n = i; });
    li.forEach((l, i) => l.classList.toggle('on', i === n)); const pic = +li[n].dataset.shot; im.forEach((m, i) => m.classList.toggle('on', i === pic));
    if (!reduced) { const r = li[n].getBoundingClientRect(), k = clamp((innerHeight * .55 - r.top) / r.height), m = im[pic], extra = Math.min(m.offsetHeight - view.offsetHeight, view.offsetHeight * 2.4); if (extra > 0) m.style.transform = `translateY(${-k * extra}px)`; } };
  jobs.push(go);
  /* a hundred stitches each: the sewn ones are mine */
  $$('.shares canvas').forEach(cv => { const n = +cv.dataset.n; let done = reduced ? 100 : 0;
    const draw = () => { const W = cv.clientWidth, c = size(cv, W, W), a = [], b = []; for (let i = 0; i < 100; i++) (i < Math.min(n, done) ? a : b).push([i % 10, 9 - Math.floor(i / 10)]);
      c.fillStyle = INK; c.globalAlpha = .4; b.forEach(([x, y]) => { c.beginPath(); c.arc((x + .5) * W / 10, (y + .5) * W / 10, W / 130, 0, 7); c.fill(); }); c.globalAlpha = 1; crosses(c, a, W / 10, TH1); };
    draw(); addEventListener('resize', draw); if (!reduced) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); (function f(){ done += 2; draw(); if (done < n) requestAnimationFrame(f); })(); }, { threshold: .4 }).observe(cv); });
},
fullstack(){
  const sec = $('.seam'), pin = $('.seam-pin'), track = $('.seam-track'), tools = $$('.tool'), svgNS = 'http://www.w3.org/2000/svg'; $('svg', track).remove();
  const line = document.createElement('div'), win = document.createElement('div'), yarn = document.createElementNS(svgNS, 'svg'), needle = document.createElementNS(svgNS, 'svg');
  line.className = 'seam-line'; win.className = 'seam-win'; needle.setAttribute('class', 'seam-needle'); win.append(yarn); [line, win, needle].forEach(n => { n.setAttribute('aria-hidden', 'true'); track.before(n); });
  needle.setAttribute('width', 150); needle.setAttribute('height', 30); needle.setAttribute('viewBox', '-122 -15 150 30'); needle.innerHTML = '<path d="M-120 0 Q-30 -13 26 0 Q-30 13 -120 0Z" fill="#FFF4DA"/><ellipse cx="-92" cy="0" rx="15" ry="3.2" fill="#220B22"/>';
  let total, table = [];
  const build = () => { const H = pin.clientHeight, mid = H / 2, amp = clamp(H * .11, 55, 100), step = innerWidth < 700 ? 290 : 390, x0 = innerWidth * .62; table = [];
    let d = `M-60 ${mid + amp}`, px = -60, py = mid + amp; tools.forEach((t, i) => { const x = x0 + i * step, y = t.classList.contains('t') ? mid - amp : mid + amp, m = (px + x) / 2; t.style.left = x + 'px'; d += ` C${m} ${py} ${m} ${y} ${x} ${y}`;
      for (let n = i ? 1 : 0; n <= 40; n++) { const u = n / 40, v = 1 - u; table.push([v ** 3 * px + 3 * v * u * m + u ** 3 * x, (v ** 3 + 3 * v * v * u) * py + (3 * v * u * u + u ** 3) * y]); } px = x; py = y; });
    total = px - x0; yarn.setAttribute('width', px + 20); yarn.setAttribute('height', H);
    yarn.innerHTML = `<path d="${d}" fill="none" stroke="#FFC22E" stroke-width="9" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#C98A00" stroke-width="9" stroke-dasharray="2 9" opacity=".6"/>`; move(); };
  const move = () => { const k = pinned(sec), x0 = innerWidth * .62, x = x0 + k * total, slide = `translate3d(${-k * total}px,0,0)`; track.style.transform = yarn.style.transform = slide;
    let a = 0, b = table.length - 1; while (b - a > 1) { const m = (a + b) >> 1; table[m][0] < x ? a = m : b = m; } const [ax, ay] = table[a], [bx, by] = table[b], y = ay + (by - ay) * clamp((x - ax) / (bx - ax || 1));
    needle.style.transform = `translate3d(${x0}px,${y}px,0) rotate(${Math.atan2(by - ay, bx - ax)}rad)`; };
  if (reduced) { const box = document.createElement('div'); box.className = 'wrap sec stack'; tools.forEach(t => { t.className = ''; box.append(t); }); sec.replaceChildren(box); } else { build(); addEventListener('resize', build); jobs.push(move); }
  /* letters widen as the cursor passes */
  const ls = $('.langs'); $$('li', ls).forEach(l => { const t = l.textContent; l.innerHTML = `<span class="sr">${t}</span>` + [...t].map(ch => `<span aria-hidden="true">${ch === ' ' ? '&nbsp;' : ch}</span>`).join(''); });
  const sp = $$('.langs span[aria-hidden]'), last = []; let X = 0, Y = 0, wait = false;
  const widen = () => { wait = false; const rs = sp.map(s => s.getBoundingClientRect()); sp.forEach((s, i) => { const r = rs[i], k = clamp(1 - Math.hypot((X - r.left - r.width / 2) / 260, (Y - r.top - r.height / 2) / 100)).toFixed(2); if (k !== last[i]) s.style.setProperty('--k', last[i] = k); }); }, near = (x, y) => { X = x; Y = y; if (!wait) { wait = true; requestAnimationFrame(widen); } };
  if (reduced) return;
  if (fine) { ls.addEventListener('pointermove', e => near(e.clientX, e.clientY)); ls.addEventListener('pointerleave', () => near(-1e4, 0)); } else $$('li', ls).forEach((l, n) => $$('span[aria-hidden]', l).forEach((s, i) => s.style.setProperty('--k', clamp(1 - Math.abs(i - n % 5) / 3).toFixed(2))));
},
haorgrix(){
  /* kantha's rippled quilting: rows of running stitch that move like water and raise the name */
  const box = $('.haor'), cv = $('canvas', box); let c, W, H, st = [], gap = 15, drops = [];
  const build = () => { W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; c = size(cv, W, H, small ? Math.min(dpr(), 1.5) : dpr()); const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'), two = W < 700; let fs = 100; x.font = FONT(fs);
    const parts = two ? ['Haor', 'Grix'] : ['HaorGrix']; fs = Math.min(100 * W * .9 / Math.max(...parts.map(p => x.measureText(p).width)), H * .6); x.font = FONT(fs); x.textAlign = 'center'; x.textBaseline = 'middle';
    parts.forEach((p, i) => x.fillText(p, W / 2, H * (two ? .34 : .46) + i * fs * .86)); const d = x.getImageData(0, 0, W, H).data; st = []; gap = two ? 11 : 15; const dy = two ? 8 : 10;
    for (let r = 0, y = 8; y < H + 10; y += dy, r++) for (let X = (r % 2) * gap / 2 - gap; X < W + gap; X += gap) { const i = (clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(X + gap * .3), 0, W - 1)) * 4 + 3; st.push([X, y, d[i] > 100, r]); }
    frame(0); };
  const frame = t => { const now = performance.now(); drops = drops.filter(q => now - q.t < 2600); c.clearRect(0, 0, W, H); const L = gap * .62;
    const off = (x, y, r) => { let v = Math.sin(x * .009 + t * .0009 + r * .32) * 4 + Math.sin(x * .021 - t * .0006) * 2; for (const q of drops) { const age = (now - q.t) / 1000, e = Math.hypot(x - q.x, (y - q.y) * 1.5) - age * 260; if (Math.abs(e) < 90) v += Math.cos(e / 18) * 13 * (1 - Math.abs(e) / 90) * (1 - age / 2.6); } return v; };
    [false, true].forEach(on => { c.strokeStyle = on ? TH1 : '#2C7482'; c.lineWidth = on ? 4.6 : 2; c.beginPath(); const lift = on ? -3 : 0; for (const s of st) { if (s[2] !== on) continue; c.moveTo(s[0], s[1] + lift + off(s[0], s[1], s[3])); c.lineTo(s[0] + L, s[1] + lift + off(s[0] + L, s[1], s[3])); } c.stroke(); }); };
  /* EduGrix: each repair is a tear that gets sewn shut as it scrolls into view; hovering pulls it open again */
  $$('.mend').forEach((m, n) => {
    const sv = $('svg', m), N = 22, top = [], bot = [];
    for (let i = 0; i <= N; i++) { const e = Math.sin(Math.PI * i / N), j = (noise(i, n + 2) - .5) * 9 * e, x = i * 300 / N; top.push([x, 30 + j, e]); bot.push([x, 30 + j + (noise(n + 5, i) - .5) * 3 * e, e]); }
    sv.setAttribute('viewBox', '0 0 300 60'); sv.innerHTML = '<path class="gap"/><path class="sew"/>';
    const gp = $('.gap', sv), sw = $('.sew', sv); let v = reduced ? 1 : 0, hot = false, busy = false;
    const paint = () => { const o = (1 - v) * 22 + 1.2, a = top.map(p => `${p[0]} ${p[1] - o * p[2]}`), b = bot.map(p => `${p[0]} ${p[1] + o * p[2]}`).reverse(); gp.setAttribute('d', 'M' + a.concat(b).join('L') + 'Z');
      let d = ''; for (let i = 1; i < N && i / N <= v * 1.08; i++) { const [x, y, e] = top[i], r = o * e + 7; d += `M${x - 4} ${y - r}L${x + 4} ${y + r}M${x + 4} ${y - r}L${x - 4} ${y + r}`; } sw.setAttribute('d', d); };
    const step = () => { const want = hot ? .45 : clamp((innerHeight * .96 - m.getBoundingClientRect().top) / (innerHeight * .42)); v += (want - v) * .16; paint(); if (Math.abs(want - v) > .004) requestAnimationFrame(step); else busy = false; };
    const go = () => { if (!busy && !reduced) { busy = true; requestAnimationFrame(step); } };
    paint(); jobs.push(go);
    if (fine) { m.addEventListener('pointerenter', () => { hot = true; go(); }); m.addEventListener('pointerleave', () => { hot = false; go(); }); }
  });
  build(); document.body.classList.add('ready'); addEventListener('resize', build); if (reduced) return;
  let on = true; new IntersectionObserver(([e]) => on = e.isIntersecting).observe(box); let odd = false; (function loop(t){ requestAnimationFrame(loop); if (small && (odd = !odd)) return; if (on) frame(t || 0); })(0);
  let last = 0; const drop = (x, y) => { drops.push({ x, y, t: performance.now() }); if (drops.length > 7) drops.shift(); };
  box.addEventListener('pointermove', e => { const n = performance.now(); if (n - last < 240) return; last = n; const r = box.getBoundingClientRect(); drop(e.clientX - r.left, e.clientY - r.top); });
  setTimeout(() => drop(W * .5, H * .46), 700);
  $$('.pondx').forEach(p => p.addEventListener('pointerenter', e => { const r = p.getBoundingClientRect(); p.style.setProperty('--mx', e.clientX - r.left + 'px'); p.style.setProperty('--my', e.clientY - r.top + 'px'); }));
},
education(){
  const paint = o => o.cv._busy || band(o.cv, o.i, [TH1, TH2], 7, Math.floor(o.ph), o.up);
  /* hovered bands keep sewing sideways */
  const spin = o => { if (reduced || o.go) return; o.go = true; (function f(){ if (!o.hot) { o.go = false; return; } if (!o.cv._busy) { o.ph += .22; o.cv._phase = Math.floor(o.ph); paint(o); } requestAnimationFrame(f); })(); };
  const all = $$('.band canvas').map((cv, i) => { const o = { cv, i, up: 0, ph: 0, hot: false, go: false }, row = cv.closest('.band');
    row.addEventListener('pointerenter', () => { o.hot = true; spin(o); }); row.addEventListener('pointerleave', () => o.hot = false); addEventListener('resize', () => { cv._c = null; paint(o); }); return o; });
  jobs.push(() => all.forEach(o => { const r = o.cv.getBoundingClientRect(), k = reduced ? 1 : clamp((innerHeight * .96 - r.top) / (innerHeight * .42)); if (k > o.up) { o.up = k; paint(o); } }));
},
research(){
  const cv = $('#toy'), out = $('.hit'), note = $('#toyNote'); let W, H, c, ask = null, mode = 'community', hit = new Map(), t0 = 0, hov = -1, live = false, last = 3;
  const N = []; [[.24, .28], [.73, .24], [.28, .74], [.75, .72]].forEach(([cx, cy], g) => { for (let i = 0; i < 7; i++) { const a = i * 1.047 + g, r = i ? .15 : 0; N.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 1.12, g }); } });
  const E = []; for (let g = 0; g < 4; g++) for (let i = 1; i < 7; i++) { E.push([g * 7, g * 7 + i]); E.push([g * 7 + i, g * 7 + (i % 6) + 1]); }
  [[0, 7], [7, 21], [14, 21], [0, 14], [3, 17], [10, 25]].forEach(e => E.push(e));
  const adj = N.map((_, i) => E.filter(e => e.includes(i)).map(e => e[0] === i ? e[1] : e[0]));
  const NOTE = { community: 'GraphRAG summarises whole communities, so one bad fact can colour its whole cluster.', local: 'LightRAG looks at a fact and its neighbours, so the damage stays close.', hops: 'HippoRAG 2 walks across many links, so a bad fact can travel between clusters.' };
  const poison = i => { const depth = new Map([[i, 0]]), q = [i]; while (q.length) { const n = q.shift(), d = depth.get(n); adj[n].forEach(m => { if (depth.has(m)) return; const ok = mode === 'community' ? N[m].g === N[i].g : mode === 'local' ? d < 1 : d < 3 && noise(n, m) > .28; if (ok) { depth.set(m, d + 1); q.push(m); } }); } hit = depth; t0 = performance.now(); out.textContent = `${depth.size} of ${N.length}`; wake(); answer(1100); };
  const P = n => [n.x * W, n.y * H];
  /* a question walks a fixed path of knots; one false knot on it spoils the answer */
  const Q = [{ path: [2, 0, 7, 9], good: 'Tea.', bad: 'Coconuts.' }, { path: [0, 3, 17, 14], good: 'The Surma.', bad: 'The Nile.' }, { path: [24, 21, 14], good: 'A quilt sewn with a running stitch.', bad: 'A kind of boat.' }], box = $('.ans'); let soon = 0;
  const answer = ms => { clearTimeout(soon); if (!ask) return; soon = setTimeout(() => { const n = ask.path.filter(i => hit.has(i)).length; box.classList.toggle('bad', !!n); box.innerHTML = `<p>Answer</p><b>${n ? ask.bad : ask.good}</b><p>${ask.path.length} knots used, ${n} of them false.${n ? ' It sounds just as sure.' : ''}</p>`; }, reduced ? 0 : ms); };
  $$('[data-q]').forEach(b => b.addEventListener('click', () => { ask = Q[b.dataset.q]; $$('[data-q]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); answer(0); }));
  const draw = () => { const T = reduced ? 99 : (performance.now() - t0) / 330; c.clearRect(0, 0, W, H); const at = i => hit.has(i) ? clamp(T - hit.get(i)) : 0;
    E.forEach(([a, b]) => { const A = P(N[a]), B = P(N[b]), bad = Math.min(at(a), at(b)); c.setLineDash([10, 7]); c.lineWidth = 2.6; c.strokeStyle = INK; c.globalAlpha = .55; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); c.globalAlpha = 1;
      if (bad > 0) { const f = hit.get(a) <= hit.get(b) ? [A, B] : [B, A]; c.strokeStyle = TH2; c.lineWidth = 4.5; c.beginPath(); c.moveTo(...f[0]); c.lineTo(f[0][0] + (f[1][0] - f[0][0]) * bad, f[0][1] + (f[1][1] - f[0][1]) * bad); c.stroke(); } }); c.setLineDash([]);
    if (ask) { c.strokeStyle = '#B86E00'; c.lineWidth = 11; c.lineJoin = 'round'; c.beginPath(); ask.path.forEach((n, i) => c[i ? 'lineTo' : 'moveTo'](...P(N[n]))); c.stroke(); c.strokeStyle = '#FFC22E'; c.lineWidth = 7; c.stroke(); }
    N.forEach((n, i) => { const [x, y] = P(n), k = at(i), r = (i % 7 ? 8 : 12) + (i === hov ? 5 : 0) + Math.sin(k * 3.14) * 6; c.fillStyle = '#F8B9CB'; c.beginPath(); c.arc(x, y, r + 5, 0, 7); c.fill(); c.lineWidth = r * .55; c.strokeStyle = k > .5 ? TH2 : INK; c.beginPath(); c.moveTo(x - r * .6, y - r * .6); c.lineTo(x + r * .6, y + r * .6); c.moveTo(x + r * .6, y - r * .6); c.lineTo(x - r * .6, y + r * .6); c.stroke(); }); };
  const wake = () => { if (live) return; live = true; (function f(){ draw(); if (performance.now() - t0 < 3000) requestAnimationFrame(f); else live = false; })(); };
  const build = () => { W = cv.clientWidth; H = cv.clientHeight; c = size(cv, W, H); draw(); }; build(); addEventListener('resize', build);
  const find = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = -1, d = 34; N.forEach((n, i) => { const q = Math.hypot(n.x * W - x, n.y * H - y); if (q < d) { d = q; b = i; } }); return b; };
  cv.addEventListener('pointermove', e => { const h = find(e); if (h !== hov) { hov = h; draw(); } }); cv.addEventListener('pointerleave', () => { hov = -1; draw(); });
  cv.addEventListener('click', e => { const i = find(e); if (i >= 0) poison(last = i); });
  $$('.modes [data-m]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.m; $$('.modes [data-m]').forEach(x => x.setAttribute('aria-pressed', x === b)); note.textContent = NOTE[mode]; poison(last); }));
  $('#poison').addEventListener('click', () => poison(last = Math.floor(Math.random() * N.length)));
  $('#unpick').addEventListener('click', () => { hit = new Map(); out.textContent = `0 of ${N.length}`; draw(); answer(0); });
},
contact(){
  three().then(() => tag(ROOT + 'assets/garden.js')).catch(() => { const b = $('#waterBtn'); if (b) b.hidden = true; });
  $('[data-copy]').addEventListener('click', e => { const b = e.currentTarget, t = b.textContent; navigator.clipboard?.writeText(b.dataset.copy).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = t, 1600); }); });
  const form = $('#cform'), send = $('[type=submit]', form), said = $('.sent', form), label = send.textContent;
  const mail = d => `mailto:soumitapaul344@gmail.com?subject=${encodeURIComponent('Project: ' + d.get('need'))}&body=${encodeURIComponent(`Hi Soumita,\n\n${d.get('msg')}\n\n${d.get('name')}\n${d.get('email')}`)}`;
  form.addEventListener('submit', async e => {
    e.preventDefault(); const d = new FormData(form), key = form.dataset.key;
    if (!key) { location.href = mail(d); return; }
    if (send.disabled) return;
    const out = new FormData(); Object.entries({ access_key: key, subject: 'Project: ' + d.get('need'), name: d.get('name'), email: d.get('email'), need: d.get('need'), message: d.get('msg') }).forEach(([a, b]) => out.append(a, b)); if (d.get('botcheck')) out.append('botcheck', 'true');
    send.disabled = true; send.textContent = 'Sending'; said.textContent = '';
    let ok = false; const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000);
    try { const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: out, headers: { Accept: 'application/json' }, signal: stop.signal }); ok = r.ok && (await r.json()).success === true; } catch {}
    clearTimeout(late); send.disabled = false; send.textContent = label;
    if (ok) { form.reset(); form.dispatchEvent(new Event('input', { bubbles: true })); said.textContent = 'Sent. Thank you, I will reply by email.'; }
    else { const a = document.createElement('a'); a.href = mail(d); a.textContent = 'Send it from your email app'; said.replaceChildren('Could not send. Your message is still here. ', a); }
  });
}};

const start = () => { $$('[data-stitch]').forEach(stitchHeading); pages[page]?.(); thread(); run(); window.Kantha = { small, three, ROOT, PAT, size, layout, crosses, pinned, clamp, reduced, noise }; dispatchEvent(new Event('kantha')); };
/* the 3D library is large, so it is fetched only after the page itself is drawn */
const tag = src => new Promise((ok, no) => { const n = document.createElement('script'); n.src = src; n.onload = ok; n.onerror = no; document.head.append(n); });
const idle = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1200 }) : setTimeout(r, 300)); let lib;
function three(){ return lib ||= idle().then(() => tag(ROOT + 'assets/three.min.js')); }

/* start at once if the font is slow, then sew the headings again when it arrives */
const sheet = $('link[data-fonts]'), css = !sheet || sheet.media === 'all' ? Promise.resolve() : new Promise(r => { sheet.addEventListener('load', r, { once: true }); sheet.addEventListener('error', r, { once: true }); });
const font = css.then(() => Promise.all([document.fonts.load('850 40px Anybody', 'Soumita'), page === 'home' && document.fonts.load('600 52px "Martian Mono"', 'const')])).catch(() => {});
let begun = false; const begin = () => { if (!begun) { begun = true; start(); } };
setTimeout(() => { if (!begun) { begin(); font.then(() => { redo.forEach(f => f()); dispatchEvent(new Event('font-late')); }); } }, 900); font.then(begin);
})();
