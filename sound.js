/* Every sound is made here, live, with the browser's own synthesiser. No audio files. */
const Sound = (() => {
  let ctx, out, wet, hiss, lake, scene = 0, off = false, night;
  try { off = localStorage.getItem('sound') === 'off'; } catch {}
  const R = Math.random, VOL = .8;

  function start() { // browsers only allow this from a tap
    if (off) return;
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); ctx.resume();
    out = ctx.createGain(); out.gain.value = VOL;
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; out.connect(limit).connect(ctx.destination);
    const rate = ctx.sampleRate, room = ctx.createBuffer(2, rate * 2.8, rate);
    for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * (1 - i / d.length) ** 3; }
    const verb = ctx.createConvolver(); verb.buffer = room; wet = ctx.createGain(); wet.gain.value = .32; wet.connect(verb).connect(out);
    hiss = ctx.createBuffer(1, rate * 4, rate); const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = R() * 2 - 1;
    // water: slow, low noise that swells and falls
    const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(), swell = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    src.buffer = hiss; src.loop = true; low.type = 'lowpass'; low.frequency.value = 420; swell.gain.value = .6; lfo.frequency.value = .13; depth.gain.value = .35;
    lake = ctx.createGain(); lake.gain.value = 0; lake.gain.linearRampToValueAtTime(.075, ctx.currentTime + 3);
    src.connect(low).connect(swell).connect(lake).connect(out); lfo.connect(depth).connect(swell.gain); src.start(); lfo.start();
    creatures();
  }
  const live = () => ctx && !off && ctx.state === 'running';
  function env(t, attack, dur, vol) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(out); g.connect(wet); return g; }
  function tone(f, { at = 0, dur = 1, vol = .1, attack = .005, type = 'sine', to } = {}) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    o.connect(env(t, attack, dur, vol)); o.start(t); o.stop(t + dur + .05);
  }
  function air(from, to, { at = 0, dur = .4, vol = .2, attack = .05, q = .8, type = 'bandpass' } = {}) {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = hiss; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    s.connect(f).connect(env(t, attack, dur, vol)); s.start(t, R() * 2); s.stop(t + dur + .05);
  }
  const bell = (f, vol = .12, at = 0, dur = 2.4) => [[1, 1, 1], [2.01, .42, .7], [3.02, .2, .45], [4.23, .1, .25]].forEach(([m, v, d]) => tone(f * m, { at, vol: vol * v, dur: dur * d }));
  const pad = (notes, vol, dur, attack) => notes.forEach((f, i) => { tone(f, { type: 'triangle', at: i * .12, vol, dur, attack }); tone(f * 1.004, { at: i * .12, vol: vol * .7, dur, attack }); });

  function creatures() { // crickets by night, birds at dawn
    clearTimeout(night);
    night = setTimeout(creatures, scene === 6 ? 700 + R() * 1700 : 900 + R() * 1500);
    if (!live() || document.hidden) return;
    if (scene === 6) { const f = 2300 + R() * 1500, n = 2 + Math.floor(R() * 3); for (let i = 0; i < n; i++) tone(f * (1 + R() * .15), { at: i * .13, dur: .11, vol: .022, attack: .02, to: f * (R() > .5 ? 1.35 : .78) }); }
    else { const f = 4100 + R() * 350; for (let i = 0; i < 4; i++) tone(f, { at: i * .055, dur: .045, vol: .011, attack: .012 }); }
  }

  const STAR = [440, 493.88, 587.33, 659.25, 739.99, 880];
  const fx = {
    tap() { tone(520, { dur: .09, vol: .07, to: 330 }); },
    lamp() { air(2600, 5200, { dur: .16, vol: .2, attack: .01 }); air(260, 900, { at: .12, dur: 1, vol: .42, attack: .16 }); for (let i = 0; i < 9; i++) air(1800 + R() * 2500, 1500, { at: .6 + R() * 1.5, dur: .03, vol: .11, attack: .002 }); bell(293.66, .06, .35, 2.6); },
    tick(i) { // a heartbeat under a wooden clock, stronger every second (i runs 0 to 9)
      const k = .55 + i * .05, wood = i % 2 ? 1180 : 1560;
      tone(wood, { dur: .07, vol: .13 * k, attack: .001, to: wood * .82 }); tone(wood * 2.7, { dur: .025, vol: .05 * k, attack: .001 }); air(3800, 2400, { dur: .03, vol: .16 * k, attack: .001 });
      for (const [at, v] of [[.06, 1], [.3, .7]]) { tone(82, { at, dur: .26, vol: .5 * v * k, attack: .012, to: 44 }); tone(165, { at, dur: .15, vol: .2 * v * k, attack: .01, type: 'triangle', to: 88 }); }
      if (i > 6) { const n = i - 6; air(500 * n, 1300 * n, { at: .1, dur: .95, vol: .05 * n, attack: .7 }); tone([293.66, 369.99, 440][n - 1], { type: 'triangle', at: .1, dur: 1.3, vol: .035 * n, attack: .5 }); }
    },
    midnight() { tone(98, { dur: 1.8, vol: .34, to: 42 }); air(220, 2600, { dur: 2.6, vol: .16, attack: 1.1 }); pad([146.83, 220, 293.66, 369.99, 493.88], .05, 7, 1.4); [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => bell(f, .055, .35 + i * .22, 3)); },
    photos() { for (let i = 0; i < 5; i++) { air(1400, 700, { at: .3 + i * .15, dur: .16, vol: .13, attack: .02 }); tone(900 + i * 60, { at: .4 + i * .15, dur: .04, vol: .045 }); } },
    flip() { air(900, 3200, { dur: .24, vol: .24, attack: .07 }); },
    star(i) { bell(STAR[i], .12, 0, 3); tone(STAR[i] * 4, { at: .05, dur: .7, vol: .012 }); },
    heart() { STAR.forEach((f, i) => bell(f, .06, .5 + i * .13, 3)); pad([146.83, 220, 369.99], .045, 5, .9); },
    letter() { air(3200, 900, { dur: .07, vol: .4, attack: .002 }); tone(190, { dur: .09, vol: .16, to: 80 }); for (const at of [.15, .8]) { air(700, 3600, { at, dur: .55, vol: .2, attack: .16 }); air(4200, 2200, { at: at + .5, dur: .1, vol: .12, attack: .005 }); } },
    sunrise() { pad([146.83, 220, 277.18, 369.99, 440, 587.33], .042, 9, 2.8); bell(587.33, .05, 2.2, 4); bell(880, .04, 2.9, 4); },
    lantern() { air(240, 1100, { dur: .9, vol: .26, attack: .22 }); bell(STAR[Math.floor(R() * 6)], .055, .12, 2.4); }
  };
  document.addEventListener('visibilitychange', () => { if (ctx && !off) document.hidden ? ctx.suspend() : ctx.resume(); });
  addEventListener('click', start, true);
  return {
    get out() { return out; }, get off() { return off; },
    play(name, i) { if (ctx && !off && !document.hidden) fx[name](i); },
    scene(i) { scene = i; if (lake) lake.gain.setTargetAtTime(i === 6 ? .1 : .075, ctx.currentTime, 1.5); },
    toggle() {
      off = !off; try { localStorage.setItem('sound', off ? 'off' : 'on'); } catch {}
      if (!off) start(); if (out) out.gain.setTargetAtTime(off ? 0 : VOL, ctx.currentTime, .06); return off;
    }
  };
})();
