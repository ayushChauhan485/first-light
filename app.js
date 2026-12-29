const D = window.DETAILS, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const svg = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
$$('[data-t]').forEach(n => n.textContent = D[n.dataset.t]);
$('.lower').textContent = D.greeting.replace(/^(?!I\b)./, ch => ch.toLowerCase());
document.title = `For ${D.to}`;

/* ---------- moving between scenes ---------- */
const scenes = $$('.scene'); let now = 0, timer;
function keepClear() { // lanterns fade while they pass behind words
  World.quiet(now > 1 && now !== 5 ? [...scenes[now].querySelectorAll('h1,h2,p,.main,.row,#stars')].map(n => n.getBoundingClientRect()) : []);
}
function go(i) {
  clearTimeout(timer); now = i; document.body.dataset.scene = i; World.go(i); Sound.scene(i);
  scenes.forEach((s, k) => { s.classList.toggle('on', k === i); s.inert = k !== i; });
  scenes[i].scrollTop = 0; $('#back').hidden = i === 0; World.homes(i > 1 ? 10 : 0);
  if (i === 0) { $('#lamp').classList.remove('lit'); World.glow(0); }
  if (i === 1) countdown();
  if (i === 2) { World.release(innerWidth < 700 ? 46 : 80); Sound.play('midnight'); }
  if (i === 3) { hang(); Sound.play('photos'); }
  if (i === 5) fold();
  if (i === 6) { World.release(10); Sound.play('sunrise'); }
  keepClear(); setTimeout(keepClear, 2700);
}
$$('.next').forEach(b => b.onclick = () => { Sound.play('tap'); go(now + 1); });
$('#back').onclick = () => { Sound.play('tap'); go(now === 2 ? 0 : now - 1); };
$('#skip').onclick = () => go(2);
$('#lamp').onclick = () => {
  const l = $('#lamp'); if (l.classList.contains('lit')) return;
  const r = l.getBoundingClientRect(); World.lampAt = [r.left + r.width / 2, r.top + r.height * .66];
  l.classList.add('lit'); World.glow(1); Sound.play('lamp'); timer = setTimeout(() => go(1), 2300);
};

/* ---------- countdown: a lamp overhead and a home across the lake, each second ---------- */
const SHAPES = ['M-15 12Q-19 34-12 52H12Q19 34 15 12Z', 'M0 10C26 14 26 50 0 54-26 50-26 14 0 10Z', 'M-9 12L-17 32-9 54H9L17 32 9 12Z'];
function stringUp() {
  const W = innerWidth, lit = $$('#string .lit').length, s = Math.max(.56, Math.min(1.15, W / 760)), sag = Math.min(150, 70 + W * .06), box = $('#string'); box.replaceChildren(svg('path', { d: `M-20 10Q${W / 2} ${10 + sag * 2} ${W + 20} 10` }));
  for (let i = 0; i < 10; i++) {
    const t = (i + .5) / 10, x = -20 + (W + 40) * t, y = 10 + sag * 4 * t * (1 - t), g = svg('g', { transform: `translate(${x} ${y}) scale(${s})` });
    g.append(svg('path', { class: 'b', d: SHAPES[i % 3] }), svg('path', { class: 'k', d: 'M-1 0H1V6H8V13H-8V6H-1Z' })); if (i < lit) g.classList.add('lit'); box.append(g);
  }
}
function countdown() {
  let n = 10; const show = () => $('#count').replaceChildren(el('span', { textContent: n }));
  $$('#string g').forEach(l => l.classList.remove('lit')); show();
  const step = () => {
    $$('#string g')[10 - n].classList.add('lit'); World.homes(11 - n); Sound.play('tick', 10 - n); n--;
    if (n) { show(); timer = setTimeout(step, 1000); } else timer = setTimeout(() => go(2), 700);
  };
  timer = setTimeout(step, 1500);
}

