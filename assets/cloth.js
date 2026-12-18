/* Home: a piece of cloth with the name embroidered on it. Scrolling twists it over to show the back of the stitches. */
addEventListener('kantha', () => window.Kantha.three().then(() => {
  const K = window.Kantha, small = K.small, pin = document.querySelector('.turn-pin'), sec = document.querySelector('.turn'); if (!window.THREE || !pin) return;
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { return; }
  pin.prepend(cv); document.body.classList.add('gl'); R.outputEncoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 60); scene.add(new THREE.AmbientLight(0xffffff, .62));
  const sun = new THREE.DirectionalLight(0xffffff, .62); sun.position.set(-3, 4, 8); scene.add(sun);
  const warm = new THREE.DirectionalLight(0xFFC22E, .25); warm.position.set(6, -2, 5); scene.add(warm);
  const g = new THREE.Group(); scene.add(g); let low, Y0 = .4, geo, fm, bm, w, h, pw, ph, base;

  /* what the visitor can change from the code under the cloth */
  const cfg = { wind: 1, rows: 11, cloth: '#A80F4A' }, dark = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .82).toString(16).padStart(2, '0')).join('');
  function faces(){
    const k = (small ? 1300 : 1900) / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.lineCap = 'round'; return [c, x]; };
    const weave = (x, col) => { x.fillStyle = col; x.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 4) { x.fillStyle = i % 8 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; x.fillRect(i, 0, 2, H); } for (let i = 0; i < H; i += 4) { x.fillStyle = i % 8 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.05)'; x.fillRect(0, i, W, 2); } };
    const L = K.layout('Soumita Paul Shama', w > h ? 130 : 60, 20), s = Math.min(W * .8 / L.cols, H * .62 / L.rows), ox = (W - L.cols * s) / 2, oy = (H - L.rows * s) / 2;
    const [fc, f] = make(), [bc, b] = make(); weave(f, cfg.cloth); weave(b, dark(cfg.cloth));
    /* quilting: running stitches that echo outward from the name, as kantha does */
    const rings = (x, cols, loose) => { x.lineWidth = s * .34; for (let i = 0; i < cfg.rows; i++) { const p = s * ((w > h ? 15 : 11) + i * 37 / cfg.rows), rx = ox - p, ry = oy - p, rw = L.cols * s + 2 * p, rh = L.rows * s + 2 * p, q = Math.min(p * .9, rh / 2); x.strokeStyle = cols[i % cols.length]; x.setLineDash(loose ? [s * .5, s * 2.4] : [s * 1.7, s * 1.2]); x.beginPath(); x.moveTo(rx + q, ry); x.arcTo(rx + rw, ry, rx + rw, ry + rh, q); x.arcTo(rx + rw, ry + rh, rx, ry + rh, q); x.arcTo(rx, ry + rh, rx, ry, q); x.arcTo(rx, ry, rx + rw, ry, q); x.stroke(); } x.setLineDash([]); };
    rings(f, ['#FF5A1F', '#FFC22E', '#F8B9CB'], false); rings(b, ['#FF7D4D', '#E8B23A', '#D98BA3'], true);
    f.save(); f.translate(ox, oy); K.crosses(f, L.cells, s, '#FFF4DA'); f.restore();
    /* the back: short vertical stitches, long floats between letters, knots and loose ends */
    b.save(); b.translate(ox, oy); b.lineWidth = s * .3; b.strokeStyle = '#E9DDBE'; b.beginPath(); L.cells.forEach(([x, y]) => { if (K.noise(x, y) > .1) { b.moveTo((x + .2) * s, (y + .05) * s); b.lineTo((x + .25 + K.noise(y, x) * .3) * s, (y + 1) * s); } }); b.stroke();
    b.lineWidth = s * .26; for (let i = 0; i < 46; i++) { const n = K.noise(i, 3), p = L.cells[Math.floor(n * L.cells.length)], q = L.cells[Math.floor(K.clamp(n + (K.noise(i, 8) - .5) * .12) * (L.cells.length - 1))]; b.strokeStyle = i % 3 ? '#E9DDBE' : '#FFC22E'; b.beginPath(); b.moveTo(p[0] * s, p[1] * s); b.quadraticCurveTo((p[0] + q[0]) / 2 * s, ((p[1] + q[1]) / 2 + 2 + K.noise(i, 5) * 4) * s, q[0] * s, q[1] * s); b.stroke();
      if (i % 4 === 0) { b.fillStyle = '#FFF4DA'; b.beginPath(); b.arc(p[0] * s, p[1] * s, s * .55, 0, 7); b.fill(); b.beginPath(); b.moveTo(p[0] * s, p[1] * s); b.bezierCurveTo((p[0] + 3) * s, (p[1] + 2) * s, (p[0] - 2) * s, (p[1] + 5) * s, (p[0] + 2) * s, (p[1] + 8) * s); b.stroke(); } } b.restore();
    /* front: the name sits inside a component. back: the database rule behind it, readable once the cloth has turned */
    const wide = w > h, u = s * (wide ? .42 : .3), up = oy - s * (wide ? 13 : 9), low = oy + L.rows * s + s * (wide ? 3.5 : 3), Y = '#FFC22E', I = '#FFF4DA', P = '#F8B9CB', M = '#BFEFE2';
    code(f, [['<', M], ['Engineer ', Y], ['fullStack', P], ['>', M]], ox, up, u); code(f, [['</', M], ['Engineer', Y], ['>', M]], ox, low, u);
    b.save(); b.translate(W, 0); b.scale(-1, 1); code(b, [['alter table ', P], ['orders', Y]], ox, up, u); code(b, [['enable ', P], ['row level security;', I]], ox, low, u); b.restore();
    return [fc, bc].map(c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = R.capabilities.getMaxAnisotropy(); return t; });
  }
  /* a line of code in small stitches, coloured by token */
  function code(x, parts, px, py, s){
    const o = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), q = 13, F = `600 ${q * 4}px "Martian Mono", monospace`; o.font = F;
    for (const [t, col] of parts) { const w = Math.ceil(o.measureText(t).width / 4); if (t.trim()) { o.canvas.width = w * 4 + 4; o.canvas.height = q * 6; o.font = F; o.fillText(t, 0, q * 4.2); const d = o.getImageData(0, 0, w * 4, q * 6).data, cells = [];
      for (let j = 0; j < q * 1.5 - 1; j++) for (let i = 0; i < w; i++) { let a = 0; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) a += d[((j * 4 + v) * w * 4 + i * 4 + u) * 4 + 3]; if (a / 16 > 115) cells.push([i, j]); }
      x.save(); x.translate(px, py); K.crosses(x, cells, s, col); x.restore(); } px += w * s; }
  }
  const VH = 2 * 10 * Math.tan(16 * Math.PI / 180);
  function build(){
    const nw = pin.clientWidth, nh = pin.clientHeight; if (nw === pw && Math.abs(nh - ph) < 90) return; pw = nw; ph = nh;
    R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2)); R.setSize(pw, ph, false); cam.aspect = pw / ph; cam.position.set(0, 0, 10); cam.updateProjectionMatrix();
    const vw = VH * cam.aspect; w = vw * (vw > VH ? .84 : .9); low = ph < 600; h = VH * (low ? .46 : .6); Y0 = low ? .6 : .4;
    const say = pin.querySelector('.say'); if (pw < 700 && pw < ph && say) { const end = Math.min(ph * .73, say.offsetTop - 14), top = Math.max(86, end - ph * .6); h = VH * (end - top) / ph; Y0 = VH * (.5 - (end + top) / 2 / ph); }
    if (geo) { geo.dispose(); [fm, bm].forEach(m => { m.map.dispose(); m.dispose(); }); g.clear(); }
    geo = new THREE.PlaneGeometry(w, h, small ? 46 : 90, small ? 40 : 56); base = geo.attributes.position.array.slice(); const [a, b] = faces();
    fm = new THREE.MeshStandardMaterial({ map: a, roughness: .95, side: THREE.FrontSide }); bm = new THREE.MeshStandardMaterial({ map: b, roughness: 1, side: THREE.BackSide });
    g.add(new THREE.Mesh(geo, fm), new THREE.Mesh(geo, bm)); g.position.y = Y0; place(); draw(0);
  }
  /* ---------- the code under the cloth ---------- */
  const el = (h, c) => Object.assign(document.createElement('div'), { className: c, innerHTML: h });
  const under = el(`<pre></pre><label>wind<input type="range" min="0" max="3" step=".1" value="1"></label><label>rows<input type="range" min="2" max="22" step="1" value="11"></label><div class="sw" role="group" aria-label="Cloth colour">cloth<div>${[['#A80F4A', 'Magenta'], ['#0B4552', 'Teal'], ['#1B4A33', 'Leaf'], ['#220B22', 'Night']].map(([c, n], i) => `<button type="button" style="--c:${c}" data-c="${c}" aria-label="${n}" aria-pressed="${!i}"></button>`).join('')}</div></div>`, 'under');
  const lift = Object.assign(document.createElement('button'), { className: 'lift', type: 'button' }); pin.prepend(under); pin.append(lift);
  const [iw, ir] = under.querySelectorAll('input'), pre = under.querySelector('pre'); let peel = 0, goal = 0, grab = null, span = 400, unit = 1, later = 0;
  const write = () => pre.innerHTML = `<b>const</b> cloth = {\n  wind: <i>${cfg.wind.toFixed(1)}</i>, rows: <i>${cfg.rows}</i>,\n  colour: <i>'${cfg.cloth}'</i>\n}\n<b>for</b> (<b>const</b> p <b>of</b> points)\n  p.z = <u>sin</u>(p.x * <i>1.1</i> + t) * wind`;
  const label = () => { const o = goal > .5; lift.innerHTML = o ? '<b>←</b> put it back' : '<b>{ }</b> lift this corner'; lift.setAttribute('aria-expanded', o); under.inert = !o; };
  const open = o => { goal = o ? 1 : 0; label(); if (K.reduced) { peel = goal; draw(0); } };
  function place(){ unit = VH / ph; const cw = w / unit, ch = h / unit, x = (pw - cw) / 2, y = ph / 2 - Y0 / unit - ch / 2; span = Math.min(cw * .84, Math.max(345, cw * .27)); Object.assign(under.style, { left: x + 'px', top: y + 'px', width: span + 'px', height: ch + 'px' }); Object.assign(lift.style, { left: x + 'px', top: y + ch + (pw < 700 || ph < 900 ? -46 : 12) + 'px' }); }
  const redye = () => { clearTimeout(later); later = setTimeout(() => { const [a, b] = faces(); fm.map.dispose(); bm.map.dispose(); fm.map = a; bm.map = b; if (K.reduced) draw(0); }, 60); };
  iw.addEventListener('input', () => { cfg.wind = +iw.value; write(); }); ir.addEventListener('input', () => { cfg.rows = +ir.value; write(); redye(); });
  under.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; cfg.cloth = b.dataset.c; under.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', x === b)); write(); redye(); });
  lift.addEventListener('pointerdown', e => { grab = { x: e.clientX, from: goal, moved: false }; lift.setPointerCapture(e.pointerId); });
  lift.addEventListener('pointermove', e => { if (!grab) return; const d = e.clientX - grab.x; if (Math.abs(d) > 6) grab.moved = true; if (grab.moved) goal = K.clamp(grab.from + d / span); });
  lift.addEventListener('pointercancel', () => { if (grab) { open(grab.from > .5); grab = null; } });
  lift.addEventListener('click', () => { const g0 = grab; grab = null; g0?.moved ? open(g0.from > .5 ? goal > .7 : goal > .3) : open(goal < .5); });
  write(); label();
  let mx = 0, my = 0, tx = 0, ty = 0, push = 0, tp = 0, p = 0;
  pin.addEventListener('pointermove', e => { const r = pin.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5) * VH * cam.aspect; ty = -((e.clientY - r.top) / r.height - .5) * VH; tp = 1; });
  pin.addEventListener('pointerleave', () => tp = 0);
  const ease = v => v * v * (3 - 2 * v);
  function draw(t){
    const want = K.reduced ? 0 : K.clamp((K.pinned(sec) - .08) / .8); p += (want - p) * (t ? .14 : 1); push += (tp - push) * .07; mx += (tx - mx) * .12; my += (ty - my) * .12;
    document.body.classList.toggle('turned', p > .52); const a = geo.attributes.position.array, T = t * .001;
    /* rolling the corner back: points past a slanted line wrap around a thin tube */
    if (p > .06 && goal && !grab) open(false); document.body.classList.toggle('away', p > .04); peel += (Math.max(goal, K.reduced ? 0 : .13 * (1 - K.clamp(p * 12))) - peel) * (t ? .12 : 1); document.body.classList.toggle('lifted', peel > .16);
    const tilt = .8 * (1 - K.clamp(peel * 1.25)), nx = Math.cos(tilt), ny = Math.sin(tilt), far = peel * (span * unit + .06), rad = .17;
    for (let i = 0; i < a.length; i += 3) { const x = base[i], y = base[i + 1], th = Math.PI * ease(K.clamp(p * 1.55 - (.5 - y / h) * .55)), co = Math.cos(th), si = Math.sin(th);
      let z = (Math.sin(x * 1.1 + T * 1.1) * .1 + Math.sin(y * 1.9 - T * .9 + x * .6) * .07) * cfg.wind; z -= (co < 0 ? -1 : 1) * Math.exp(-((x * co - mx) ** 2 + (y - my) ** 2) * 1.5) * .55 * push;
      a[i] = x * co + z * si; a[i + 1] = y + Math.sin(x * 2 + T) * .02; a[i + 2] = z * co - x * si;
      const d = far - ((x + w / 2) * nx + (y + h / 2) * ny); if (peel > .002 && d > 0 && p < .2) { const q = d / rad, r = rad + q * .006; a[i] += nx * (d - Math.sin(q) * r); a[i + 1] += ny * (d - Math.sin(q) * r); a[i + 2] += rad - Math.cos(q) * r; } }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); R.render(scene, cam);
  }
  build(); addEventListener('resize', build); let on = true; new IntersectionObserver(([e]) => on = e.isIntersecting).observe(pin);
  if (!K.reduced) (function loop(t){ requestAnimationFrame(loop); if (on && t) draw(t); })(0);
  addEventListener('font-late', redye);
}).catch(() => {}));
