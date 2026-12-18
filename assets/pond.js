/* Live lily pond with guppies */
(() => {
'use strict';
const cv = document.getElementById('pond');
if (!cv) return;
const ctx = cv.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = 0, H = 0, cx = 0, cy = 0, rx = 0, ry = 0, wrx = 0, wry = 0, dpr = 1, base = null;
let seed = 3; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const inWater = (x, y, m = 0) => ((x - cx) / (wrx - m)) ** 2 + ((y - cy) / (wry - m)) ** 2 < 1;

/* ---------- static bowl + pebbles (pre-rendered) ---------- */
function renderBase(){
  base = document.createElement('canvas'); base.width = W * dpr; base.height = H * dpr;
  const b = base.getContext('2d'); b.scale(dpr, dpr); seed = 3;
  // shadow
  b.fillStyle = 'rgba(0,0,0,.18)'; b.beginPath(); b.ellipse(cx + 8, cy + ry * .12 + 10, rx * 1.01, ry * 1.02, 0, 0, 6.283); b.fill();
  // outer bowl body
  b.fillStyle = '#8f8270'; b.beginPath(); b.ellipse(cx, cy + ry * .08, rx, ry, 0, 0, 6.283); b.fill();
  b.fillStyle = '#a89b86'; b.beginPath(); b.ellipse(cx, cy, rx, ry, 0, 0, 6.283); b.fill();
  // speckles on stoneware rim
  for (let i = 0; i < 900; i++) { const a = R(0, 6.283), r = R(.86, 1); const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
    b.fillStyle = R() > .5 ? 'rgba(60,45,30,.35)' : 'rgba(255,250,235,.35)'; b.fillRect(x, y, R(.6, 1.8), R(.6, 1.8)); }
  // rim highlight
  b.strokeStyle = 'rgba(255,248,230,.55)'; b.lineWidth = 2.5; b.beginPath(); b.ellipse(cx, cy, rx * .985, ry * .985, 0, 3.6, 5.6); b.stroke();
  // inner wall
  b.fillStyle = '#6d6252'; b.beginPath(); b.ellipse(cx, cy, wrx * 1.04, wry * 1.04, 0, 0, 6.283); b.fill();
  // water bed
  b.save(); b.beginPath(); b.ellipse(cx, cy, wrx, wry, 0, 0, 6.283); b.clip();
  b.fillStyle = '#3e3a2f'; b.fillRect(0, 0, W, H);
  const stones = ['#8a7a63', '#9b8c75', '#6f6a5d', '#5d6b62', '#a3876a', '#7d8a7f', '#b19a7c', '#55524a'];
  for (let i = 0; i < 520; i++) { const a = R(0, 6.283), r = Math.sqrt(R()) * 1.02, x = cx + Math.cos(a) * wrx * r, y = cy + Math.sin(a) * wry * r, s = R(5, 13) * (W / 600);
    b.fillStyle = stones[Math.floor(R(0, stones.length))]; b.beginPath(); b.ellipse(x, y, s, s * R(.6, .85), R(0, 3), 0, 6.283); b.fill();
    b.fillStyle = 'rgba(255,255,255,.12)'; b.beginPath(); b.ellipse(x - s * .25, y - s * .25, s * .35, s * .2, R(0, 3), 0, 6.283); b.fill(); }
  // water tint (depth)
  b.fillStyle = 'rgba(16,38,34,.52)'; b.fillRect(0, 0, W, H);
  // darker toward the inner wall
  for (let k = 0; k < 8; k++) { b.strokeStyle = `rgba(10,20,18,${.06 + k * .02})`; b.lineWidth = 10; b.beginPath(); b.ellipse(cx, cy, wrx - 5 - k * 0, wry - 5, 0, 0, 6.283); b.stroke(); }
  b.restore();
  // inner rim edge line
  b.strokeStyle = 'rgba(40,32,24,.6)'; b.lineWidth = 2; b.beginPath(); b.ellipse(cx, cy, wrx * 1.04, wry * 1.04, 0, 0, 6.283); b.stroke();
}

/* ---------- living things ---------- */
const TAILS = [['#ff7a3d', '#ffb347'], ['#3d7bff', '#8fb6ff'], ['#e8435a', '#ff9aa9'], ['#ffd23f', '#ff8f3f'], ['#7a5cff', '#c3a8ff'], ['#ff5ca8', '#ffd1e6'], ['#29c3a6', '#a6f0e0'], ['#ff7a3d', '#ffe08a']];
let fish = [], pads = [], lettuce = [], food = [], ripples = [], fed = 0;
function populate(){
  seed = 9; const s = W / 600;
  pads = [];
  [[-.42, -.32, 34], [-.18, -.5, 28], [.32, -.38, 30], [-.55, .05, 30], [.12, -.12, 26], [.45, .12, 24], [-.1, .4, 22], [.25, .45, 28]].forEach(([x, y, r], i) => pads.push({ x: cx + x * wrx, y: cy + y * wry, r: r * s, a: R(0, 6.283), notch: R(0, 6.283), flower: [0, 2, 4, 7].includes(i), hue: i % 2, bob: R(0, 6) }));
  lettuce = [];
  [[-.62, -.12], [-.5, .45], [-.35, .55], [.6, -.25], [.55, .42], [.68, .1], [-.05, -.68], [.05, .7]].forEach(([x, y]) => lettuce.push({ x: cx + x * wrx, y: cy + y * wry, r: R(14, 22) * s, rot: R(0, 6.283) }));
  fish = Array.from({ length: 9 }, (_, i) => ({ x: cx + R(-.4, .4) * wrx, y: cy + R(-.4, .4) * wry, a: R(0, 6.283), v: R(.5, 1), tail: TAILS[i % TAILS.length], size: R(1.2, 1.6) * s, ph: R(0, 6), turn: 0 }));
}

function drawPad(p, t){
  const bob = Math.sin(t / 1400 + p.bob) * 1.2;
  ctx.save(); ctx.translate(p.x, p.y + bob); ctx.rotate(p.a);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(3, 4, p.r, p.r * .92, 0, p.notch + .25, p.notch - .25 + 6.283); ctx.lineTo(3, 4); ctx.fill();
  ctx.fillStyle = p.hue ? '#7fae4a' : '#6a9a3c'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.ellipse(0, 0, p.r, p.r * .92, 0, p.notch + .25, p.notch - .25 + 6.283); ctx.closePath(); ctx.fill();
  ctx.fillStyle = p.hue ? '#a5c86a' : '#8dbb58'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.ellipse(0, 0, p.r * .78, p.r * .72, 0, p.notch + .5, p.notch - .5 + 6.283); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,90,30,.5)'; ctx.lineWidth = .8;
  for (let k = 0; k < 9; k++) { const a = p.notch + .5 + k * (5.28 / 8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * p.r * .9, Math.sin(a) * p.r * .83); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(160,60,70,.45)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .92, 0, p.notch + .25, p.notch - .25 + 6.283); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(-p.r * .3, -p.r * .3, p.r * .3, p.r * .15, -.6, 0, 6.283); ctx.fill();
  ctx.restore();
  if (p.flower) drawLily(p.x + p.r * .15, p.y - p.r * .1 + bob, p.r * .62, t);
}
function drawLily(x, y, s, t){
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t / 3000 + x) * .08);
  const layer = (n, len, w, col, edge, off) => { for (let i = 0; i < n; i++) { ctx.save(); ctx.rotate(i * 6.283 / n + off);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(w, -len * .45, 0, -len); ctx.quadraticCurveTo(-w, -len * .45, 0, 0); ctx.fill();
    ctx.fillStyle = edge; ctx.beginPath(); ctx.moveTo(0, -len * .2); ctx.quadraticCurveTo(w * .35, -len * .6, 0, -len); ctx.quadraticCurveTo(-w * .1, -len * .6, 0, -len * .2); ctx.fill(); ctx.restore(); } };
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(3, 4, s * .9, 0, 6.283); ctx.fill();
  layer(10, s, s * .26, '#f3a3c4', '#fbd2e2', 0); layer(9, s * .78, s * .24, '#ec6fa0', '#f7a9c8', .3); layer(7, s * .55, s * .2, '#e3518a', '#f08cb3', .1);
  ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(0, 0, s * .2, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 12; i++) { const a = i * .52; ctx.beginPath(); ctx.arc(Math.cos(a) * s * .17, Math.sin(a) * s * .17, s * .045, 0, 6.283); ctx.fill(); }
  ctx.restore();
}
function drawLettuce(l, t){
  ctx.save(); ctx.translate(l.x, l.y + Math.sin(t / 1700 + l.rot) * 1); ctx.rotate(l.rot + Math.sin(t / 4000 + l.x) * .05);
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) { ctx.save(); ctx.rotate(i * .9 + ring * .45); const L = l.r * (ring ? .6 : 1);
    ctx.fillStyle = ring ? '#b9e08a' : '#97c867'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(L * .55, -L * .2, L * .6, -L, 0, -L * 1.02); ctx.bezierCurveTo(-L * .6, -L, -L * .55, -L * .2, 0, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(70,120,40,.45)'; ctx.lineWidth = .7; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(0, -L * .1); ctx.lineTo(k * L * .25, -L * .9); ctx.stroke(); }
    ctx.restore(); }
  ctx.fillStyle = '#d7efb0'; ctx.beginPath(); ctx.arc(0, 0, l.r * .14, 0, 6.283); ctx.fill();
  ctx.restore();
}
function drawFish(f, t){
  const s = f.size, sw = Math.sin(t / 110 * f.v + f.ph);
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a);
  ctx.globalAlpha = .28; ctx.fillStyle = '#0a1412'; ctx.beginPath(); ctx.ellipse(5, 7, 10 * s, 3.5 * s, 0, 0, 6.283); ctx.fill(); ctx.globalAlpha = .92;
  // fan tail
  ctx.save(); ctx.translate(-8 * s, 0); ctx.rotate(sw * .35);
  ctx.fillStyle = f.tail[0]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-10 * s, -11 * s, -17 * s, -8 * s); ctx.quadraticCurveTo(-14 * s, 0, -17 * s, 8 * s); ctx.quadraticCurveTo(-10 * s, 11 * s, 0, 0); ctx.fill();
  ctx.fillStyle = f.tail[1]; ctx.beginPath(); ctx.moveTo(-3 * s, 0); ctx.quadraticCurveTo(-10 * s, -6 * s, -15 * s, -5 * s); ctx.quadraticCurveTo(-12 * s, 0, -15 * s, 5 * s); ctx.quadraticCurveTo(-10 * s, 6 * s, -3 * s, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = .5; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(-2 * s, 0); ctx.lineTo(-15 * s, k * 3.2 * s); ctx.stroke(); }
  ctx.restore();
  // dorsal fin
  ctx.fillStyle = f.tail[0]; ctx.beginPath(); ctx.moveTo(-2 * s, -1); ctx.quadraticCurveTo(-6 * s, -6 * s - sw, -9 * s, -2 * s); ctx.fill();
  // body
  ctx.fillStyle = '#d9d4c2'; ctx.beginPath(); ctx.ellipse(0, 0, 9 * s, 3.2 * s, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = f.tail[0]; ctx.globalAlpha = .55; ctx.beginPath(); ctx.ellipse(-4 * s, 0, 4.5 * s, 2.6 * s, 0, 0, 6.283); ctx.fill(); ctx.globalAlpha = .92;
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(6 * s, -1 * s, 1.1 * s, 0, 6.283); ctx.arc(6 * s, 1 * s, 1.1 * s, 0, 6.283); ctx.fill();
  ctx.restore(); ctx.globalAlpha = 1;
}
function stepFish(f){
  let target = null, best = 1e9;
  food.forEach(p => { const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < best) { best = d; target = p; } });
  let want = f.a + Math.sin(performance.now() / 1300 + f.ph) * .03;
  if (target) { want = Math.atan2(target.y - f.y, target.x - f.x); f.v += (2.2 - f.v) * .05;
    if (best < 7) { food.splice(food.indexOf(target), 1); fed++; const el = document.getElementById('fedCount'); if (el) el.textContent = fed; } }
  else f.v += (.8 - f.v) * .02;
  // stay in the bowl
  const nx = f.x + Math.cos(f.a) * 30, ny = f.y + Math.sin(f.a) * 30;
  if (!inWater(nx, ny, 26)) want = Math.atan2(cy - f.y, cx - f.x);
  // keep a little apart
  fish.forEach(o => { if (o !== f) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < 16) want += .15; } });
  let da = ((want - f.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; f.a += Math.max(-.07, Math.min(.07, da));
  f.x += Math.cos(f.a) * f.v; f.y += Math.sin(f.a) * f.v * (wry / wrx);
}

function resize(){
  dpr = Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx = W / 2; cy = H * .45; rx = W * .47; ry = H * .39; wrx = rx * .86; wry = ry * .84;
  renderBase(); populate();
}
addEventListener('resize', resize); resize();

const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('click', e => { const [x, y] = pos(e); if (!inWater(x, y, 10)) return;
  ripples.push({ x, y, r: 2, a: .7 });
  for (let i = 0; i < 6; i++) food.push({ x: x + (Math.random() - .5) * 26, y: y + (Math.random() - .5) * 18, life: 600 }); });
let lastR = 0;
cv.addEventListener('pointermove', e => { const now = performance.now(); if (now - lastR < 180) return; const [x, y] = pos(e); if (!inWater(x, y, 6)) return; lastR = now; ripples.push({ x, y, r: 1, a: .35 }); });

let vis = false; new IntersectionObserver(([e]) => vis = e.isIntersecting).observe(cv);
(function loop(t){
  requestAnimationFrame(loop); if (!vis) return;
  ctx.clearRect(0, 0, W, H); ctx.drawImage(base, 0, 0, W, H);
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, wrx, wry, 0, 0, 6.283); ctx.clip();
  // caustic shimmer
  if (!reduced) { ctx.strokeStyle = 'rgba(200,240,220,.06)'; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const y = cy - wry + (i / 14) * wry * 2; ctx.beginPath(); for (let x = cx - wrx; x < cx + wrx; x += 12) ctx.lineTo(x, y + Math.sin(x / 30 + t / 900 + i) * 5); ctx.stroke(); } }
  food.forEach(p => { p.life--; ctx.fillStyle = `rgba(190,120,60,${Math.min(1, p.life / 120)})`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 6.283); ctx.fill(); });
  food = food.filter(p => p.life > 0);
  fish.forEach(f => { if (!reduced) stepFish(f); drawFish(f, t); });
  lettuce.forEach(l => drawLettuce(l, t));
  pads.forEach(p => drawPad(p, t));
  ripples.forEach(r => { r.r += 1.1; r.a *= .965; ctx.strokeStyle = `rgba(230,250,245,${r.a})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * .75, 0, 0, 6.283); ctx.stroke(); });
  ripples = ripples.filter(r => r.a > .02);
  // sky reflection on the surface
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.ellipse(cx + wrx * .45, cy - wry * .2, wrx * .28, wry * .55, .5, 0, 6.283); ctx.fill();
  ctx.restore();
})(0);
})();
