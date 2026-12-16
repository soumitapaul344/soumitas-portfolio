/* Status bar, shell and inspector. Every number shown here is read from the browser, none is made up. */
(() => {
'use strict';
const $ = s => document.querySelector(s), page = document.body.dataset.page, path = page === 'home' ? '~/' : '~/' + page;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const PAGES = ['home', 'work', 'fullstack', 'haorgrix', 'education', 'research', 'contact'];
$('.top .me').append(el('i', { textContent: path, ariaHidden: 'true' }));

/* ---------- status bar ---------- */
const num = c => el('span', { className: 'num ' + c });
const bSh = el('button', { type: 'button' }, el('b', { textContent: '>_' }), 'Terminal'), bIn = el('button', { type: 'button' }, el('b', { textContent: '{ }' }), 'Inspect');
bSh.setAttribute('aria-expanded', 'false'); bIn.setAttribute('aria-pressed', 'false'); bSh.title = 'Press /'; bIn.title = 'Press i';
const xy = num('wide'), fps = num('wide'), load = num('wide'), pct = num('');
const bar = el('div', { className: 'bar' }, bSh, bIn, el('span', { className: 'gap' }), xy, load, fps, pct); document.body.append(bar);
const scroll = () => { const h = document.documentElement.scrollHeight - innerHeight; pct.textContent = (h > 0 ? Math.round(Math.min(1, scrollY / h) * 100) : 100) + '%'; };
addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll); scroll();
addEventListener('load', () => setTimeout(() => { const n = performance.getEntriesByType('navigation')[0]; if (n) load.textContent = 'loaded in ' + Math.round(n.loadEventEnd) + ' ms'; scroll(); }));
let f = 0, t0 = performance.now(); (function beat(t){ f++; if (t - t0 > 1000) { fps.textContent = Math.round(f * 1000 / (t - t0)) + ' fps'; f = 0; t0 = t; } requestAnimationFrame(beat); })(t0);

/* ---------- garment tag: hangs from the status bar, sways as you scroll, tucks away while you read ---------- */
if (page !== 'contact') {
  const pix = el('canvas', { width: 20, height: 20 }), face = el('button', { className: 'face', type: 'button', ariaLabel: 'Show contact tag' }, pix), copy = el('button', { className: 'copy', type: 'button', textContent: 'Copy email' });
  const tag = el('aside', { className: 'tag', ariaLabel: 'Open to work' }, face, el('span', { className: 'tag-in' }, el('b', { textContent: 'Soumita' }), el('span', { className: 'tag-on', textContent: 'open to work' }), copy)); document.body.append(tag);
  const im = new Image(); im.onload = () => pix.getContext('2d').drawImage(im, 290, 185, 360, 360, 0, 0, 20, 20); im.src = '/assets/img/me.jpg';
  const mail = 'soumitapaul344@gmail.com'; let back;
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(mail); copy.textContent = 'Copied'; copy.classList.add('done'); } catch { copy.textContent = mail; } clearTimeout(back); back = setTimeout(() => { copy.textContent = 'Copy email'; copy.classList.remove('done'); }, 2200); });
  face.addEventListener('click', () => tag.classList.toggle('held'));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let lastY = scrollY, vel = 0, ang = 0, live = false;
  const sway = () => { vel += -ang * .06; vel *= .93; ang += vel; tag.style.setProperty('--sway', ang.toFixed(2) + 'deg'); if (Math.abs(ang) + Math.abs(vel) > .03) requestAnimationFrame(sway); else live = false; };
  const tuck = () => tag.classList.toggle('tucked', innerWidth < 700 || scrollY > innerHeight * .5 && scrollY + innerHeight < document.documentElement.scrollHeight - 160);
  addEventListener('scroll', () => { const d = scrollY - lastY; lastY = scrollY; tuck(); if (calm) return; vel += Math.max(-1, Math.min(1, d / 90)); if (!live) { live = true; requestAnimationFrame(sway); } }, { passive: true }); tuck();
}

/* ---------- inspector: the back of the cloth, for real elements ---------- */
const lens = el('div', { className: 'lens', ariaHidden: 'true' }), tip = el('p'); lens.append(tip); document.body.append(lens);
let X = -1, Y = -1;
const toHex = v => { const m = v.match(/[\d.]+/g); return !m || +m[3] === 0 ? '' : '#' + m.slice(0, 3).map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase(); };
const look = () => { if (!document.body.classList.contains('inspect') || X < 0) return;
  let n = document.elementFromPoint(X, Y); if (!n || n.closest('.bar,.shell,.tag')) { lens.classList.remove('on'); return; }
  n = n.closest('.stitched') || n; const r = n.getBoundingClientRect(), s = getComputedStyle(n); let b = n, bg = ''; while (b && !(bg = toHex(getComputedStyle(b).backgroundColor))) b = b.parentElement;
  lens.classList.add('on'); lens.classList.toggle('up', r.bottom > innerHeight - 130 && r.top > 110); lens.classList.toggle('rt', r.left > innerWidth * .6);
  Object.assign(lens.style, { transform: `translate(${r.left}px,${r.top}px)`, width: r.width + 'px', height: r.height + 'px' });
  const cls = [...n.classList].slice(0, 2).map(c => '.' + c).join(''), sw = c => { const i = el('i'); i.style.background = c; return [i, c]; };
  tip.replaceChildren(el('em', { textContent: n.tagName.toLowerCase() + cls }), `  ${Math.round(r.width)} × ${Math.round(r.height)}`, el('br'), `${s.fontFamily.split(',')[0].replace(/["']/g, '')} ${s.fontWeight}, ${Math.round(parseFloat(s.fontSize))}px`, el('br'), ...sw(toHex(s.color)), ...(bg ? sw(bg) : [])); };