/* ---------- photos on the line ---------- */
const LEAN = [['10px', '-2.4deg'], ['34px', '1.8deg'], ['4px', '-1.2deg'], ['38px', '2.6deg'], ['14px', '-1.9deg']]; let shown = 0;
D.photos.forEach((p, i) => {
  const b = el('button', { className: 'print' }); b.style.setProperty('--y', LEAN[i % 5][0]); b.style.setProperty('--r', LEAN[i % 5][1]);
  b.append(p.src ? el('img', { src: p.src, alt: '' }) : el('div', { className: 'blank', textContent: `Photo ${i + 1}` }), el('span', { textContent: p.caption }));
  b.onclick = () => { if (p.src) { enlarge(i); Sound.play('flip'); $('#big').showModal(); } }; $('#track').append(b);
});
function hang() {
  const box = $('#track svg'), W = $('#track').offsetWidth, pegs = $$('.print').map(p => [p.offsetLeft + p.offsetWidth / 2, p.offsetTop - 3]); if (!pegs.length) return;
  const pts = [[-10, 6], ...pegs, [W + 10, 6]]; let d = `M${pts[0]}`; box.replaceChildren();
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + Math.min(34, (b[0] - a[0]) * .13)]; d += `Q${q} ${b}`;
    const free = (b[0] - a[0]) > 60 ? [.5] : []; for (const t of free) { const f = k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * q[k] + t * t * b[k]; box.append(svg('circle', { cx: f(0), cy: f(1) + 5, r: 4 })); }
  }
  box.prepend(svg('path', { d }));
}
let wasAt = 0, settle;
$('#line').addEventListener('scroll', e => { // prints swing as the line is pulled
  const x = e.target.scrollLeft, v = Math.max(-5, Math.min(5, (x - wasAt) * .28)); wasAt = x; $('#track').style.setProperty('--sw', v + 'deg');
  clearTimeout(settle); settle = setTimeout(() => $('#track').style.setProperty('--sw', '0deg'), 70);
}, { passive: true });
const withPic = D.photos.map((p, i) => p.src ? i : -1).filter(i => i >= 0);
function enlarge(i) { shown = i; const im = $('#big img'); im.src = D.photos[i].src; im.alt = D.photos[i].caption; $('#big p').textContent = D.photos[i].caption; }
const turn = k => { Sound.play('flip'); enlarge(withPic[(withPic.indexOf(shown) + k + withPic.length) % withPic.length]); };
$('#prev').onclick = () => turn(-1); $('#nxt').onclick = () => turn(1); $('#shut').onclick = () => $('#big').close();
$('#big').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close(); };
$('#big').onkeydown = e => { if (e.key === 'ArrowLeft') turn(-1); if (e.key === 'ArrowRight') turn(1); };

/* ---------- wishes: a heart made of six stars ---------- */
const P = [[160, 75, 'd'], [225, 30, 'r'], [285, 95, 'r'], [160, 230, 'b'], [35, 95, 'l'], [95, 30, 'l']];
const lines = P.map((p, i) => { const q = P[(i + 1) % 6], l = svg('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], pathLength: 1 }); $('#stars svg').append(l); return l; });
const tags = [], stars = P.map((p, i) => {
  const b = el('button'), tag = el('span', { className: 'tag ' + p[2], textContent: D.wishes[i] }); b.setAttribute('aria-label', `Star ${i + 1}`); tag.setAttribute('aria-hidden', 'true');
  for (const n of [b, tag]) { n.style.left = p[0] / 3.2 + '%'; n.style.top = p[1] / 2.6 + '%'; }
  b.onclick = () => {
    Sound.play('star', i); b.classList.add('on'); tag.classList.add('on'); $('#wish').className = ''; $('#wish').textContent = D.wishes[i];
    lines.forEach((l, k) => l.classList.toggle('on', stars[k].classList.contains('on') && stars[(k + 1) % 6].classList.contains('on')));
    if (stars.every(s => s.classList.contains('on'))) { if ($('#wished').hidden) Sound.play('heart'); $('#stars').classList.add('done'); $('#wished').hidden = false; } keepClear();
  };
  $('#stars').append(b, tag); tags.push(tag); return b;
});
function dimStars() { [...stars, ...lines, ...tags].forEach(n => n.classList.remove('on')); $('#stars').classList.remove('done'); $('#wished').hidden = true; $('#wish').className = 'hint'; $('#wish').textContent = 'Each star is holding a wish for you. Tap them all.'; }

/* ---------- letter: one sheet, folded in three ---------- */
const words = () => [`Dear ${D.to},`, ...D.letter, D.from].map(t => el('p', { textContent: t }));
$('#letter').append(...words()); $('#seal').textContent = D.from[0];
$$('.face').forEach(f => { const s = el('div', { className: 'sheet' }); s.append(...words()); f.append(s); });
function fold() {
  if (!$('#letter').hidden) return; const sheets = $$('.face .sheet'); sheets.forEach(s => { s.style.marginTop = 0; s.style.height = ''; });
  const h = Math.ceil(sheets[0].offsetHeight / 3); $('#note').style.setProperty('--h', h + 'px'); sheets.forEach((s, i) => { s.style.height = h * 3 + 'px'; s.style.marginTop = -i * h + 'px'; }); $('#letter').style.minHeight = h * 3 + 'px';
}
$('#folded').onclick = () => {
  $('#note').classList.add('open'); Sound.play('letter');
  timer = setTimeout(() => { $('#note').hidden = true; $('#letter').hidden = $('#read').hidden = false; }, World.calm ? 0 : 1750);
};
function refold() { $('#note').hidden = false; $('#note').classList.remove('open'); $('#letter').hidden = $('#read').hidden = true; }

/* ---------- ending ---------- */
$('#again').onclick = () => { dimStars(); refold(); go(0); };
scenes[6].onclick = e => { if (!e.target.closest('a,button')) { World.send(e.clientX, e.clientY); Sound.play('lantern'); } };

/* ---------- sound button ---------- */
function soundLabel() { $('#sound').classList.toggle('off', Sound.off); $('#sound span').textContent = Sound.off ? 'Sound off' : 'Sound on'; }
$('#sound').onclick = () => { Sound.toggle(); soundLabel(); }; soundLabel();

function relayout() { stringUp(); hang(); fold(); keepClear(); }
addEventListener('resize', relayout); document.fonts?.ready.then(relayout);
stringUp(); dimStars(); go(0);
