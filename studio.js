/* The last section: a camera to play with. Photography takes pictures of the portrait, cinematography cuts and grades a short film.
   To add a camera: give it a button in index.html (data-body) and an entry in BODIES. */
(() => {
  const $ = (s, o = document) => o.querySelector(s), $$ = (s, o = document) => [...o.querySelectorAll(s)], el = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, calm = document.documentElement.classList.contains('calm'), file = (id, s) => `assets/photos/${id}-${s}.webp`;
  const about = $('.about'), rig = $('.rig'), screen = $('.screen'), me = $('.me'), reel = $('.reel'), outline = $('.outline'), kit = $$('.kit button'), modes = $$('.modes button'), shutter = $('.shutter'), hud = $('.hud'), contact = $('.contact'), prints = $('.prints'), cable = $('.cable'), cablePath = $('.cable path');
  const VB = [1000, 790], HEAD = 80;
  /* shape: the camera's outline as corners [x, y, roundness]. lcd: its screen [x, y, width, height]. crop: how much tighter a smaller sensor sees */
  const BODIES = {
    d800: { name: 'Nikon D800', note: 'Full frame, 36 megapixels', crop: 1, lcd: [165, 225, 600, 400], shape: [[70, 690, 40], [58, 190, 50], [170, 150, 30], [200, 105, 20], [300, 105, 20], [330, 140, 20], [370, 30, 34], [400, 10, 10], [570, 10, 10], [600, 30, 34], [650, 140, 20], [720, 120, 20], [860, 105, 44], [955, 170, 60], [965, 560, 60], [930, 690, 50]] },
    d5200: { name: 'Nikon D5200', note: 'DX sensor, 24 megapixels', crop: 1.5, lcd: [175, 245, 570, 380], shape: [[105, 680, 60], [92, 230, 60], [180, 200, 40], [240, 190, 30], [300, 185, 20], [340, 170, 20], [390, 70, 40], [420, 50, 20], [550, 50, 20], [580, 70, 40], [630, 170, 20], [700, 165, 20], [850, 160, 50], [930, 220, 60], [935, 590, 70], [900, 680, 60]] },
    d50: { name: 'Nikon D50', note: 'DX sensor, 6 megapixels', crop: 1.5, lcd: [262, 272, 432, 288], shape: [[90, 670, 34], [84, 210, 40], [150, 185, 24], [190, 165, 14], [290, 165, 14], [330, 175, 14], [375, 75, 34], [400, 55, 12], [565, 55, 12], [595, 75, 34], [640, 175, 14], [700, 165, 14], [850, 165, 34], [925, 210, 44], [925, 560, 50], [900, 670, 40]] },
    canon: { name: 'Canon EOS 60D', note: 'APS-C sensor, 18 megapixels', crop: 1, lcd: [165, 235, 585, 390], shape: [[90, 690, 80], [60, 220, 90], [170, 165, 60], [230, 150, 40], [300, 150, 40], [350, 140, 40], [395, 40, 50], [430, 15, 30], [545, 15, 30], [580, 40, 50], [630, 140, 40], [710, 140, 50], [860, 120, 70], [960, 190, 90], [965, 550, 90], [920, 690, 80]] },
    sony: { name: 'Sony Alpha 7S', note: 'Full frame, 12 megapixels', crop: 1, lcd: [150, 215, 630, 420], shape: [[60, 690, 30], [60, 180, 36], [120, 170, 10], [180, 165, 10], [300, 165, 10], [350, 165, 14], [385, 95, 22], [410, 80, 14], [560, 80, 14], [590, 95, 22], [625, 165, 14], [700, 165, 10], [880, 160, 30], [950, 185, 44], [950, 560, 50], [940, 690, 34]] },
  };
  const ORDER = Object.keys(BODIES);
  let body = 'd800', mode = 'photo', flat = null, morph = null, seen = false, raf = 0, then = 0, shots = 0, drawn = 0;

  /* ---------- the camera's outline, drawn by the same line as the albums ---------- */
  const trace = (pts) => { const n = pts.length; let d = ''; for (let i = 0; i < n; i++) { const [x, y, r] = pts[i], [ax, ay] = pts[(i + n - 1) % n], [bx, by] = pts[(i + 1) % n], la = Math.hypot(ax - x, ay - y), lb = Math.hypot(bx - x, by - y), k = Math.min(r, la / 2, lb / 2); d += `${i ? 'L' : 'M'}${(x + (ax - x) / la * k).toFixed(1)} ${(y + HEAD + (ay - y) / la * k).toFixed(1)} Q${x.toFixed(1)} ${(y + HEAD).toFixed(1)} ${(x + (bx - x) / lb * k).toFixed(1)} ${(y + HEAD + (by - y) / lb * k).toFixed(1)} `; } return d + 'Z'; };
  const wear = (f) => { flat = f; outline.setAttribute('d', trace(f.shape)); const [x, y, w, h] = f.lcd; screen.style.cssText = `left:${x / 10}%;top:${(y + HEAD) / VB[1] * 100}%;width:${w / 10}%;height:${h / VB[1] * 100}%`; shutter.style.top = `${(f.shape[12][1] + HEAD) / VB[1] * 100}%`; };
  const blend = (a, b, k) => ({ shape: a.shape.map((p, i) => p.map((v, j) => mix(v, b.shape[i][j], k))), lcd: a.lcd.map((v, i) => mix(v, b.lcd[i], k)), crop: mix(a.crop, b.crop, k) });
  const label = () => { $('b', hud).textContent = BODIES[body].name; $('.note', hud).textContent = mode === 'photo' ? BODIES[body].note : ''; };
  const take = (id) => { body = id; kit.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.body === id))); label(); if (calm) { wear(BODIES[id]); aim(); } else morph = { from: flat, to: BODIES[id], t: 0 }; Sound.tick?.(); wake(); };
  kit.forEach((b) => b.addEventListener('click', () => take(b.dataset.body))); $('.pad').addEventListener('click', () => take(ORDER[(ORDER.indexOf(body) + 1) % ORDER.length]));

  /* ---------- colour: one real filter, driven by the sliders or by the wheels ---------- */
  const look = { light: 0, warmth: 0, contrast: 0 }, wheels = { shadows: [0, 0], midtones: [0, 0], highlights: [0, 0] }, DIRS = [[0, 1], [-0.866, -0.5], [0.866, -0.5]];      // red, green and blue on the wheel
  const tune = (filter) => {
    ['R', 'G', 'B'].forEach((c, i) => {
      const f = $(`feFunc${c}`, filter); let gain, off, pow;
      if (mode === 'photo') { const k = 1 + look.contrast * 0.6, e = 2 ** (look.light * 1.1) * (1 + look.warmth * [0.22, 0.02, -0.3][i]); gain = e * k; off = 0.42 * (1 - k); pow = 1; }
      else { const t = (w) => w[0] * DIRS[i][0] + w[1] * DIRS[i][1]; gain = 1 + t(wheels.highlights) * 0.5; off = t(wheels.shadows) * 0.16; pow = 1 / (1 + t(wheels.midtones) * 0.55); }
      f.setAttribute('type', 'gamma'); f.setAttribute('amplitude', gain.toFixed(3)); f.setAttribute('exponent', pow.toFixed(3)); f.setAttribute('offset', off.toFixed(3));
    });
  };
  const grade = $('#grade');
  $$('.sliders input').forEach((s) => s.addEventListener('input', () => { look[s.name] = +s.value; tune(grade); Sound.notch((+s.value + 1) / 2); }));
  $$('.wheel').forEach((w) => {
    const v = wheels[w.dataset.name], dot = $('i', w), set = (x, y) => { const l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1; v[0] = x * k; v[1] = y * k; dot.style.transform = `translate(${v[0] * 34}px, ${-v[1] * 34}px)`; w.setAttribute('aria-valuetext', l < 0.05 ? 'neutral' : `${Math.round(Math.min(1, l) * 100)}% tint`); tune(grade); };
    const at = (e) => { Sound.notch(Math.random()); const r = w.getBoundingClientRect(); set((e.clientX - r.left - r.width / 2) / 34, -(e.clientY - r.top - r.height / 2) / 34); };
    let held = false; w.addEventListener('pointerdown', (e) => { e.preventDefault(); w.focus({ preventScroll: true }); held = true; w.setPointerCapture(e.pointerId); at(e); }); w.addEventListener('pointermove', (e) => { if (held) at(e); }); for (const t of ['pointerup', 'pointercancel']) w.addEventListener(t, () => { held = false; }); w.addEventListener('dblclick', () => set(0, 0)); w.zero = () => set(0, 0);
    w.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key]; if (d) { e.preventDefault(); set(v[0] + d[0], v[1] + d[1]); } });
  });
  $$('.zero').forEach((b) => b.addEventListener('click', () => { $$('.sliders input').forEach((s) => { s.value = 0; look[s.name] = 0; }); $$('.wheel').forEach((w) => w.zero()); tune(grade); }));

  /* ---------- photography: point, focus, press ---------- */
  const eye = { x: 0.42, y: 0.36, tx: 0.42, ty: 0.36, still: 0 }, af = $('.af');
  const aim = () => { const c = (flat || BODIES[body]).crop * 1.12; me.style.width = `${c * 100}%`; me.style.left = `${-eye.x * (c - 1) * 100}%`; const tall = c * 1.5 * 1.5; me.style.top = `${-eye.y * (tall - 1) * 100}%`; };      // the portrait is 2:3, the screen 3:2
  const point = (e) => { const r = screen.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width), y = clamp((e.clientY - r.top) / r.height); af.style.left = `${clamp(x, 0.08, 0.92) * 100}%`; af.style.top = `${clamp(y, 0.1, 0.9) * 100}%`; eye.tx = x; eye.ty = 0.12 + y * 0.6; eye.still = 0; screen.classList.remove('sharp'); wake(); };
  screen.addEventListener('pointermove', (e) => { if (mode === 'photo') point(e); });
  const makePrint = (id, title) => { const p = el('div', 'print'), w = el('div'), i = new Image(), t = el('span'); i.src = file(id, 's'); i.alt = ''; i.draggable = false; w.append(i); t.textContent = title; p.append(w, t); return { p, w, i }; };
  const SLOTS = [[2, 8, -8], [83, 5, 7], [6, 62, 6], [80, 60, -7], [8, 35, 4], [79, 33, -5], [1, 80, -4], [84, 80, 5]], SMALL = [[4, 0, -7], [52, 3, 6], [26, 14, -3], [8, 22, 5], [56, 20, -8]]; let slot = 0, top = 1;
  const lay = (p) => { const small = innerWidth <= 900, l = small ? SMALL : SLOTS, [x, y, r] = l[slot++ % l.length]; p.style.left = `${x}%`; p.style.top = small ? `calc(100% - 330px + ${y * 4}px)` : `${y}%`; p.style.rotate = `${r}deg`; p.style.zIndex = ++top; prints.append(p); const extra = $$('.print', prints); if (extra.length > 8) extra[0].remove(); };
  const snap = () => {
    shots++; Sound.shutter?.(); screen.animate([{ filter: 'brightness(0)' }, { filter: 'brightness(0)', offset: 0.5 }, { filter: 'none' }], { duration: 190 }); $('.count', hud).textContent = `${shots} taken`;
    const { p, w, i } = makePrint('portrait', `Shot on ${BODIES[body].name}`), f = grade.cloneNode(true); f.id = `print-${shots}`; grade.parentNode.append(f); i.src = 'assets/photos/portrait-m.webp'; i.style.cssText = `position:absolute;width:${me.style.width};left:${me.style.left};top:${me.style.top};height:auto;filter:url(#${f.id})`; lay(p);
    const go = $('.go'); go.hidden = false; go.textContent = shots === 1 ? 'See your print' : `See your ${shots} prints`;
    if (calm) return; const a = screen.getBoundingClientRect(), b = p.getBoundingClientRect(), dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2, k = a.width / p.offsetWidth; p.style.zIndex = 999; prints.classList.add('over');
    p.animate([{ translate: `${dx}px ${dy}px`, scale: k, rotate: '0deg', easing: 'cubic-bezier(.2,.8,.2,1)' }, { translate: `${dx + 30}px ${dy - a.height * 0.12}px`, scale: k * 0.62, rotate: '5deg', offset: 0.35, easing: 'cubic-bezier(.6,0,.8,.4)' }, { translate: '0 0', scale: 1 }], { duration: 1500 }).finished.then(() => { p.style.zIndex = ++top; prints.classList.remove('over'); }, () => {});
  };
  $('.go').addEventListener('click', () => contact.scrollIntoView({ behavior: calm ? 'instant' : 'smooth', block: 'center' }));
  /* prints can be picked up and moved */
  prints.addEventListener('pointerdown', (e) => { const p = e.target.closest('.print'); if (!p || e.button) return; e.preventDefault(); p.setPointerCapture(e.pointerId); p.style.zIndex = ++top; p.held = { x: e.clientX - p.offsetLeft, y: e.clientY - p.offsetTop }; p.classList.add('held'); Sound.paper(); });
  prints.addEventListener('pointermove', (e) => { const p = e.target.closest('.print'); if (!p?.held) return; p.style.left = `${clamp(e.clientX - p.held.x, -40, prints.clientWidth - p.offsetWidth + 40)}px`; p.style.top = `${e.clientY - p.held.y}px`; });
  for (const t of ['pointerup', 'pointercancel']) prints.addEventListener(t, (e) => { const p = e.target.closest('.print'); if (p?.held) { Sound.paper(true); p.held = null; p.classList.remove('held'); } });

  /* ---------- cinematography: a short film made from the photographs ---------- */
  const CUT = [['5061', 2], ['5074', 1.4], ['3353', 1.8], ['dance', 1.4], ['6852', 2], ['4549', 1.8], ['5377', 1.2], ['5382', 1.2], ['sunset', 2.6]].filter(([id]) => PHOTOS.some((p) => p.id === id)), LONG = CUT.reduce((s, c) => s + c[1], 0), line = $('.timeline'), scrub = $('input', line), head = $('.playhead'), code = $('.code'); let clips = null, at = 0, playing = false;
  const roll = () => { if (clips) return; let t = 0; clips = CUT.map(([id, d], n) => { const i = new Image(), th = new Image(); i.src = file(id, 'm'); i.alt = ''; reel.append(i); th.src = file(id, 's'); th.alt = ''; th.style.flex = d; $('.clips').append(th); const c = { i, from: t, d, n }; t += d; return c; }); };
  const project = () => { for (const c of clips) { const on = at >= c.from && (at < c.from + c.d || c === clips.at(-1)); c.i.style.visibility = on ? 'visible' : 'hidden'; if (on) { const k = (at - c.from) / c.d, s = c.n % 2 ? -1 : 1; c.i.style.transform = `scale(${1.06 + k * 0.09}) translateX(${s * (k - 0.5) * 2.4}%)`; } } scrub.value = at / LONG; head.style.left = `${at / LONG * 100}%`; const f = Math.floor(at * 24); code.textContent = [0, 0, Math.floor(f / 24), f % 24].map((n) => String(n).padStart(2, '0')).join(':'); };
  const play = (v) => { playing = v; about.classList.toggle('rolling', v); shutter.setAttribute('aria-label', mode === 'photo' ? 'Take the picture' : v ? 'Pause the film' : 'Play the film'); $('.hint').textContent = mode === 'photo' ? 'Go on, take my picture' : v ? 'Pause' : 'Play'; wake(); };
  scrub.addEventListener('input', () => { at = scrub.value * LONG * 0.9999; play(false); project(); Sound.notch(+scrub.value); });
  const setMode = (m) => { mode = m; about.dataset.mode = m; modes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m))); label(); tune(grade); if (m === 'film') { roll(); project(); } play(m === 'film' && !calm); Sound.tick?.(); };
  modes.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  const press = () => { if (mode === 'photo') snap(); else { play(!playing); Sound.tick(); } }; shutter.addEventListener('click', press); screen.addEventListener('click', press);

  /* ---------- the release cable runs from the camera to the invitation ---------- */
  const wire = () => {
    const o = about.getBoundingClientRect(), r = rig.getBoundingClientRect(), c = contact.getBoundingClientRect(), m = $('.mail a').getBoundingClientRect(), W = o.width, small = W <= 900, sx = r.left - o.left + r.width * 0.059, sy = r.top - o.top + r.height * 0.66, lane = small ? 8 : r.left - o.left - 26, ct = c.top - o.top, my = Math.round(m.bottom - o.top + 5), ml = m.left - o.left, hx = small ? 8 : W * 0.2;
    cable.setAttribute('viewBox', `0 0 ${W} ${o.height}`); cable.style.height = `${o.height}px`;
    cablePath.setAttribute('d', `M${sx} ${sy} C${sx - 20} ${sy} ${lane} ${sy} ${lane} ${sy + 60} V${ct - 60} C${lane} ${ct + 60} ${hx} ${ct} ${hx} ${ct + 120} V${my - 110} C${hx} ${my - 20} ${hx + 60} ${my} ${mix(hx, ml, 0.55)} ${my} ${small ? '' : `c90 0 90 -84 34 -84 c-56 0 -56 84 34 84 `}H${W}`);
  };
  const reveal = () => { const r = rig.getBoundingClientRect(), c = contact.getBoundingClientRect(), H = innerHeight, a = drawn = calm ? 1 : Math.max(drawn, clamp((H * 0.95 - r.top) / (H * 0.6))), b = calm ? 1 : clamp((H * 1.15 - c.top) / (H * 0.95)); outline.style.strokeDashoffset = 1 - a; rig.style.setProperty('--on', clamp((a - 0.6) / 0.4)); cablePath.style.strokeDashoffset = 1 - (a < 1 ? 0 : b); };

  function frame(now) {
    raf = 0; const dt = clamp((now - then) / 1000, 0.001, 0.05); then = now; let again = false;
    if (morph) { morph.t = Math.min(1, morph.t + dt / 0.6); const k = 1 - (1 - morph.t) ** 4; wear(blend(morph.from, morph.to, k)); if (morph.t >= 1) morph = null; again = true; if (mode === 'photo') aim(); }
    if (mode === 'photo') { const k = calm ? 1 : 1 - Math.exp(-dt * 5); eye.x += (eye.tx - eye.x) * k; eye.y += (eye.ty - eye.y) * k; aim(); const gap = Math.abs(eye.tx - eye.x) + Math.abs(eye.ty - eye.y); if (gap > 0.002) again = true; if (gap < 0.06 && !screen.classList.contains('sharp')) { eye.still += dt; if (eye.still > 0.16) { screen.classList.add('sharp'); Sound.focus?.(); } again = true; } }
    if (mode === 'film' && playing && seen) { at = (at + dt) % LONG; project(); again = true; } if (again) wake();
  }
  function wake() { if (!raf && seen && !document.hidden) { if (performance.now() - then > 100) then = performance.now() - 16; raf = requestAnimationFrame(frame); } }

  wear(BODIES.d800); aim(); tune(grade); label(); play(false); [['stage', 'The blue verse'], ['5377', 'Banking away'], ['7080', 'Blackbird on a branch'], ['5074', 'Above the old city']].forEach(([id, t]) => lay(makePrint(id, t).p));
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(rig); addEventListener('scroll', reveal, { passive: true }); document.addEventListener('visibilitychange', wake);
  const fit = () => { wire(); reveal(); }; new ResizeObserver(fit).observe(about); document.fonts.ready.then(fit); fit();
})();
