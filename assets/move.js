/* Page cards: every internal link floods the screen with the next page's cloth and turns over a card.
   Opening: the letters of the name fall as scraps of cloth, can be thrown about, then get sewn into a line. */
(() => {
'use strict';
const ROOT = new URL('../', document.currentScript.src).pathname;
const root = document.documentElement, page = document.body.dataset.page;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls || ''; if (text) n.textContent = text; return n; };
const keep = (k, v) => { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch {} };

/* name, cloth, pattern in kantha.js, two threads that read on the ivory card */
const PAGES = {
  home: ['Home', '#FF5A1F', 0, '#A80F4A', '#FF5A1F'], work: ['Work', '#A80F4A', 0, '#A80F4A', '#FF5A1F'], fullstack: ['Full stack', '#220B22', 1, '#220B22', '#A80F4A'],
  haorgrix: ['HaorGrix', '#0B4552', 2, '#0B4552', '#FF5A1F'], education: ['Education', '#FFC22E', 3, '#A80F4A', '#1B4A33'], research: ['Research', '#F8B9CB', 4, '#220B22', '#C8102E'], contact: ['Contact', '#1B4A33', 7, '#A80F4A', '#FF8A1F'],
};
let leaving = false;
function go(name, x = innerWidth / 2, y = innerHeight / 2){
  const url = ROOT + (name === 'home' ? '' : name + '/'), K = window.Kantha;
  if (reduced || !K?.PAT || !PAGES[name]) { location.href = url; return; }
  if (leaving) return; leaving = true;
  const [title, cloth, pat, c1, c2] = PAGES[name], flood = el('div', 'flood'), card = el('div', 'slip'), front = el('div'), back = el('div', 'bk');
  flood.setAttribute('role', 'status'); flood.style.cssText = `--fc:${cloth};--x:${x}px;--y:${y}px;--s1:${c1}`;
  const cv = el('canvas'), cb = el('canvas'); cv.setAttribute('aria-hidden', 'true'); back.setAttribute('aria-hidden', 'true');
  front.append(el('b', '', title), cv, el('span', '', name === 'home' ? '~/' : '~/' + name)); back.append(cb); card.append(front, back); flood.append(card); document.body.append(flood);
  /* three rows of the page's own border, sewn while the card is in the air */
  const cols = [31, 29, 31, 33, 32, 31, 25, 31][pat], rows = 29, s = Math.floor((card.clientWidth - 52) / cols * 10) / 10, cells = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const v = K.PAT[pat](i, j % 10) && j % 10 < 9 ? K.PAT[pat](i, j % 10) : 0; if (v) cells.push([i, j, v]); }
  const a = K.size(cv, cols * s, rows * s), b = K.size(cb, cols * s, rows * s); [cv, cb].forEach(c => { c.style.width = cols * s + 'px'; c.style.height = rows * s + 'px'; });
  cb.style.margin = 'auto'; b.lineWidth = s * .34; [c1, c2].forEach((col, k) => { b.strokeStyle = col; b.beginPath(); cells.forEach(([i, j, v]) => { if (v === k + 1) { b.moveTo((cols - i - .5) * s, (j + .1) * s); b.lineTo((cols - i - .3) * s, (j + .95) * s); } }); b.stroke(); });
  const t0 = performance.now(); (function sew(t){ const p = K.clamp((t - t0 - 90) / 260), now = cells.filter(c => c[0] / cols * .7 + c[1] / rows * .3 <= p); a.clearRect(0, 0, cols * s, rows * s); K.crosses(a, now.filter(c => c[2] === 1), s, c1); K.crosses(a, now.filter(c => c[2] === 2), s, c2); if (p < 1) requestAnimationFrame(sew); })(t0);
  keep('arrive', '1'); setTimeout(() => location.href = url, 480);
}
window.Move = { go };
/* fetch the next page as soon as a finger or pointer touches its link */
const ready = new Set(); const warm = e => { const a = e.target.closest?.('a[href]'); if (!a || a.origin !== location.origin || a.target || ready.has(a.pathname)) return; ready.add(a.pathname); const n = el('link'); n.rel = 'prefetch'; n.href = a.pathname; document.head.append(n); };
addEventListener('pointerover', warm, { passive: true }); addEventListener('touchstart', warm, { passive: true });
document.addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || a.hash) return;
  const name = a.pathname.slice(ROOT.length).replace(/\//g, '') || 'home'; if (!PAGES[name] || name === page) return; e.preventDefault(); go(name, e.clientX || undefined, e.clientY || undefined); });
/* coming back with the browser's back button must not show an old card */
addEventListener('pageshow', e => { if (e.persisted) { leaving = false; document.querySelectorAll('.flood').forEach(n => n.remove()); keep('arrive'); } });
if (root.classList.contains('arrive')) setTimeout(() => root.classList.remove('arrive'), 900);

/* ================= opening ================= */
if (!root.classList.contains('intro')) return;
const cv = el('canvas', 'opening'), skip = el('button', 'skip-intro', 'Skip'); skip.type = 'button'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv, skip); window.introOn = true;
const c = cv.getContext('2d'), FONT = px => `900 ${px}px Anybody, sans-serif`, COL = [['#BFEFE2', '#220B22'], ['#220B22', '#FF5A1F'], ['#FFC22E', '#A80F4A'], ['#FFF4DA', '#A80F4A'], ['#0B4552', '#BFEFE2'], ['#1B4A33', '#F8B9CB'], ['#F8B9CB', '#A80F4A']];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = v => v * v * (3 - 2 * v);
let W, H, letters = [], raf = 0, over = false, phase = 'fall', t0 = 0, sewAt = innerWidth < 700 ? 1300 : 1900, held = null, mx = 0, my = 0;
const done = () => { if (over) return; over = true; keep('sewn', '1'); skip.remove(); root.classList.remove('intro'); cv.classList.add('off'); setTimeout(() => { cancelAnimationFrame(raf); cv.remove(); }, 480); removeEventListener('keydown', key); };
const key = e => { if (e.key === 'Escape') done(); };
skip.addEventListener('click', done); addEventListener('keydown', key);

