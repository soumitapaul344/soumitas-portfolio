/* The garden on the contact page: a 3D plant that blooms when watered, and flowers that follow the cursor. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const ACH = [
  { type: 'lily', c: ['#fbf6ec', '#f4d9a8'] },
  { type: 'lotus', c: ['#f2a7c0', '#e47f9f', '#f9cddb'] },
  { type: 'rose', c: ['#c63f52', '#d95a6a', '#e9798a'] },
  { type: 'lily', c: ['#f3b6d6', '#e98fbf'] },
  { type: 'daisy', c: ['#fffaf0', '#f0b23b'] },
  { type: 'daisy', c: ['#f7c948', '#7a4a1f'] },
  { type: 'rose', c: ['#f08a5d', '#f4a27c', '#f7b996'] },
  { type: 'lotus', c: ['#fbf6ec', '#f1e4cf', '#ffffff'] },
];
const plant = (() => {
  const canvas = $('#plant3d');
  if (!window.THREE || !canvas) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
  const hemi = new THREE.HemisphereLight(0xfff8ec, 0x3d2c1f, .85); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, .75); key.position.set(5, 9, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe0c0, .35); rim.position.set(-6, 4, -5); scene.add(rim);
  const g = new THREE.Group(); scene.add(g);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .7, metalness: 0, side: THREE.DoubleSide }, o));

  // hand-painted, glazed striped vase (yellow & white)
  const tex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#fbf8ef'; x.fillRect(0, 0, 1024, 256);
    const N = 14, w = 1024 / N;
    for (let i = 0; i < N; i++) { const x0 = i * w + w * .12, sw = w * (.46 + rnd() * .08); x.fillStyle = '#f6c915'; x.beginPath(); x.moveTo(x0, 0);
      for (let y = 0; y <= 256; y += 16) x.lineTo(x0 + Math.sin(y / 40 + i) * 3 + (rnd() - .5) * 2, y);
      for (let y = 256; y >= 0; y -= 16) x.lineTo(x0 + sw + Math.sin(y / 36 + i * 2) * 3 + (rnd() - .5) * 2, y);
      x.closePath(); x.fill();
      x.fillStyle = 'rgba(230,170,0,.35)'; x.fillRect(x0 + sw * .1, 0, sw * .12, 256); }
    for (let i = 0; i < 400; i++) { x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(rnd() * 1024, rnd() * 256, 2, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; })();
  const prof = [[0, 0], [.85, 0], [1.05, .06], [1.32, .32], [1.48, .75], [1.46, 1.15], [1.3, 1.45], [1.05, 1.62], [.96, 1.7], [.98, 1.78], [1.02, 1.8], [.94, 1.82], [.9, 1.72]].map(([x, y]) => new THREE.Vector2(x, y));
  const smooth = new THREE.SplineCurve(prof).getPoints(70);
  g.add(new THREE.Mesh(new THREE.LatheGeometry(smooth, 72), std(0xffffff, { map: tex, roughness: .18, metalness: .05 })));
  const soil = new THREE.Mesh(new THREE.CircleGeometry(.9, 40), std(0x3d2c1f, { roughness: 1 })); soil.rotation.x = -Math.PI / 2; soil.position.y = 1.66; g.add(soil);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .12 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .005; g.add(shadow);
  const spec = new THREE.PointLight(0xffffff, .6, 20); spec.position.set(3, 4, 6); scene.add(spec);

  function bentShape(shape, len, w, cup, curl, seg = 10){
    const geo = new THREE.ShapeGeometry(shape, seg), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = y / len;
      p.setZ(i, -cup * Math.pow(x / w, 2) * len * .5 + curl * u * u * len * .5); }
    geo.computeVertexNormals(); return geo;
  }
  const petalShape = (len, w) => { const s = new THREE.Shape(); s.moveTo(0, 0);
    s.bezierCurveTo(w * .9, len * .2, w, len * .65, 0, len); s.bezierCurveTo(-w, len * .65, -w * .9, len * .2, 0, 0); return s; };
  const leafGeo = (len, w, fold) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w, len * .25, w * .8, len * .75, 0, len); s.bezierCurveTo(-w * .8, len * .75, -w, len * .25, 0, 0);
    return bentShape(s, len, w, fold, .35, 12); };
  const leafMats = [std(0x2d6a3a), std(0x3f7d3f), std(0x5d9446)];

  for (let i = 0; i < 14; i++) {
    const pv = new THREE.Group(); pv.position.set(0, 1.62, 0); pv.rotation.y = (i / 14) * Math.PI * 2 + rnd() * .3;
    const l = new THREE.Mesh(leafGeo(1.6 + rnd() * 1.1, .42 + rnd() * .2, .5), leafMats[i % 3]);
    l.position.z = .15; l.rotation.x = .55 + rnd() * .55; pv.add(l); g.add(pv);
  }

  const flowers = [], hits = [];
  function makeFlower(a, idx){
    const head = new THREE.Group(), petals = [];
    const M = a.c.map(c => std(c, { roughness: .55 }));
    const ring = (n, len, w, cup, curl, open, closed, mat, off = 0, y = 0) => {
      for (let i = 0; i < n; i++) { const pv = new THREE.Group(); pv.rotation.y = (i / n) * Math.PI * 2 + off; pv.position.y = y;
        const m = new THREE.Mesh(bentShape(petalShape(len, w), len, w, cup, curl), mat); pv.add(m); head.add(pv); petals.push({ m, open, closed }); }
    };
    if (a.type === 'lotus') {
      ring(9, .95, .36, .9, .25, 1.15, .12, M[0]); ring(9, .82, .32, 1.0, .15, .75, .08, M[1], .35, .05); ring(7, .62, .26, 1.1, .1, .4, .04, M[2], .1, .1);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(.2, .14, .16, 18), std(0xf0c24b)); pod.position.y = .2; head.add(pod);
    } else if (a.type === 'lily') {
      ring(6, 1.25, .3, .6, -.9, 1.25, .1, M[0]);
      for (let i = 0; i < 6; i++) { const pv = new THREE.Group(); pv.rotation.y = i * 1.05;
        const f = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .75, 5), std(0xdfe8b0)); f.position.set(0, .37, .1); f.rotation.x = .28; pv.add(f);
        const an = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), std(0xc0571f)); an.position.set(0, .73, .21); an.scale.set(1, 1.8, 1); pv.add(an); head.add(pv); }
      head.add(new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), std(a.c[1])));
    } else if (a.type === 'rose') {
      ring(6, .7, .42, 1.6, .2, .95, .15, M[0]); ring(5, .6, .4, 1.9, .05, .5, .06, M[1], .5, .04); ring(5, .48, .34, 2.2, 0, .22, .03, M[2], .2, .08); ring(3, .36, .26, 2.6, 0, .06, .01, M[2], .9, .12);
    } else {
      ring(14, .9, .12, .2, .1, 1.45, .25, M[0]);
      const disk = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 10, 0, 6.283, 0, 1.3), std(a.c[1], { roughness: .95 })); disk.scale.y = .5; head.add(disk);
    }
    for (let i = 0; i < 5; i++) { const pv = new THREE.Group(); pv.rotation.y = i * 1.256; const s = new THREE.Mesh(leafGeo(.42, .14, .3), leafMats[0]); s.rotation.x = 1.9; pv.add(s); head.add(pv); }
    head.traverse(o => { if (o.isMesh) { o.userData.idx = idx; hits.push(o); } });
    return { head, petals };
  }

  ACH.forEach((a, i) => {
    const ang = (i / ACH.length) * Math.PI * 2 + .4, r = .9 + (i % 3) * .55, h = 3.6 + (i % 4) * .55 + rnd() * .3;
    const end = new THREE.Vector3(Math.cos(ang) * r, h, Math.sin(ang) * r);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(ang) * .15, 1.6, Math.sin(ang) * .15),
      new THREE.Vector3(Math.cos(ang) * r * .35, 1.6 + (h - 1.6) * .45, Math.sin(ang) * r * .35), new THREE.Vector3(Math.cos(ang) * r * .85, h - .45, Math.sin(ang) * r * .85), end]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, .045, 6, false), std(0x2d6a3a)));
    [.3, .55].forEach((t, k) => { const pv = new THREE.Group(); pv.position.copy(curve.getPoint(t)); pv.rotation.y = -ang + (k ? 1.4 : -1.4);
      const l = new THREE.Mesh(leafGeo(.85, .26, .5), leafMats[(i + k) % 3]); l.rotation.x = 1.0; pv.add(l); g.add(pv); });
    const f = makeFlower(a, i);
    f.head.position.copy(end);
    const tan = curve.getTangent(1); f.head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan.clone().lerp(new THREE.Vector3(0, 1, 0), .5).normalize());
    f.base = f.head.quaternion.clone(); f.open = 0; f.target = 0; f.hover = 0; f.phase = rnd() * 6;
    g.add(f.head); flowers.push(f);
  });

  const fallers = [], fallGeo = bentShape(petalShape(.25, .1), .25, .1, .6, .1, 4);
  const dropPetal = () => { const f = flowers.filter(x => x.open > .9); if (!f.length) return; const src = f[Math.floor(Math.random() * f.length)];
    const m = new THREE.Mesh(fallGeo, src.petals[0].m.material); m.position.copy(src.head.position);
    m.userData = { vy: 0, rx: Math.random() * .05, rz: Math.random() * .05, sx: (Math.random() - .5) * .01 }; g.add(m); fallers.push(m); };
  if (!reduced) setInterval(dropPetal, 2600);

  const drops = [], dropMat = std(0x5aa9d6, { roughness: .2 });
  const water = () => { for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), dropMat); d.scale.y = 1.6;
    d.position.set((Math.random() - .5) * 2.4, 7.5 + Math.random() * 2, (Math.random() - .5) * 2.4); d.userData.v = 0; g.add(d); drops.push(d); } };


  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.set(0, 4.6, w < 500 ? 15.5 : 13); camera.lookAt(0, 3.4, 0); camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), btn = $('#waterBtn');
  let hoverIdx = -1, ry = .3, vy = .0025, drag = false, lx = 0, moved = 0;
  canvas.addEventListener('pointerdown', e => { drag = true; moved = 0; lx = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    if (drag) { const dx = e.clientX - lx; moved += Math.abs(dx); vy = dx * .005; ry += vy; lx = e.clientX; }
    ray.setFromCamera(mouse, camera); const hit = ray.intersectObjects(hits, false)[0];
    hoverIdx = hit ? hit.object.userData.idx : -1; canvas.classList.toggle('pointing', hoverIdx >= 0);
  });
  canvas.addEventListener('pointerleave', () => { hoverIdx = -1; });
  canvas.addEventListener('pointerup', () => { drag = false;
    if (moved < 5 && hoverIdx >= 0) btn.click(); });

  let opened = 0;
  const bloomNext = n => { for (let k = 0; k < n && opened < flowers.length; k++) flowers[opened++].target = 1; return opened; };

  let vis = true; new IntersectionObserver(([e]) => vis = e.isIntersecting).observe(canvas);
  const q = new THREE.Quaternion(), e3 = new THREE.Euler();
  (function loop(t){
    requestAnimationFrame(loop); if (!vis) return;
    if (!drag) { vy += (.0025 - vy) * .03; ry += reduced ? 0 : vy; }
    g.rotation.y = ry;
    flowers.forEach((f, i) => {
      f.open += (f.target - f.open) * .025; f.hover += ((i === hoverIdx ? 1 : 0) - f.hover) * .12;
      f.head.scale.setScalar(.85 + f.open * .75 + f.hover * .25);
      f.petals.forEach(p => p.m.rotation.x = p.closed + (p.open - p.closed) * f.open + Math.sin(t / 900 + f.phase) * .03);
      e3.set(Math.sin(t / 1300 + f.phase) * .06, 0, Math.cos(t / 1500 + f.phase) * .06); q.setFromEuler(e3); f.head.quaternion.copy(f.base).multiply(q);
    });
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.userData.v += .01; d.position.y -= d.userData.v; if (d.position.y < 1.7) { g.remove(d); drops.splice(i, 1); } }
    for (let i = fallers.length - 1; i >= 0; i--) { const m = fallers[i], u = m.userData; u.vy = Math.min(u.vy + .0008, .02); m.position.y -= u.vy; m.position.x += Math.sin(t / 400 + i) * .01 + u.sx; m.rotation.x += u.rx; m.rotation.z += u.rz;
      if (m.position.y < 1.7) { g.remove(m); fallers.splice(i, 1); } }
    renderer.render(scene, camera);
  })(0);
  return { water, bloomNext, total: flowers.length };
})();


/* ================= WATER BUTTON ================= */
(() => {
  const btn = $('#waterBtn'); if (!plant) { btn.hidden = true; return; }
  setTimeout(() => plant.bloomNext(3), 500);
  btn.addEventListener('click', () => { plant.water(); setTimeout(() => { if (plant.bloomNext(2) >= plant.total) btn.textContent = 'Full bloom'; }, 800); });
})();

