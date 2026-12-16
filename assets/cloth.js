/* Home: a piece of cloth with the name embroidered on it. Scrolling twists it over to show the back of the stitches. */
addEventListener('kantha', () => {
  const K = window.Kantha, pin = document.querySelector('.turn-pin'), sec = document.querySelector('.turn'); if (!window.THREE || !pin) return;
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { return; }
  pin.prepend(cv); document.body.classList.add('gl'); R.outputEncoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 60); scene.add(new THREE.AmbientLight(0xffffff, .62));
  const sun = new THREE.DirectionalLight(0xffffff, .62); sun.position.set(-3, 4, 8); scene.add(sun);
  const warm = new THREE.DirectionalLight(0xFFC22E, .25); warm.position.set(6, -2, 5); scene.add(warm);
  const g = new THREE.Group(); scene.add(g); let geo, fm, bm, w, h, pw, ph, base;

  function faces(){
    const k = 1900 / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.lineCap = 'round'; return [c, x]; };
    const weave = (x, col) => { x.fillStyle = col; x.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 4) { x.fillStyle = i % 8 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; x.fillRect(i, 0, 2, H); } for (let i = 0; i < H; i += 4) { x.fillStyle = i % 8 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.05)'; x.fillRect(0, i, W, 2); } };
    const L = K.layout('Soumita Paul Shama', w > h ? 130 : 60, 20), s = Math.min(W * .8 / L.cols, H * .62 / L.rows), ox = (W - L.cols * s) / 2, oy = (H - L.rows * s) / 2;
    const [fc, f] = make(), [bc, b] = make(); weave(f, '#A80F4A'); weave(b, '#8E1545');
    /* quilting: running stitches that echo outward from the name, as kantha does */
    const rings = (x, cols, loose) => { x.lineWidth = s * .34; for (let i = 0; i < 11; i++) { const p = s * ((w > h ? 15 : 11) + i * 3.4), rx = ox - p, ry = oy - p, rw = L.cols * s + 2 * p, rh = L.rows * s + 2 * p, q = Math.min(p * .9, rh / 2); x.strokeStyle = cols[i % cols.length]; x.setLineDash(loose ? [s * .5, s * 2.4] : [s * 1.7, s * 1.2]); x.beginPath(); x.moveTo(rx + q, ry); x.arcTo(rx + rw, ry, rx + rw, ry + rh, q); x.arcTo(rx + rw, ry + rh, rx, ry + rh, q); x.arcTo(rx, ry + rh, rx, ry, q); x.arcTo(rx, ry, rx + rw, ry, q); x.stroke(); } x.setLineDash([]); };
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
    R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(pw, ph, false); cam.aspect = pw / ph; cam.position.set(0, 0, 10); cam.updateProjectionMatrix();
    const vw = VH * cam.aspect; w = vw * (vw > VH ? .84 : .9); h = VH * .6;
    if (geo) { geo.dispose(); [fm, bm].forEach(m => { m.map.dispose(); m.dispose(); }); g.clear(); }
    geo = new THREE.PlaneGeometry(w, h, 90, 56); base = geo.attributes.position.array.slice(); const [a, b] = faces();
    fm = new THREE.MeshStandardMaterial({ map: a, roughness: .95, side: THREE.FrontSide }); bm = new THREE.MeshStandardMaterial({ map: b, roughness: 1, side: THREE.BackSide });
    g.add(new THREE.Mesh(geo, fm), new THREE.Mesh(geo, bm)); g.position.y = .4; draw(0);
  }
  let mx = 0, my = 0, tx = 0, ty = 0, push = 0, tp = 0, p = 0;
  pin.addEventListener('pointermove', e => { const r = pin.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5) * VH * cam.aspect; ty = -((e.clientY - r.top) / r.height - .5) * VH; tp = 1; });
  pin.addEventListener('pointerleave', () => tp = 0);
  const ease = v => v * v * (3 - 2 * v);
  function draw(t){
    const want = K.reduced ? 0 : K.clamp((K.pinned(sec) - .08) / .8); p += (want - p) * (t ? .14 : 1); push += (tp - push) * .07; mx += (tx - mx) * .12; my += (ty - my) * .12;
    document.body.classList.toggle('turned', p > .52); const a = geo.attributes.position.array, T = t * .001;
    for (let i = 0; i < a.length; i += 3) { const x = base[i], y = base[i + 1], th = Math.PI * ease(K.clamp(p * 1.55 - (.5 - y / h) * .55)), co = Math.cos(th), si = Math.sin(th);
      let z = Math.sin(x * 1.1 + T * 1.1) * .1 + Math.sin(y * 1.9 - T * .9 + x * .6) * .07; z -= (co < 0 ? -1 : 1) * Math.exp(-((x * co - mx) ** 2 + (y - my) ** 2) * 1.5) * .55 * push;
      a[i] = x * co + z * si; a[i + 1] = y + Math.sin(x * 2 + T) * .02; a[i + 2] = z * co - x * si; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); R.render(scene, cam);
  }
  build(); addEventListener('resize', build); let on = true; new IntersectionObserver(([e]) => on = e.isIntersecting).observe(pin);
  if (!K.reduced) (function loop(t){ requestAnimationFrame(loop); if (on && t) draw(t); })(0);
});