function setup(){
  const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
  c.font = FONT(100); const word = [...'Soumita'], gap = 5, wide = word.map(l => c.measureText(l).width), total = wide.reduce((a, b) => a + b, 0) + gap * 6, px = Math.min(100 * W * .8 / total, H * .46), big = W < 700 ? 1.75 : 1; let x = (W - total * px / 100) / 2;
  letters = word.map((l, i) => { const f = px * big, o = document.createElement('canvas'), k = o.getContext('2d'); k.font = FONT(f); const m = k.measureText(l), up = m.actualBoundingBoxAscent, dn = m.actualBoundingBoxDescent, L = m.actualBoundingBoxLeft, w = L + m.actualBoundingBoxRight, h = up + dn, p = f * .035 + 2;
    o.width = (w + p * 2) * d; o.height = (h + p * 2) * d; k.scale(d, d); k.font = FONT(f); k.lineJoin = 'round'; k.strokeStyle = COL[i][1]; k.lineWidth = f * .06; k.setLineDash([f * .045, f * .03]); k.strokeText(l, p + L, p + up); k.setLineDash([]); k.fillStyle = COL[i][0]; k.fillText(l, p + L, p + up);
    /* woven grain, kept inside the letter */
    k.globalCompositeOperation = 'source-atop'; for (let n = 0; n < Math.max(w, h) + 8; n += 4) { k.fillStyle = 'rgba(255,255,255,.07)'; k.fillRect(n, 0, 1.5, h + 8); k.fillStyle = 'rgba(0,0,0,.07)'; k.fillRect(0, n, w + 8, 1.5); }
    const adv = wide[i] * px / 100, home = { x: x + (w / 2 - L) / big, y: H * .5 - h / 2 / big + px * .34 }; x += adv + gap * px / 100;
    const hw = w / 2, hh = h / 2, an = (Math.sin(i * 7.3 + 2) * .9), cx = clamp(W * (.1 + .8 * ((i * 3) % 7) / 6), hw, W - hw), cy = -h * .8 - i * H * .16, P = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([a, b]) => { const X = cx + a * Math.cos(an) - b * Math.sin(an), Y = cy + a * Math.sin(an) + b * Math.cos(an); return { x: X, y: Y, ox: X, oy: Y - 5 }; });
    return { o, w, h, p, P, home, big, sewn: 0 }; });
}
const mid = P => ({ x: (P[0].x + P[2].x) / 2, y: (P[0].y + P[2].y) / 2 });
/* push two boxes apart along the shallowest axis */
function part(A, B){
  let best = 1e9, nx = 0, ny = 0;
  for (const P of [A, B]) for (let i = 0; i < 2; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, ax = -(b.y - a.y) / l, ay = (b.x - a.x) / l; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const q of A) { const v = q.x * ax + q.y * ay; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const q of B) { const v = q.x * ax + q.y * ay; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    const o = Math.min(a1, b1) - Math.max(a0, b0); if (o <= 0) return; if (o < best) { best = o; nx = ax; ny = ay; } }
  const ca = mid(A), cb = mid(B); if ((cb.x - ca.x) * nx + (cb.y - ca.y) * ny < 0) { nx = -nx; ny = -ny; }
  /* the corners nearest the contact take most of the push, which makes the letters tip over */
  const shove = (P, s) => { const v = P.map(q => (q.x * nx + q.y * ny) * s), top = Math.max(...v), w = v.map(u => Math.max(.08, 1 - (top - u) / (best * 3 + 30))), sum = w.reduce((a, b) => a + b, 0); P.forEach((q, i) => { const k = best * .5 * s * w[i] / sum * 2.2; q.x -= nx * k; q.y -= ny * k; }); };
  shove(A, 1); shove(B, -1);
}
function physics(){
  for (const l of letters) for (const q of l.P) { const vx = (q.x - q.ox) * .992, vy = (q.y - q.oy) * .992; q.ox = q.x; q.oy = q.y; q.x += clamp(vx, -50, 50); q.y += clamp(vy, -50, 50) + H * .00135; }
  if (held) { const q = held.q, dx = (mx - q.x) * .3, dy = (my - q.y) * .3; q.x += dx; q.y += dy; }
  for (let n = 0; n < 8; n++) {
    for (const { P, w, h } of letters) for (const [a, b, len] of [[0, 1, w], [1, 2, h], [2, 3, w], [3, 0, h], [0, 2, Math.hypot(w, h)], [1, 3, Math.hypot(w, h)]]) { const p = P[a], q = P[b], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, k = (l - len) / l * .5; p.x += dx * k; p.y += dy * k; q.x -= dx * k; q.y -= dy * k; }
    for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) part(letters[i].P, letters[j].P);
    for (const l of letters) for (const q of l.P) { if (q.y > H) { q.y = H; q.ox += (q.x - q.ox) * .12; } if (q.x < 0) q.x = 0; if (q.x > W) q.x = W; }
  }
}
const pose = l => { const m = mid(l.P); return { ...m, a: Math.atan2(l.P[1].y - l.P[0].y, l.P[1].x - l.P[0].x) }; };
const stamp = (l, x, y, a, s) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.drawImage(l.o, -l.w / 2 - l.p, -l.h / 2 - l.p, l.w + l.p * 2, l.h + l.p * 2); c.restore(); };
function frame(t){
  if (over) return; raf = requestAnimationFrame(frame); t0 ||= t; const T = t - t0; c.fillStyle = '#FF5A1F'; c.fillRect(0, 0, W, H);
  if (phase === 'fall') { physics(); letters.forEach(l => { const p = pose(l); stamp(l, p.x, p.y, p.a, 1); }); if (!held && T > sewAt) { phase = 'sew'; t0 = t; letters.forEach(l => { const p = pose(l); p.a = Math.atan2(Math.sin(p.a), Math.cos(p.a)); l.from = p; }); } return; }
  /* the cloth grows behind the finished word at the size and place of the 3D cloth underneath */
  const say = document.querySelector('.say'), end = say && W < 700 && W < H ? Math.min(H * .73, say.offsetTop - 14) : 0, top = Math.max(86, end - H * .6); const wide = W > H, vh = H, q = ease(clamp((T - 1150) / 380)), cw = W * (wide ? .84 : .9), low = H < 600, ch = end ? end - top : vh * (low ? .46 : .6), cy = end ? (end + top) / 2 : vh * (.5 - (low ? .6 : .4) / 5.735); if (q > 0) { c.fillStyle = '#A80F4A'; c.fillRect(W / 2 - cw / 2, cy - ch / 2 * q, cw, ch * q); }
  const x0 = letters[0].home.x - letters[0].w / 2 / letters[0].big - 30, x1 = letters[6].home.x + letters[6].w / 2 / letters[6].big + 30, n = ease(clamp(T / 1050)), nx = x0 + (x1 - x0 + 90) * n, line = H * .5, wave = x => line + Math.sin((x - x0) / (x1 - x0) * Math.PI * 14) * H * .022;
  letters.forEach((l, i) => { const e = ease(clamp((T - i * 85) / 480)), f = l.from, lift = Math.sin(e * Math.PI) * -H * .05; stamp(l, f.x + (l.home.x - f.x) * e, f.y + (l.home.y - f.y) * e + lift, f.a * (1 - e), 1 + (1 / l.big - 1) * e); });
  c.strokeStyle = '#FFF4DA'; c.lineWidth = Math.max(3, W * .0032); c.lineCap = 'round'; c.setLineDash([W * .012, W * .009]); c.beginPath(); for (let x = x0; x <= Math.min(nx, x1); x += 5) x === x0 ? c.moveTo(x, wave(x)) : c.lineTo(x, wave(x)); c.stroke(); c.setLineDash([]);
  if (n < 1) { const y = wave(nx); c.save(); c.translate(nx, y); c.rotate(Math.atan2(wave(nx + 6) - y, 6) * .6); const s = Math.max(1, W / 1100); c.scale(s, s); c.fillStyle = '#220B22'; c.beginPath(); c.moveTo(-64, 0); c.quadraticCurveTo(-20, -7, 22, 0); c.quadraticCurveTo(-20, 7, -64, 0); c.fill(); c.fillStyle = '#FFC22E'; c.beginPath(); c.ellipse(-48, 0, 7, 1.8, 0, 0, 7); c.fill(); c.restore(); }
  if (T > 1600) done();
}
cv.addEventListener('pointerdown', e => { if (phase !== 'fall') return; mx = e.clientX; my = e.clientY; const l = letters.findLast(l => { const p = pose(l), dx = mx - p.x, dy = my - p.y, x = dx * Math.cos(p.a) + dy * Math.sin(p.a), y = dy * Math.cos(p.a) - dx * Math.sin(p.a); return Math.abs(x) < l.w / 2 && Math.abs(y) < l.h / 2; });
  if (!l) return done(); cv.setPointerCapture(e.pointerId); held = { q: l.P.reduce((a, b) => Math.hypot(a.x - mx, a.y - my) < Math.hypot(b.x - mx, b.y - my) ? a : b) }; });
cv.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
/* after a throw, leave a moment to watch it land */
const drop = () => { if (held) { held = null; sewAt = Math.max(sewAt, performance.now() - t0 + 1300); } }; cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
addEventListener('resize', () => { if (!over && Math.abs(innerWidth - W) > 40) done(); });
const sheet = document.querySelector('link[data-fonts]'), css = !sheet || sheet.media === 'all' ? Promise.resolve() : new Promise(r => sheet.addEventListener('load', r, { once: true }));
Promise.race([css.then(() => document.fonts.load(FONT(100), 'Soumita')), new Promise(r => setTimeout(r, 900))]).catch(() => {}).then(() => { if (over) return; setup(); raf = requestAnimationFrame(frame); });
})();