/* ================= HOVER FLOWERS ================= */
(() => {
  if (reduced || !fine) return;
  const cols = [['#e07a9b', '#f0b23b'], ['#fbf6ec', '#f0b23b'], ['#c63f52', '#f7c948'], ['#f08a5d', '#fff3c4'], ['#f3b6d6', '#2d6a3a']];
  const flower = ([p, c]) => `<svg viewBox="0 0 40 40">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="20" cy="10" rx="6" ry="10" fill="${p}" stroke="#18231b" stroke-width=".6" transform="rotate(${a} 20 20)"/>`).join('')}<circle cx="20" cy="20" r="5" fill="${c}"/></svg>`;
  const spawn = (x, y, big) => { const s = document.createElement('span'); s.className = 'bloom' + (big ? ' big' : ''); s.style.left = x + 'px'; s.style.top = y + 'px';
    s.innerHTML = flower(cols[Math.floor(Math.random() * cols.length)]); document.body.appendChild(s); setTimeout(() => s.remove(), 1150); };
  let lx = 0, ly = 0, acc = 0;
  addEventListener('pointermove', e => { acc += Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY;
    if (acc > 140 && !e.target.closest('canvas, .form')) { acc = 0; spawn(e.clientX, e.clientY, false); } }, { passive: true });
  document.addEventListener('pointerover', e => { const el = e.target.closest('.btn, .reach a, .water-btn, .top a');
    if (el && !el.contains(e.relatedTarget)) spawn(e.clientX, e.clientY, true); });
})();
})();
