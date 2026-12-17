/* The part of each page a visitor can run: an editor, an order, checks, a sort, a message. Home has its own in cloth.js, Research in kantha.js. */
addEventListener('kantha', () => {
  const K = window.Kantha, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- write a stitch ---------- */
  const loom = $('.loom'); if (loom) {
    const ta = $('textarea', loom), pre = $('pre', loom), out = $('output', loom), cv = $('canvas', loom), pick = $$('[data-p]', loom), C = 48, R = 36, COL = ['#FFC22E', '#FFF4DA', '#FF5A1F'];
    const P = {
      diamond: `// x goes right, y goes down.\n// Return 1, 2 or 3 to pick a thread,\n// or 0 to leave the cloth empty.\nconst a = Math.abs(x % 12 - 6)\nconst b = Math.abs(y % 12 - 6)\n\nif (a + b === 5) return 1\nif (a + b < 2) return 2\nreturn 0`,
      river: `// Three threads of water.\nconst wave = Math.sin(x / 4) * 3\nconst row = Math.round(y + wave) % 9\n\nif (row === 0) return 1\nif (row === 3) return 2\nif (row === 6) return 3\nreturn 0`,
      sun: `// Rings around the middle.\nconst far = Math.hypot(x - 24, y - 18)\nconst turn = Math.atan2(y - 18, x - 24)\n\nif (far < 4) return 3\nif (far < 15 && Math.cos(turn * 8) > 0.3) return 1\nif (Math.round(far) === 17) return 2\nreturn 0` };
    const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const paint = () => { pre.innerHTML = esc(ta.value).replace(/(\/\/[^\n]*)|\b(const|let|if|else|return|for|while|function)\b|\b(Math\.\w+)|\b(\d+(?:\.\d+)?)\b/g, (m, c, k, f, n) => c ? `<s>${m}</s>` : k ? `<b>${m}</b>` : f ? `<u>${m}</u>` : n ? `<i>${m}</i>` : m) + '\n'; pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; };
    let grid = [], raf = 0, job = null, ran = false;
    const draw = k => { const W = cv.clientWidth, s = W / C, c = K.size(cv, W, s * R), by = [[], [], []]; grid.forEach(([x, y, v, o]) => { if (o <= k) by[v - 1].push([x, y]); }); by.forEach((l, i) => l.length && K.crosses(c, l, s, COL[i])); };
    const sew = () => { cancelAnimationFrame(raf); if (K.reduced) return draw(2); const t0 = performance.now(); (function f(t){ const k = (t - t0) / 900; draw(k); if (k < 1.1) raf = requestAnimationFrame(f); })(t0); };
    const tell = (t, bad) => { out.textContent = t; out.classList.toggle('bad', !!bad); };
    /* the code runs in a worker, so an endless loop can be stopped without freezing the page */
    const run = () => { ran = true; job?.stop(); const url = URL.createObjectURL(new Blob([`onmessage=e=>{try{const f=new Function('x','y',e.data.code),g=[],t=performance.now();for(let y=0;y<${R};y++)for(let x=0;x<${C};x++){const v=Math.round(Number(f(x,y)))||0;if(v>0)g.push([x,y,(v-1)%3+1])}postMessage({g,ms:performance.now()-t})}catch(x){postMessage({err:x.name+': '+x.message})}}`], { type: 'text/javascript' }));
      const w = new Worker(url), stop = () => { clearTimeout(id); w.terminate(); URL.revokeObjectURL(url); }, id = setTimeout(() => { stop(); tell('Stopped after one second. Is there a loop that never ends?', 1); }, 1000); job = { stop };
      w.onmessage = ({ data: d }) => { stop(); if (d.err) return tell(d.err, 1); grid = d.g.map(q => [...q, q[0] / C * .6 + q[1] / R * .4]); tell(`${grid.length} stitches from ${C * R} calls, in ${d.ms.toFixed(1)} ms`); sew(); };
      w.onerror = () => { stop(); tell('This browser blocked the code from running.', 1); }; w.postMessage({ code: ta.value }); };
    const load = k => { ta.value = P[k]; ta.scrollTop = 0; paint(); pick.forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k)); };
    pick.forEach(b => b.addEventListener('click', () => { load(b.dataset.p); run(); }));
    ta.addEventListener('input', () => { paint(); pick.forEach(b => b.setAttribute('aria-pressed', false)); }); ta.addEventListener('scroll', paint);
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    $('.btn', loom).addEventListener('click', run); let W = 0; addEventListener('resize', () => { if (cv.clientWidth !== W) { W = cv.clientWidth; draw(2); } });
    load('diamond'); new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); if (!ran) run(); } }, { threshold: .25 }).observe(cv);
  }

  /* ---------- follow one order ---------- */
  const trip = $('.trip'); if (trip) {
    const li = $$('li', trip), say = $('.trip-say'), pick = $$('[data-o]'); let run = 0;
    const base = [['Sends what you want and how many. The price stays out of it.', "place_order({\n  item: 'sunscreen',\n  quantity: 2\n})"], ['Passes the call on. There is no other way to write an order.', 'POST /rpc/place_order'], ['Locks the stock, checks it, then works out the total itself.', 'stock  8 → 6\ntotal  2 × 500 = 1000'], ['The order appears with its own history of every change.', "status: 'pending'"]];
    const S = {
      buy: { s: base, end: 'The order is saved. Everything in the database step happens together, or not at all.' },
      cheat: { s: [['Someone edits the page and slips in a price of 1 taka.', "place_order({\n  item: 'sunscreen',\n  quantity: 2,\n  price: 1\n})"], base[1], ['Never reads that price. It uses the one in its own table.', 'stock  8 → 6\ntotal  2 × 500 = 1000'], base[3]], end: 'The trick fails. The shopper still pays the real price.' },
      out: { s: [['Asks for 2, but another shopper just took all but one.', base[0][1]], base[1], ['Sees the stock is too low and refuses. Nothing is saved.', 'stock  1\nINSUFFICIENT_STOCK'], ['No order arrives, so nobody packs a box they cannot fill.', 'no new orders']], bad: 2, end: 'The shopper is told that only 1 is left, and the stock count stays right.' } };
    const wait = ms => new Promise(r => setTimeout(r, K.reduced ? 0 : ms));
    const go = async k => { const me = ++run, o = S[k]; pick.forEach(b => b.setAttribute('aria-pressed', b.dataset.o === k)); trip.style.setProperty('--k', 0); say.textContent = '';
      li.forEach((l, i) => { l.className = 'wait'; $('p', l).textContent = o.s[i][0]; $('code', l).textContent = o.s[i][1]; }); await wait(450);
      for (let i = 0; i < 4; i++) { if (me !== run) return; trip.style.setProperty('--k', o.bad < i ? (o.bad + 1) / 4 : (i + 1) / 4); li[i].className = i === o.bad ? 'bad' : ''; await wait(950); } if (me === run) say.textContent = o.end; };
    pick.forEach(b => b.addEventListener('click', () => go(b.dataset.o)));
    if (!K.reduced) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); if (!run) go('buy'); } }, { threshold: .35 }).observe(trip);
  }

  /* ---------- checks on this very page ---------- */
  const tests = $('.tests'); if (tests) {
    const li = $$('li', tests).slice(0, 5), say = $('.tests-say'), fix = $('[data-t=fix]'), link = $$('.top nav a').find(a => a.pathname.endsWith('/education/')), RUN = 'M0 8H300', CUT = 'M0 8H118q16 1 12 11M300 8H186q-15 1-11 12'; let turn = 0;
    const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const checks = [
      async () => { const a = $$('.top nav a'), r = await Promise.all(a.map(x => fetch(x.href, { cache: 'no-store' }).then(y => y.ok, () => false))), n = r.filter(Boolean).length; return [n === a.length, n === a.length ? `all ${n} open` : `${a.length - n} of ${a.length} does not open`]; },
      () => { const s = getComputedStyle(document.body), a = lum(s.color), b = lum(s.backgroundColor), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); return [k >= 4.5, k >= 4.5 ? 'clear to read' : 'too faint to read']; },
      () => { const n = $$('h1').length; return [n === 1, n === 1 ? 'one title' : `${n} titles`]; },
      () => { const b = $$('button').filter(x => !x.hidden), n = b.filter(x => (x.textContent.trim() || x.getAttribute('aria-label'))).length; return [n === b.length, n === b.length ? `all ${n} are clear` : `${b.length - n} of ${b.length} unclear`]; },
      () => { const n = document.documentElement.scrollWidth - document.documentElement.clientWidth; return [n <= 0, n <= 0 ? 'nothing is cut off' : 'part of it is cut off']; }];
    const run = async () => { const me = ++turn; let bad = 0; say.textContent = 'Checking this page now.'; li.forEach(l => { l.className = ''; $('path', l).setAttribute('d', RUN); l.lastElementChild.textContent = 'waiting'; });
      for (let i = 0; i < 5; i++) { const [ok, t] = await checks[i](); if (me !== turn) return; li[i].className = ok ? 'ok' : 'no'; $('path', li[i]).setAttribute('d', ok ? RUN : CUT); li[i].lastElementChild.textContent = (ok ? 'Good: ' : 'Problem: ') + t; bad += !ok; await new Promise(r => setTimeout(r, K.reduced ? 0 : 380)); if (me !== turn) return; }
      say.textContent = bad ? `Found ${bad === 1 ? 'the problem' : bad + ' problems'}. I would fix this before any visitor sees it.` : 'Everything works. This page is ready for visitors.'; };
    const mend = () => { document.body.style.removeProperty('--ink'); link.setAttribute('href', K.ROOT + 'education/'); fix.hidden = true; };
    $$('[data-t]').forEach(b => b.addEventListener('click', () => { const t = b.dataset.t; if (t !== 'run') mend(); if (t === 'ink') document.body.style.setProperty('--ink', '#3F7480'); if (t === 'link') link.setAttribute('href', K.ROOT + 'missing-page/'); if (t === 'ink' || t === 'link') fix.hidden = false; if (t === 'fix') $('[data-t=run]').focus(); run(); }));
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); if (!turn) run(); } }, { threshold: .4 }).observe(tests);
  }

  /* ---------- a strip that sorts itself ---------- */
  const sorter = $('.sorter'); if (sorter) {
    const cv = $('canvas', sorter.closest('.band')), out = $('output', sorter), col = n => getComputedStyle(document.body).getPropertyValue(n).trim(), A = col('--th1'), B = col('--th2'), NAME = { quick: 'Quick sort', merge: 'Merge sort', bubble: 'Bubble sort' }; let raf = 0;
    /* each sort writes down every change it makes, then the changes are replayed */
    const sorts = {
      bubble: (a, put, less) => { for (let n = a.length; n > 1; n--) { let moved = false; for (let i = 1; i < n; i++) if (less(a[i], a[i - 1])) { const t = a[i]; put(i, a[i - 1]); put(i - 1, t); moved = true; } if (!moved) break; } },
      quick: (a, put, less) => { const go = (l, h) => { if (l >= h) return; const v = a[(l + h) >> 1]; let i = l, j = h; while (i <= j) { while (less(a[i], v)) i++; while (less(v, a[j])) j--; if (i <= j) { const t = a[i], u = a[j]; if (i !== j) { put(i, u); put(j, t); } i++; j--; } } go(l, j); go(i, h); }; go(0, a.length - 1); },
      merge: (a, put, less) => { const go = (l, h) => { if (h - l < 2) return; const m = (l + h) >> 1; go(l, m); go(m, h); const L = a.slice(l, m), R = a.slice(m, h); let i = 0, j = 0; for (let k = l; k < h; k++) put(k, j >= R.length || (i < L.length && !less(R[j], L[i])) ? L[i++] : R[j++]); }; go(0, a.length); } };
    const run = k => { cancelAnimationFrame(raf); cv._busy = true; const W = cv.clientWidth, s = 7, n = Math.floor(W / s), ph = cv._phase || 0, a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      const show = a.slice(), steps = []; let cmp = 0; sorts[k](a, (i, v) => { a[i] = v; steps.push([i, v]); }, (x, y) => { cmp++; return x < y; });
      const draw = hot => { const c = K.size(cv, W, 63), one = [], two = []; if (hot >= 0) { c.fillStyle = '#FF5A1F'; c.fillRect(hot * s, 0, s, 63); } show.forEach((v, x) => { for (let y = 0; y < 9; y++) { const q = K.PAT[0](v + ph, y); if (q) (q === 1 ? one : two).push([x, y]); } }); K.crosses(c, one, s, A); K.crosses(c, two, s, B); };
      const end = () => { out.textContent = `${NAME[k]}: ${n} columns, ${cmp.toLocaleString('en')} comparisons.`; cv._c = null; cv._busy = false; };
      $$('[data-s]', sorter).forEach(b => b.setAttribute('aria-pressed', b.dataset.s === k)); if (K.reduced) { steps.forEach(([i, v]) => show[i] = v); draw(-1); return end(); }
      out.textContent = `${NAME[k]} is running.`; let at = 0, t0 = 0; const ms = k === 'bubble' ? 5200 : 2600; draw(-1);
      raf = requestAnimationFrame(function f(t){ t0 ||= t + 450; const to = Math.min(steps.length, Math.floor(Math.max(0, t - t0) / ms * steps.length)); let h = -1; while (at < to) { const [i, v] = steps[at++]; show[i] = v; h = i; } draw(h); if (at < steps.length) raf = requestAnimationFrame(f); else { draw(-1); end(); } }); };
    $$('[data-s]', sorter).forEach(b => b.addEventListener('click', () => run(b.dataset.s)));
  }

  /* ---------- the message as data ---------- */
  const wire = $('.wire pre'); if (wire) {
    const form = $('#cform'), esc = t => JSON.stringify(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const show = () => { const d = new FormData(form), miss = ['name', 'email', 'msg'].filter(k => !form.elements[k].checkValidity()).map(k => k === 'msg' ? 'message' : k);
      wire.innerHTML = '{\n' + [['name', d.get('name')], ['email', d.get('email')], ['need', d.get('need')], ['message', d.get('msg')]].map(([k, v]) => `  <b>"${k}"</b>: <i>${esc(v)}</i>`).join(',\n') + `,\n  <b>"ready"</b>: <u>${!miss.length}</u>\n}` + (miss.length ? `\n<u>// still needs: ${miss.join(', ')}</u>` : `\n<u>// press the button, ${form.dataset.key ? 'it comes to my inbox' : 'your email app opens'}</u>`); };
    form.addEventListener('input', show); show();
  }
});
