/* Every place has its own sound, made live in the browser. No audio files. Scrolling crossfades between them. */
window.Sound = (() => {
  let ac, out, hiss, on = false, timer = 0, beat = 0, next = 0, hush = 1; const place = {}, level = {}, due = {};
  const D = 146.83, NOTES = [0, 2, 4, 7, 9, 12, 14, 16], hz = (n, o = 1) => D * o * 2 ** (n / 12), any = (a) => a[Math.floor(Math.random() * a.length)];
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const env = (g, t, peak, hold, attack = 0.004) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold); };
  const tone = (to, t, f, peak, hold, type = 'sine', bend, attack) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(f * bend[0], t + bend[1]); env(g, t, peak, hold, attack); o.connect(g).connect(to); o.start(t); o.stop(t + hold + (attack || 0) + 0.1); };
  const air = (to, t, f, q, peak, hold, bend, attack) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (bend) b.frequency.exponentialRampToValueAtTime(f * bend, t + hold + (attack || 0)); env(g, t, peak, hold, attack); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 2); s.stop(t + hold + (attack || 0) + 0.1); };
  const bed = (to, f, q, vol, rate, depth) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), l = ac.createOscillator(); s.buffer = hiss; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; l.frequency.value = rate; l.connect(gain(f * depth, b.frequency)); l.start(); s.connect(b).connect(gain(vol, to)); s.start(); };
  const pad = (to, f, vol, type = 'sawtooth', cut = 500) => { const b = ac.createBiquadFilter(), g = gain(vol, to), l = ac.createOscillator(); b.type = 'lowpass'; b.frequency.value = cut; l.frequency.value = 0.05 + Math.random() * 0.12; l.connect(gain(cut * 0.4, b.frequency)); l.start(); b.connect(g); [0.998, 1.003].forEach((k) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f * k; o.connect(b); o.start(); }); };
  const drum = (to, t, low, v) => { [[1, 0.9, 0.42], [2, 0.5, 0.28], [3, 0.3, 0.18]].forEach(([k, p, h]) => tone(to, t, (low ? 74 : 147) * k, p * v, low ? h * 1.3 : h, 'sine', [low ? 0.8 : 0.96, 0.09])); air(to, t, low ? 500 : 2100, 1.3, 0.5 * v, 0.03); };
  const glass = (to, t, f, v) => [[1, 0.5, 2.4], [2.76, 0.2, 1.3], [5.4, 0.07, 0.6]].forEach(([k, p, h]) => tone(to, t, f * k, p * v, h));
  const bell = (to, t, f, v) => [[0.5, 0.4, 4], [1, 0.4, 3.2], [1.19, 0.25, 2.4], [1.5, 0.16, 2], [2, 0.18, 1.5]].forEach(([k, p, h]) => tone(to, t, f * k, p * v, h));
  const PLACES = {
    'live-events': { gain: 0.8, start(g) { [0.5, 0.75, 1].forEach((k, i) => pad(g, D * k, [0.11, 0.06, 0.06][i], 'sawtooth', 620)); }, beat(g, t, i) { const p = 'D.tkD.t.k.D.t.tk'[i % 16]; if (p === 'D') drum(g, t, true, 0.42); else if (p !== '.') drum(g, t, false, p === 't' ? 0.3 : 0.17); } },
    nature: { gain: 2.4, start(g) { bed(g, 420, 0.7, 0.22, 0.09, 0.5); bed(g, 5200, 9, 0.05, 0.3, 0.03); }, every: [0.5, 2.4], play(g, t) { const f = 1500 + Math.random() * 1900, n = 1 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(g, t + i * 0.13, f * (1 + (i % 2) * 0.16), 0.13, 0.08, 'sine', [1.2 + Math.random() * 0.4, 0.07]); } },
    objects: { gain: 0.9, start(g) { pad(g, D * 0.5, 0.07, 'triangle', 420); pad(g, D * 0.75, 0.05, 'triangle', 420); }, every: [0.3, 1.5], play(g, t) { glass(g, t, hz(any(NOTES), 4), 0.16 + Math.random() * 0.24); } },
    'old-city-tales': { gain: 2, start(g) { bed(g, 340, 0.9, 0.26, 0.13, 0.35); bed(g, 900, 1.4, 0.09, 0.21, 0.4); }, every: [2.5, 6], play(g, t) { if (Math.random() < 0.45) bell(g, t, 220, 0.24); else [0, 0.09, 0.18, 0.27, 0.36].forEach((d) => { tone(g, t + d, 2350, 0.07, 0.16); tone(g, t + d, 3710, 0.04, 0.1); }); } },
    'commercial-shoot': { gain: 0.9, start(g) { [0.5, 0.63, 0.75, 1.125].forEach((k) => pad(g, D * k, 0.06, 'sawtooth', 380)); bed(g, 160, 0.8, 0.3, 0.07, 0.2); }, every: [1.2, 3.4], play(g, t) { tone(g, t, hz(any(NOTES), 2), 0.12, 2.2, 'triangle', null, 0.05); } },
    planespotting: { gain: 1.9, start(g) { bed(g, 260, 0.6, 0.26, 0.06, 0.4); }, every: [6, 10], play(g, t) { air(g, t, 1500, 0.9, 0.55, 3.6, 0.24, 1.7); tone(g, t, 190, 0.07, 3.4, 'sawtooth', [0.62, 4.6], 1.7); } }
  };
  const tick = () => {
    if (!on || ac.state !== 'running') return; const t = ac.currentTime; if (next < t) next = t + 0.05;
    while (next < t + 0.3) { const v = level['live-events'] || 0; if (v > 0.03) PLACES['live-events'].beat(place['live-events'].gain ? place['live-events'] : null, next, beat); beat++; next += 60 / 88 / 4; }
    for (const id in PLACES) { const p = PLACES[id]; if (!p.play || (level[id] || 0) < 0.06) { due[id] = 0; continue; } if (!due[id]) due[id] = t + 0.2; if (t > due[id]) { p.play(place[id], t + 0.03); due[id] = t + p.every[0] + Math.random() * (p.every[1] - p.every[0]); } }
  };
  const start = () => {
    if (ac) return; ac = new AudioContext(); const squash = ac.createDynamicsCompressor(); squash.connect(ac.destination); out = gain(0, squash);
    hiss = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
    const n = Math.round(ac.sampleRate * 2.8), room = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    const verb = ac.createConvolver(); verb.buffer = room; verb.connect(gain(0.3, out)); for (const id in PLACES) { const g = place[id] = gain(0, out); g.connect(verb); PLACES[id].start(g); } timer = setInterval(tick, 90);
  };
  const settle = () => { if (out) out.gain.setTargetAtTime(on ? 0.75 * hush : 0, ac.currentTime, 0.25); };
  return {
    get on() { return on; },
    set(v) { on = v; if (v) { start(); ac.resume(); this.mix(level); } settle(); },
    mix(w) { for (const id in PLACES) { const v = w[id] || 0; if (ac && place[id]) place[id].gain.setTargetAtTime(v * PLACES[id].gain, ac.currentTime, 0.25); level[id] = v; } },
    pluck(n, force = 0.6) { if (!on || ac.state !== 'running') return; const t = ac.currentTime, f = hz(NOTES[((n % 8) + 8) % 8], 1); [[1, 0.2, 2.2], [2, 0.09, 1.4], [3, 0.05, 0.8], [4, 0.025, 0.5]].forEach(([k, v, h]) => tone(out, t, f * k, v * force, h, 'triangle')); },      // the line under the photographs
    shutter() { if (on) { const t = ac.currentTime; air(out, t, 2600, 0.8, 0.7, 0.03); air(out, t + 0.02, 420, 1.2, 0.8, 0.05); air(out, t + 0.095, 3100, 0.9, 0.55, 0.035); tone(out, t + 0.09, 150, 0.25, 0.05, 'triangle'); } },      // mirror up, shutter, mirror down
    focus() { if (on) { const t = ac.currentTime; tone(out, t, 2100, 0.05, 0.05); tone(out, t + 0.09, 2100, 0.05, 0.05); } },
    tick() { if (on) air(out, ac.currentTime, 1700, 3, 0.4, 0.025); },
    hush(v) { hush = v; settle(); },                                             // quieter while a photo is open
    open() { if (on) { const t = ac.currentTime; air(out, t, 500, 0.8, 0.3, 0.24, 3, 0.08); } },
    turn() { if (on) { const t = ac.currentTime; air(out, t, 1900, 1, 0.22, 0.09, 0.5, 0.02); } }
  };
})();
addEventListener('visibilitychange', () => { if (Sound.on) Sound.hush(document.hidden ? 0 : 1); });
