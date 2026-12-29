/* The landscape behind every scene: one lake, one night, one sunrise. */
const World = (() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cv = document.querySelector('#world'), c = cv.getContext('2d'), TAU = Math.PI * 2;
  const rnd = Math.random, hash = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
  // sky top, sky middle, horizon, far peaks, middle hills, shore, water far, water near, foreground
  const PAL = [
    '061c23 0e3640 2f6a68 2a5a5d 1a444a 0b2a31 225457 07191f 04141a',
    '04151b 0a2c35 215558 1f4a4e 133a3f 081f26 17444a 05141a 030f14',
    '0a2330 3d3c4e b8623f 6b4850 3c3643 14222c 8a5140 0d1c26 08131b',
    '0a2932 1b4a53 4f8479 37686a 215056 0d3038 336a69 08222a 051a20',
    '020d13 061f28 164a4d 173f45 0e2e35 061b22 113a3f 030f14 020a0e',
    '19323f 5c5666 cf8d74 876a72 56505f 22303c a77a70 17262f 0e1a22',
    '7dbabb fbdfb4 ffb37c e8a380 bf7a66 5b4950 ffcf9c 6ea5a3 33303a'
  ].map(p => p.split(' ').map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))));
  const MOON = [[.17, .2], [.2, .3], [.24, .13], [.8, .1], [.87, .16], [.9, .2], [.96, .42]];
  const col = PAL[0].map(a => [...a]), css = (a, o = 1) => `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${o})`;
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

  let W, H, HZ, scene = 0, cam = 0, last = 0, night = 1, sun = 0, homes = 0, glow = 0, glowTo = 0, px = 0, pxTo = 0, quiet = [], moon = [...MOON[0]], shot = null;
  const stars = Array.from({ length: 190 }, () => ({ x: rnd(), y: rnd() ** 1.3, r: rnd() ** 3 * 1.5 + .45, p: rnd() * 6 }));
  const flies = Array.from({ length: 22 }, () => ({ x: rnd(), y: rnd(), p: rnd() * 6, s: .3 + rnd() * .7 }));
  const reeds = Array.from({ length: 34 }, (_, i) => ({ x: rnd() ** 1.6, h: .5 + rnd() * .5, p: rnd() * 6, side: i % 2, head: rnd() > .55 }));
  const windows = Array(10).fill(0);
  let lanterns = [];

  /* sprites drawn once */
  const sprite = (w, h, fn) => { const s = document.createElement('canvas'); s.width = w; s.height = h; fn(s.getContext('2d')); return s; };
  const halo = sprite(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,190,110,.9)'); r.addColorStop(.25, 'rgba(255,150,80,.35)'); r.addColorStop(1, 'rgba(255,138,76,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const lamp = [[46, 30, 78], [38, 34, 92], [54, 34, 66]].map(([a, b, h]) => sprite(260, 280, g => {
    g.translate(130, 140); g.drawImage(halo, -130, -120, 260, 260);
    const f = g.createLinearGradient(0, -h * .7, 0, h * .6); f.addColorStop(0, '#c4481d'); f.addColorStop(.45, '#ff8a4c'); f.addColorStop(.85, '#ffd98f'); f.addColorStop(1, '#fff3d3');
    const body = new Path2D(`M${-a} ${-h * .4}C${-a} ${-h * .82} ${a} ${-h * .82} ${a} ${-h * .4}C${a} ${h * .1} ${b} ${h * .3} ${b} ${h * .55}Q0 ${h * .66} ${-b} ${h * .55}C${-b} ${h * .3} ${-a} ${h * .1} ${-a} ${-h * .4}Z`);
    g.fillStyle = f; g.fill(body); g.clip(body);
    g.strokeStyle = 'rgba(150,50,20,.28)'; g.lineWidth = 2;
    for (const k of [-.5, 0, .5]) { g.beginPath(); g.moveTo(a * k * .5, -h * .75); g.quadraticCurveTo(a * k * 1.5, -h * .1, b * k * 1.15, h * .6); g.stroke(); }
    g.drawImage(halo, -40, h * .05, 80, 80);
  }));
  const bough = sprite(1040, 520, g => {
    g.scale(2, 2); g.lineCap = 'round'; g.strokeStyle = '#030f14';
    const branch = (x, y, a, len, w) => {
      const n = Math.round(len / 5);
      for (let i = 0; i < n; i++) {
        const k = i / n, nx = x + Math.cos(a) * 5, ny = y + Math.sin(a) * 5; g.lineWidth = w * (1 - k) + .8; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        g.lineWidth = 1; for (const s of [-1, 1]) for (let j = 0; j < 2; j++) { const t = a + s * (.55 + rnd() * .55), l = (15 + rnd() * 9) * (1 - k * .45); g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(t) * l, ny + Math.sin(t) * l); g.stroke(); }
        if (w > 3 && i % 9 === 5) branch(nx, ny, a + (i % 2 ? .6 : -.45), len * .42 * (1 - k * .5), w * .45);
        x = nx; y = ny; a += .006;
      }
    };
    branch(-10, 16, .16, 430, 7); branch(-10, 70, .5, 230, 5);
  });

  const smooth = (x, s) => ((Math.sin(x + s) + .5 * Math.sin(x * 2.1 + s * 2.3) + .25 * Math.sin(x * 4.7 + s * 1.7)) / 1.75 + 1) / 2;
  const peaks = (x, s) => .55 * (1 - Math.abs(Math.sin(x * .8 + s))) + .28 * (1 - Math.abs(Math.sin(x * 1.9 + s * 2))) + .12 * (1 - Math.abs(Math.sin(x * 4.3 + s))) + .05 * Math.sin(x * 11);
  function ridge(fn, seed, unit, amp, base, depth, color, fade) {
    const off = cam * depth + px * depth * 26; c.beginPath(); c.moveTo(0, HZ + 1);
    for (let x = 0; x <= W + 6; x += 6) c.lineTo(x, HZ - base - amp * fn((x + off) / unit, seed));
    c.lineTo(W + 6, HZ + 1); const g = c.createLinearGradient(0, HZ - base - amp, 0, HZ); g.addColorStop(0, css(color)); g.addColorStop(1, css(mix(color, col[2], fade))); c.fillStyle = g; c.fill();
  }
  const shoreY = x => HZ - 3 - H * .022 * smooth(x / 210, 4);
  function shore() {
    const off = cam * .5 + px * 14; c.fillStyle = css(col[5]); c.beginPath(); c.moveTo(0, HZ + 1);
    for (let x = 0; x <= W + 6; x += 6) c.lineTo(x, shoreY(x + off));
    c.lineTo(W + 6, HZ + 1); c.fill(); c.beginPath();
    const gap = 15, big = Math.min(1.25, H / 760);
    for (let k = Math.floor(off / gap) - 1; k < (off + W) / gap + 1; k++) {
      if (smooth(k / 9, 1.3) < .42) continue;
      const wx = k * gap + hash(k) * 11, x = wx - off, y = shoreY(wx) + 3, h = (16 + hash(k + 50) * 30) * big, w = h * .23;
      for (let j = 0; j < 4; j++) { const t = y - h * (.12 + j * .2), q = w * (1 - j * .2); c.moveTo(x - q, t); c.lineTo(x, t - h * .32); c.lineTo(x + q, t); }
    }
    c.fill();
  }
  function village(t) {
    const step = Math.min(260, W * .35), shift = (cam - step) * .5 + px * 14, span = W + 80;
    windows.forEach((v, i) => {
      windows[i] = v += ((homes > i ? 1 : 0) - v) * .07;
      const f = (i + .5) / 10 + (hash(i + 9) - .5) * .05, x = (((f * W - shift + 40) % span) + span) % span - 40, s = Math.min(1.2, .72 + W / 2600) * (.9 + hash(i) * .35), y = HZ + 1;
      c.fillStyle = css(mix(col[5], [0, 0, 0], .35)); c.beginPath(); c.moveTo(x - 9 * s, y); c.lineTo(x - 9 * s, y - 11 * s); c.lineTo(x - 11 * s, y - 11 * s); c.lineTo(x, y - 20 * s); c.lineTo(x + 11 * s, y - 11 * s); c.lineTo(x + 9 * s, y - 11 * s); c.lineTo(x + 9 * s, y); c.fill();
      const a = v * (.35 + night * .65); if (a < .02) return;
      c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.drawImage(halo, x - 30 * s, y - 37 * s, 60 * s, 60 * s); c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#ffdc94'; c.fillRect(x - 5 * s, y - 10 * s, 4 * s, 5 * s); c.fillRect(x + 1.2 * s, y - 10 * s, 4 * s, 5 * s);
      for (let j = 0; j < 7; j++) { c.globalAlpha = a * .55 * (1 - j / 7); const q = (7 - j * .5) * s; c.fillRect(x - q / 2 + (calm ? 0 : Math.sin(t * 1.7 + j * 1.3 + i) * 1.8), y + 4 + j * 5, q, 1.7); }
      c.globalAlpha = 1;
    });
  }
  function glitter(x, color, strength, wide, t) {
    c.fillStyle = color;
    for (let i = 0; i < 34; i++) { const k = i / 34, y = HZ + 3 + k ** 1.35 * (H - HZ), w = wide * (.35 + k * 1.1) * (.35 + hash(i) * .65); c.globalAlpha = strength * (1 - k * .75) * (.45 + .55 * Math.abs(Math.sin((calm ? 1 : t * .9) + i * 1.9))); c.fillRect(x - w / 2 + (hash(i + 7) - .5) * wide * .5 * (k + .2), y, w, 1.4 + k * 2.4); }
    c.globalAlpha = 1;
  }

  function lantern(x, y, s) { return { x, y, s, k: Math.floor(rnd() * 3), v: (calm ? 0 : 1) * (16 + s * 62), p: rnd() * 6, a: 0 }; }
  function release(n) {
    for (let i = 0; i < n; i++) {
      const s = .09 + .5 * rnd() ** 3.2;
      lanterns.push(calm ? lantern(rnd() * W, rnd() * HZ, s) : lantern(rnd() * W, (s < .22 ? HZ + 6 + rnd() * H * .16 : H * .8 + rnd() * H * .7), s));
    }
  }
  function drawLantern(l, t) {
    const x = l.x + (calm ? 0 : Math.sin(t * .5 + l.p) * 26 * l.s + Math.sin(t * .13 + l.p) * 22) + px * -30 * l.s, w = 260 * l.s, h = 280 * l.s, sp = lamp[l.k];
    const near = quiet.some(q => x > q.left - 34 && x < q.right + 34 && l.y > q.top - 40 && l.y < q.bottom + 26);
    // a small lantern only appears once it has cleared the far shore
    const up = l.s < .22 ? Math.max(0, Math.min(1, (HZ - 4 - l.y) / 26)) : 1;
    l.a += ((near ? .1 : 1) - l.a) * .05; const a = l.a * up; if (a < .02) return;
    if (l.y < HZ) { const my = HZ + (HZ - l.y) * .42; if (my < H) { c.save(); c.globalAlpha = a * .3; c.translate(x + (calm ? 0 : Math.sin(t * 2 + l.p) * 2), my); c.scale(1, -.7); c.drawImage(sp, -w / 2, -h / 2, w, h); c.restore(); } }
    c.save(); c.globalAlpha = a; c.translate(x, l.y); c.rotate(calm ? 0 : Math.sin(t * .7 + l.p) * .07); c.drawImage(sp, -w / 2, -h / 2, w, h); c.restore();
  }

  function frame(ms) {
    const dt = Math.min((ms - last) / 1000, .05), t = ms / 1000, ease = s => calm ? 1 : 1 - Math.exp(-dt * s); last = ms;
    const target = PAL[scene], dawn = scene === 6;
    col.forEach((a, i) => { for (let j = 0; j < 3; j++) a[j] += (target[i][j] - a[j]) * ease(1.3); });
    cam += (scene * Math.min(260, W * .35) - cam) * ease(1.5); px += (pxTo - px) * ease(2.5);
    night += ((dawn ? 0 : 1) - night) * ease(1.2); sun += ((dawn ? 1 : 0) - sun) * ease(dawn ? .75 : 3); glow += (glowTo - glow) * ease(2.2);
    moon.forEach((v, i) => moon[i] += (MOON[scene][i] - v) * ease(.9));

    let g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, css(col[0])); g.addColorStop(.58, css(col[1])); g.addColorStop(1, css(col[2])); c.fillStyle = g; c.fillRect(0, 0, W, HZ + 2);

    c.fillStyle = '#fbeedb';
    if (night > .02) for (const s of stars) { c.globalAlpha = night * (1 - s.y * .55) * (calm ? .75 : .6 + .4 * Math.sin(t * 1.3 + s.p)); const x = ((s.x * W - cam * .06) % W + W) % W; c.beginPath(); c.arc(x, s.y * HZ * .9, s.r, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    if (scene === 4 && !calm) { if (!shot && rnd() < dt * .3) shot = { x: W * (.1 + rnd() * .5), y: HZ * (.05 + rnd() * .2), k: 0 }; }
    if (shot) { shot.k += dt * 1.3; const k = shot.k, L = Math.min(W, 900) * .3, x = shot.x + k * L * 1.6, y = shot.y + k * L * .5; const q = c.createLinearGradient(x, y, x - L * .5, y - L * .156); q.addColorStop(0, `rgba(255,243,211,${Math.max(0, 1 - k)})`); q.addColorStop(1, 'rgba(255,243,211,0)'); c.strokeStyle = q; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x - L * .5, y - L * .156); c.stroke(); if (k > 1) shot = null; }

    const mx = moon[0] * W, my = moon[1] * H, mr = Math.max(17, Math.min(W, H) * .038);
    if (night > .02) {
      c.globalAlpha = night; g = c.createRadialGradient(mx, my, mr * .5, mx, my, mr * 7); g.addColorStop(0, 'rgba(251,238,219,.13)'); g.addColorStop(1, 'rgba(251,238,219,0)'); c.fillStyle = g; c.fillRect(mx - mr * 7, my - mr * 7, mr * 14, mr * 14);
      c.save(); c.translate(mx, my); c.rotate(-.5); c.fillStyle = '#fdf1dc'; c.beginPath(); c.arc(0, 0, mr, -Math.PI / 2, Math.PI / 2); c.ellipse(0, 0, mr * .52, mr, 0, Math.PI / 2, -Math.PI / 2, true); c.fill(); c.restore(); c.globalAlpha = 1;
    }
    const sr = Math.min(W * .2, H * .115), sy = HZ + sr * 1.4 - sun * (sr * 1.4 + H * .125);
    if (sun > .01) {
      const far = Math.max(W, H) * .62; g = c.createRadialGradient(W / 2, sy, sr * .7, W / 2, sy, far); g.addColorStop(0, `rgba(255,244,214,${.95 * sun})`); g.addColorStop(.3, `rgba(255,222,165,${.45 * sun})`); g.addColorStop(1, 'rgba(255,210,150,0)'); c.fillStyle = g; c.fillRect(0, 0, W, HZ);
      c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(W / 2, sy, sr, 0, TAU); c.fill();
      c.strokeStyle = css(col[5], sun * .8); c.lineWidth = 1.7; c.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const z = 5 + hash(i) * 6, bx = W * (.74 + hash(i + 3) * .2) + (calm ? 0 : Math.sin(t * .12) * 40), by = HZ - H * (.05 + hash(i + 8) * .07), f = calm ? .5 : Math.sin(t * 4 + i * 2) * .45 + .35; c.beginPath(); c.moveTo(bx - z, by - z * f); c.quadraticCurveTo(bx - z * .4, by - z * .35, bx, by); c.quadraticCurveTo(bx + z * .4, by - z * .35, bx + z, by - z * f); c.stroke(); }
    }

    const U = Math.max(230, Math.min(W * .3, 420));
    ridge(peaks, 2.1, U, H * (.2 - .11 * sun), H * .012, .16, col[3], .72);
    ridge(smooth, 5.2, U * .62, H * .085, H * .012, .3, col[4], .5);
    g = c.createLinearGradient(0, HZ - H * .07, 0, HZ); g.addColorStop(0, css(col[2], 0)); g.addColorStop(1, css(col[2], .5)); c.fillStyle = g; c.fillRect(0, HZ - H * .07, W, H * .07);
    shore();

    g = c.createLinearGradient(0, HZ, 0, H); g.addColorStop(0, css(col[6])); g.addColorStop(.55, css(mix(col[6], col[7], .72))); g.addColorStop(1, css(col[7])); c.fillStyle = g; c.fillRect(0, HZ, W, H - HZ);
    c.fillStyle = css(mix(col[2], [255, 240, 215], .35));
    for (let i = 0; i < 46; i++) { const k = hash(i * 3.1), y = HZ + 4 + k ** 1.4 * (H - HZ), w = (24 + hash(i + 20) * 90) * (.4 + k), x = ((hash(i + 40) * W - cam * (.4 + k * .5) + (calm ? 0 : t * 5 * (hash(i + 5) - .5))) % (W + 160) + W + 160) % (W + 160) - 80; c.globalAlpha = .13 * (1 - k * .6) * (calm ? 1 : .5 + .5 * Math.sin(t * .8 + i)); c.fillRect(x, y, w, 1 + k * 1.6); }
    c.globalAlpha = 1;
    if (night > .05) glitter(mx, '#fbeedb', .32 * night, mr * 2.2, t);
    if (sun > .05) glitter(W / 2, '#fffaf0', .9 * sun, sr * 1.7, t);
    village(t);

    lanterns = lanterns.filter(l => l.y > -90); for (const l of lanterns) { l.y -= l.v * dt; drawLantern(l, t); }
    if (!calm && (scene === 2 || scene === 3 || scene === 5) && lanterns.length < 12 && rnd() < dt * 1.6) release(1);

    // near bank and reeds
    c.fillStyle = c.strokeStyle = css(col[8]); const bank = Math.min(H * .1, 90), reach = Math.min(W * .42, 460), slide = px * -34;
    for (const s of [0, 1]) { const X = v => s ? W - v + slide : v + slide; c.beginPath(); c.moveTo(X(-60), H + 2); c.lineTo(X(-60), H - bank); c.bezierCurveTo(X(reach * .3), H - bank * 1.05, X(reach * .55), H - bank * .2, X(reach), H + 2); c.fill(); }
    c.lineCap = 'round';
    for (const r of reeds) { const x0 = r.x * reach * .72, x = r.side ? W - x0 + slide : x0 + slide, y = H - bank * (1 - r.x) * .7, h = Math.min(H * .19, 160) * r.h * (1 - r.x * .45), b = (calm ? 6 : 6 + Math.sin(t * .8 + r.p) * 8) * (r.side ? -1 : 1); c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * .6, x + b, y - h); c.stroke(); if (r.head) { c.lineWidth = 5.5; c.beginPath(); c.moveTo(x + b * .78, y - h * .86); c.lineTo(x + b, y - h); c.stroke(); } }

    if (night > .05 && scene !== 4) for (const f of flies) { const x = ((f.x * W + (calm ? 0 : Math.sin(t * .3 * f.s + f.p) * 60)) + W) % W, y = H - (f.y * H * .26) + (calm ? 0 : Math.cos(t * .5 * f.s + f.p) * 18), a = night * Math.max(0, calm ? .5 : Math.sin(t * 1.2 + f.p * 3)); c.globalAlpha = a * .8; const z = 16 * f.s; c.drawImage(halo, x - z, y - z, z * 2, z * 2); c.fillStyle = '#ffe9b0'; c.fillRect(x - .9, y - .9, 1.8, 1.8); }
    c.globalAlpha = 1;

    const bw = Math.min(520, W * .72), out = cam * 1.5; // pine boughs part as you walk on
    if (out < bw) { c.drawImage(bough, -out - 14 + px * -20, -8, bw, bw / 2); c.save(); c.translate(W + out + 14 + px * -20, -22); c.scale(-1, 1); c.drawImage(bough, 0, 0, bw * .86, bw * .43); c.restore(); }
    if (glow > .01 && World.lampAt) { const [lx, ly] = World.lampAt, R = Math.max(W, H) * .62 * glow; c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(lx, ly, 0, lx, ly, R); g.addColorStop(0, `rgba(255,160,86,${.6 * glow})`); g.addColorStop(.3, `rgba(255,125,62,${.2 * glow})`); g.addColorStop(1, 'rgba(255,110,50,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
    requestAnimationFrame(frame);
  }

  function size() { const r = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; HZ = H * .78; cv.width = W * r; cv.height = H * r; c.setTransform(r, 0, 0, r, 0, 0); }
  addEventListener('resize', size); size();
  if (!calm) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pxTo = e.clientX / W - .5; });
  requestAnimationFrame(frame);
  return {
    calm, lampAt: null, release,
    go(i) { scene = i; if (i !== 0) glowTo = 0; if (calm || i === 0) lanterns = []; },
    homes(n) { homes = n; }, glow(v) { glowTo = v; }, quiet(r) { quiet = r; },
    send(x, y) { lanterns.push(lantern(x, y, .2 + rnd() * .22)); }
  };
})();