addEventListener('pointermove', e => { X = e.clientX; Y = e.clientY; xy.textContent = `x ${Math.round(X)}  y ${Math.round(Y + scrollY)}`; look(); }, { passive: true });
addEventListener('pointerdown', e => { X = e.clientX; Y = e.clientY; look(); }, { passive: true }); addEventListener('scroll', look, { passive: true });
const inspect = () => { const on = document.body.classList.toggle('inspect'); bIn.setAttribute('aria-pressed', on); if (!on) lens.classList.remove('on'); return on; };
bIn.addEventListener('click', inspect);

/* ---------- shell ---------- */
const log = el('div', { className: 'log', role: 'log', tabIndex: 0 }), input = el('input', { autocomplete: 'off', autocapitalize: 'off', spellcheck: false, ariaLabel: 'Terminal command' });
const form = el('form', {}, el('span', { textContent: path + ' $' }), input), shell = el('section', { className: 'shell', ariaLabel: 'Terminal' }, log, form); bar.before(shell);
const say = (t, c = '') => { log.append(el('p', { className: c }, t)); log.scrollTop = 1e6; };
const go = n => { say('opening ' + n); setTimeout(() => n === page ? location.reload() : window.Move.go(n), 260); };
const CMD = {
  help: ['what you can type', () => say(Object.entries(CMD).map(([k, v]) => k.padEnd(10) + v[0]).join('\n'))],
  ls: ['list the pages', () => say(PAGES.map(p => (p === page ? '* ' : '  ') + p).join('\n'))],
  cd: ['go to a page, as in cd work', a => { const n = (a || 'home').replace(/^[~./]+|\/+$/g, '') || 'home'; PAGES.includes(n) ? go(n) : say(`cd: no page called ${n}. Try ls`, 'bad'); }],
  inspect: ['see how this page is built', () => say(inspect() ? 'Inspector on. Move over anything on the page.' : 'Inspector off.')],
  stats: ['what this page costs to load', () => { const r = performance.getEntriesByType('resource'), k = r.reduce((s, e) => s + (e.decodedBodySize || 0), 0); say(`${document.querySelectorAll('*').length} elements\n${r.length} files, ${Math.round(k / 1024)} KB from this site\n0 frameworks, 0 trackers`); }],
  source: ['read the script behind this panel', () => { const a = el('a', { href: '/assets/tech.js', target: '_blank', textContent: '/assets/tech.js' }); say(a); }],
  time: ['what time it is for me', () => say(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'long', hour: '2-digit', minute: '2-digit' }) + ' in Sylhet')],
  clear: ['empty this window', () => log.replaceChildren()],
  exit: ['close the terminal', () => toggle(false)],
};
const past = []; let at = 0;
const toggle = on => { shell.classList.toggle('on', on); bSh.setAttribute('aria-expanded', on); if (on) { if (!log.childElementCount) say('This terminal works. Type help, or try cd work.'); input.focus({ preventScroll: true }); } else bSh.focus({ preventScroll: true }); };
bSh.addEventListener('click', () => toggle(!shell.classList.contains('on'))); $('.prompt')?.addEventListener('click', () => toggle(true));
form.addEventListener('submit', e => { e.preventDefault(); const v = input.value.trim(); input.value = ''; if (!v) return; past.push(v); at = past.length; say('$ ' + v, 'you'); const [c, a] = v.toLowerCase().split(/\s+/);
  if (Object.hasOwn(CMD, c)) CMD[c][1](a); else if (PAGES.includes(c)) go(c); else say(`${c}: command not found. Type help`, 'bad'); });
input.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1))); input.value = past[at] || ''; }
  if (e.key === 'Tab' && input.value && !e.shiftKey) { const [c, a] = input.value.split(/\s+/), hit = (a === undefined ? Object.keys(CMD) : PAGES).find(k => k.startsWith(a ?? c)); if (hit) { e.preventDefault(); input.value = a === undefined ? hit : c + ' ' + hit; } } });
addEventListener('keydown', e => { if (e.key === 'Escape' && shell.classList.contains('on')) return toggle(false); if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select')) return; if (e.key === '/') { e.preventDefault(); toggle(true); } else if (e.key === 'i') inspect(); });
})();
