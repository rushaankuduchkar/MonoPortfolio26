/* Sounds that answer what you do. Nothing plays by itself. Made live in the browser, no audio files. */
window.Sound = (() => {
  let ac, out, wet, hiss, nib, tone2, on = false, last = 0;
  const D = 146.83, NOTES = [0, 2, 4, 7, 9, 12, 14, 16], hz = (n, o = 1) => D * o * 2 ** (n / 12);
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const env = (g, t, peak, hold, attack = 0.004) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold); };
  const tone = (to, t, f, peak, hold, type = 'sine', bend, attack) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(f * bend[0], t + bend[1]); env(g, t, peak, hold, attack); o.connect(g).connect(to); o.start(t); o.stop(t + hold + (attack || 0) + 0.1); };
  const air = (to, t, f, q, peak, hold, bend, attack) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (bend) b.frequency.exponentialRampToValueAtTime(f * bend, t + hold + (attack || 0)); env(g, t, peak, hold, attack); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 2); s.stop(t + hold + (attack || 0) + 0.1); };
  const drum = (t, low, v) => { [[1, 0.9, 0.42], [2, 0.5, 0.28], [3, 0.3, 0.18]].forEach(([k, p, h]) => tone(wet, t, (low ? 74 : 147) * k, p * v, low ? h * 1.3 : h, 'sine', [low ? 0.8 : 0.96, 0.09])); air(wet, t, low ? 500 : 2100, 1.3, 0.5 * v, 0.03); };
  /* one short sound for each album, heard once when a photograph from it is opened */
  const VOICES = {
    'live-events': (t) => { drum(t, true, 0.5); drum(t + 0.17, false, 0.3); drum(t + 0.34, false, 0.36); },
    nature: (t) => { for (let i = 0; i < 3; i++) tone(wet, t + i * 0.13, 2300 * (1 + (i % 2) * 0.16), 0.13, 0.08, 'sine', [1.35, 0.07]); },
    objects: (t) => { [[1, 0.2, 1.6], [2.76, 0.08, 0.9], [5.4, 0.03, 0.4]].forEach(([k, p, h]) => tone(wet, t, 880 * k, p, h)); },
    'old-city-tales': (t) => { for (let i = 0; i < 5; i++) { tone(wet, t + i * 0.09, 2350, 0.12, 0.16); tone(wet, t + i * 0.09, 3710, 0.07, 0.1); } },      // a bicycle bell
    'commercial-shoot': (t) => { for (let i = 0; i < 4; i++) { air(out, t + i * 0.2, i % 2 ? 1500 : 2100, 4, 0.5, 0.02); tone(out, t + i * 0.2, i % 2 ? 620 : 820, 0.06, 0.03, 'triangle'); } },      // an indicator
    planespotting: (t) => { air(wet, t, 1500, 0.9, 0.42, 1.2, 0.3, 0.5); tone(wet, t, 190, 0.05, 1.1, 'sawtooth', [0.66, 1.5], 0.5); }
  };
  const start = () => {
    if (ac) return; ac = new AudioContext(); const squash = ac.createDynamicsCompressor(); squash.connect(ac.destination); out = gain(0, squash); wet = gain(1, out);
    hiss = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
    const n = Math.round(ac.sampleRate * 1.6), room = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    const verb = ac.createConvolver(); verb.buffer = room; wet.connect(verb).connect(gain(0.22, out));
    const s = ac.createBufferSource(); s.buffer = hiss; s.loop = true; tone2 = ac.createBiquadFilter(); tone2.type = 'bandpass'; tone2.Q.value = 1.6; tone2.frequency.value = 3200; nib = gain(0, out); s.connect(tone2).connect(nib); s.start();      // the pencil: silent until it moves
  };
  const settle = () => { if (out) out.gain.setTargetAtTime(on && !document.hidden ? 0.8 : 0, ac.currentTime, 0.04); }; addEventListener('visibilitychange', settle);
  const when = (f) => (...a) => { if (on && ac.state === 'running') f(ac.currentTime + 0.005, ...a); };
  const string = (t, n, force = 0.6) => { const f = hz(NOTES[((n % 8) + 8) % 8]); [[1, 0.24, 1.7], [2, 0.11, 1.1], [3, 0.06, 0.6], [4, 0.03, 0.4]].forEach(([k, v, h]) => tone(wet, t, f * k, v * force, h, 'triangle')); };
  return {
    get on() { return on; },
    async set(v) { on = v; if (v) { start(); await ac.resume(); } settle(); if (v) [0, 2, 4, 7].forEach((n, i) => string(ac.currentTime + 0.06 + i * 0.07, n, 0.5)); },      // a short strum says the sound is on
    pluck: when(string),                                                         // the line under the photographs
    pencil: when((t, speed) => { tone2.frequency.setTargetAtTime(2500 + Math.random() * 1900, t, 0.02); nib.gain.cancelScheduledValues(t); nib.gain.setTargetAtTime(Math.min(0.3, 0.05 + speed * 5), t, 0.02); nib.gain.setTargetAtTime(0, t + 0.06, 0.04); }),      // the drawings, as scrolling draws them
    open: when((t, album) => { air(out, t, 500, 0.8, 0.3, 0.24, 3, 0.08); VOICES[album]?.(t + 0.12); }),
    close: when((t) => air(out, t, 1500, 0.8, 0.28, 0.2, 0.35, 0.03)),
    turn: when((t) => { air(out, t, 1300, 0.9, 0.34, 0.15, 2.4, 0.05); air(out, t + 0.17, 2600, 1.2, 0.2, 0.05, 0.6); }),      // a page
    tick: when((t) => { air(out, t, 1700, 3, 0.45, 0.025); tone(out, t, 310, 0.1, 0.03, 'triangle'); }),
    notch: when((t, k = 0.5) => { if (t - last < 0.045) return; last = t; air(out, t, 1200 + k * 1800, 5, 0.4, 0.014); }),      // sliders, colour wheels, timeline
    shutter: when((t) => { air(out, t, 2600, 0.8, 0.7, 0.03); air(out, t + 0.02, 420, 1.2, 0.8, 0.05); air(out, t + 0.095, 3100, 0.9, 0.55, 0.035); tone(out, t + 0.09, 150, 0.25, 0.05, 'triangle'); }),      // mirror up, shutter, mirror down
    focus: when((t) => { tone(out, t, 2100, 0.05, 0.05); tone(out, t + 0.09, 2100, 0.05, 0.05); }),
    paper: when((t, down) => { air(out, t, down ? 900 : 1900, 0.8, 0.3, 0.07, down ? 0.5 : 1.7, 0.01); if (down) tone(out, t + 0.02, 130, 0.14, 0.06); }),      // a print, picked up and put down
    zoom: when((t, inn) => air(out, t, inn ? 700 : 1900, 2.5, 0.22, 0.2, inn ? 2.6 : 0.4, 0.04))
  };
})();
