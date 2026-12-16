/* Full stack: an editor whose code really runs. Work: one Skin Theory order, replayed step by step. */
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
});
