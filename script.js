(() => {
  const $ = (s, o = document) => o.querySelector(s), $$ = (s, o = document) => [...o.querySelectorAll(s)], el = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };
  const P = window.PHOTOS, ALBUMS = window.ALBUMS, root = document.documentElement, calm = root.classList.contains('calm'), byId = new Map(P.map((p) => [p.id, p]));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, file = (p, s) => `assets/photos/${p.id}-${s}.webp`;
  const view = $('.view'), all = $('.all'); let walkTo = () => {}, photoEl = () => null;
  const numbered = (p) => { const l = P.filter((q) => q.album === p.album); return `${ALBUMS.find((a) => a.id === p.album).name}, ${l.indexOf(p) + 1} of ${l.length}`; };

  const soundBtn = $('.sound'), setSound = (v) => { Sound.set(v); soundBtn.setAttribute('aria-pressed', String(v)); }; soundBtn.addEventListener('click', () => setSound(!Sound.on));

  /* ================= the scroll ================= */
  if (!calm) {
    all.close();
    const strips = $('.strips'), opening = $('.opening'), box = $('.framed'), clouds = $('.clouds'), top = $('.top'), RATIO = 0.62;      // how much scrolling a strip takes, compared with its length
    const svgNS = 'http://www.w3.org/2000/svg';
    /* each album: its title and drawing, then its photographs side by side (one above the other on a phone) */
    const A = ALBUMS.map((a, n) => {
      const sec = el('section', 'strip'), pin = el('div', 'pin'), run = el('div', 'run'), head = el('header', 'title'), words = el('div'), h = el('h2'), line = el('p'), svg = document.createElementNS(svgNS, 'svg'), path = document.createElementNS(svgNS, 'path'), string = el('canvas', 'string');
      sec.id = a.id; h.id = `name-${a.id}`; sec.setAttribute('aria-labelledby', h.id); h.textContent = a.name; line.textContent = a.line;
      svg.setAttribute('viewBox', '0 0 1000 561'); svg.setAttribute('aria-hidden', 'true'); string.setAttribute('aria-hidden', 'true'); path.setAttribute('d', FIGURES[a.id]); svg.append(path); words.append(h, line); head.append(words, svg); run.append(head);
      const items = P.filter((p) => p.album === a.id).map((p, i, l) => {
        const f = el('figure'), b = el('a', 'photo'), im = el('img'), c = el('figcaption'), t = el('b'), s = el('span');
        b.href = file(p, 'l'); b.dataset.id = p.id; b.style.aspectRatio = `${p.w} / ${p.h}`; f.style.setProperty('--ar', p.w / p.h); im.alt = p.alt; im.draggable = false; b.append(im); t.textContent = p.title; s.textContent = `${i + 1} of ${l.length}`; c.append(t, s); f.append(b, c); run.append(f);
        return { p, f, b, im, i };
      });
      pin.append(string, run); sec.append(pin); strips.append(sec);
      return { ...a, n, sec, pin, run, head, svg, path, long: path.getTotalLength(), string, g: string.getContext('2d'), items, x: 0, plucks: [] };
    });
    photoEl = (p) => A.flatMap((a) => a.items).find((t) => t.p === p)?.b;
    let W = 0, H = 0, wide = true, raf = 0, then = 0, dots = 1, here = null;
    const want = (a) => clamp((scrollY - a.top - a.hold) / RATIO, 0, a.max);
    const wake = () => { if (!raf && W) { if (performance.now() - then > 100) then = performance.now() - 16; raf = requestAnimationFrame(frame); } };
    const measure = () => {
      W = root.clientWidth; H = innerHeight; wide = W > 820 && W > H * 0.9; dots = Math.min(devicePixelRatio || 1, 2); root.classList.toggle('wide', wide);
      const r = 771 / 1024, edge = parseFloat(getComputedStyle(top).paddingLeft), h = wide ? Math.min(H * 0.76, H - 130) : Math.min($('.hello').offsetTop - 106, H * 0.46), w = h * r;
      opening.to = { l: W - w - (wide ? W * 0.09 : edge), t: wide ? Math.max(84, (H - h) / 2 + 14) : 84, w, h }; opening.e = -1;
      for (const a of A) {
        const sw = a.svg.getBoundingClientRect().width; a.path.style.strokeWidth = 2000 / sw; a.path.style.strokeDasharray = a.long; a.drawn = null; a.at = null;
        if (wide) {
          a.max = Math.max(0, a.run.scrollWidth - W); a.hold = H * 0.12; a.sec.style.height = `${Math.round(a.max * RATIO + a.hold + H * 1.06)}px`; a.string.width = Math.round(W * dots); a.string.height = Math.round(80 * dots);
          for (const t of a.items) { t.x = t.f.offsetLeft; t.w = t.f.offsetWidth; } a.figR = a.head.offsetLeft + a.head.offsetWidth; a.figL = a.figR - sw;
        } else { a.sec.style.height = ''; a.run.style.transform = ''; a.max = 0; }
      }
      for (const a of A) { a.top = Math.round(a.sec.getBoundingClientRect().top + scrollY); if (wide) a.x = want(a); } wake();
    };
    const pluck = (a, x, force, note) => { a.plucks.push({ x, force, born: performance.now() }); if (a.plucks.length > 8) a.plucks.shift(); Sound.pluck(note, force); wake(); };
    /* the line under the photographs: still until something plucks it */
    const drawString = (a, now) => {
      const g = a.g, left = a.figL - a.x, right = a.figR - a.x; a.plucks = a.plucks.filter((p) => now - p.born < 2600); const busy = a.plucks.length > 0; if (!busy && a.drawn === a.x) return; a.drawn = busy ? null : a.x;
      g.setTransform(dots, 0, 0, dots, 0, 0); g.clearRect(0, 0, W, 80); g.strokeStyle = '#1f46e0'; g.lineWidth = 2; g.lineJoin = 'round';
      const span = (from, to) => {
        if (to - from < 2) return; g.beginPath();
        for (let x = from; ; x = Math.min(to, x + 8)) {
          let y = 0; for (const p of a.plucks) { if (p.x < from || p.x > to) continue; const t = (now - p.born) / 1000, d = Math.exp(-t * 2.6) * p.force * 22, s = x < p.x ? (x - from) / Math.max(1, p.x - from) : (to - x) / Math.max(1, to - p.x); y += d * (s * Math.cos(t * 46) + 0.3 * Math.sin(s * Math.PI * 2) * Math.cos(t * 92)); }
          g.lineTo(x, 40 + clamp(y, -36, 36)); if (x >= to) break;
        }
        g.stroke();
      };
      if (right > 0) { span(0, Math.min(W, left)); span(right, W); } else span(0, W);
    };
    const load = (t) => { if (!t.src) { t.src = true; t.im.decoding = 'async'; t.im.src = file(t.p, 'm'); } };
    const sharpen = (t) => { if (t.sharp) return; t.sharp = true; if (Math.max(t.b.clientWidth, t.b.clientHeight) * dots > 1350) { const big = new Image(); big.src = file(t.p, 'l'); big.decode().then(() => { t.im.src = big.src; }, () => {}); } };
    function frame(now) {
      raf = 0; const dt = clamp((now - then) / 1000, 0.001, 0.05), y = scrollY; then = now; let again = false;
      /* the opening photograph shrinks from the whole screen into its frame */
      const o = clamp(y / (H * 0.8)), e = o * o * (3 - 2 * o);
      if (e !== opening.e) { opening.e = e; const q = opening.to, l = q.l * e, t = q.t * e; box.style.cssText = `left:${l}px;top:${t}px;width:${mix(W, q.w, e)}px;height:${mix(H, q.h, e)}px;--dim:${1 - e}`; clouds.style.cssText = `left:${-l}px;top:${-t}px;width:${W}px;height:${H}px`; top.classList.toggle('inkname', l > (wide ? 150 : 60)); top.classList.toggle('inknav', t > 24); }
      let cur = null; const level = {};
      for (const a of A) {
        const r = a.sec.getBoundingClientRect(), cover = clamp((Math.min(H, r.bottom) - Math.max(0, r.top)) / H); if (cover > 0.5) cur = a; level[a.id] = Math.round(cover * 70) / 100; if (r.top > H * 1.5 || r.bottom < -H * 0.5) continue;
        const draw = wide ? clamp((H - r.top) / H - 0.2, 0, 0.8) / 0.8 : clamp((H * 0.96 - a.svg.getBoundingClientRect().top) / (H * 0.6)); if (draw !== a.draw) { a.draw = draw; a.path.style.strokeDashoffset = a.long * (1 - draw); }
        if (wide) {
          const to = want(a), was = a.x; a.x += (to - a.x) * (1 - Math.exp(-dt * 9)); if (Math.abs(to - a.x) < 0.3) a.x = to; else again = true; if (a.x !== a.at) { a.at = a.x; a.run.style.transform = `translate3d(${-a.x}px,0,0)`; }
          for (const t of a.items) { const c = t.x + t.w / 2 - W / 2; if (t.x - a.x < W * 2.2 && t.x + t.w - a.x > -W * 2) load(t); if (Math.abs(c - a.x) < W * 0.3) sharpen(t); if (cover > 0.9 && (was < c - 1) !== (a.x < c - 1)) pluck(a, W / 2, clamp(0.35 + Math.abs(a.x - was) / 90, 0.35, 1), t.i + a.n); }
          drawString(a, now); if (a.plucks.length) again = true;
        } else for (const t of a.items) { const q = t.b.getBoundingClientRect(); if (q.top < H * 2.5 && q.bottom > -H * 1.5) load(t); const m = q.top + q.height / 2 < H / 2; if (q.top < H && q.bottom > 0) { sharpen(t); if (t.mid !== undefined && m !== t.mid) Sound.pluck(t.i + a.n, 0.5); } t.mid = m; }
      }
      if (cur !== here) { here = cur; }
      const key = JSON.stringify(level); if (key !== frame.key) { frame.key = key; Sound.mix(level); } if (again) wake();
    }
    /* getting to a photograph */
    const spot = (a, t) => { if (wide) return Math.round(a.top + a.hold + clamp(t.x + t.w / 2 - W / 2, 0, a.max) * RATIO); const q = t.b.getBoundingClientRect(); return Math.round(scrollY + q.top + q.height / 2 - H / 2); };
    walkTo = (p, jump) => { for (const a of A) { const t = a.items.find((i) => i.p === p); if (!t) continue; scrollTo({ top: spot(a, t), behavior: jump ? 'instant' : 'smooth' }); if (jump) { if (wide) a.x = want(a); load(t); frame(performance.now()); } } };
    const step = (d) => { const l = [0]; for (const a of A) { l.push(a.top); for (const t of a.items) { const s = spot(a, t); if (s > l.at(-1) + 12) l.push(s); } } const next = d > 0 ? l.find((s) => s > scrollY + 8) : l.findLast((s) => s < scrollY - 8); if (next !== undefined) scrollTo({ top: next, behavior: 'smooth' }); };
    addEventListener('keydown', (e) => { if (view.open || all.open || e.target.closest('button, input, [role=slider]') || e.altKey || e.metaKey || e.ctrlKey) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); step(d); } });
    strips.addEventListener('click', (e) => { const b = e.target.closest('.photo'); if (!b || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(byId.get(b.dataset.id), b); });
    strips.addEventListener('focusin', (e) => { const b = e.target.closest('.photo'); for (const a of A) a.pin.scrollLeft = 0; if (b?.matches(':focus-visible')) walkTo(byId.get(b.dataset.id), true); });
    /* run the pointer across the line and it sounds */
    let py = null; addEventListener('pointermove', (e) => { if (!wide || e.pointerType !== 'mouse' || !here || view.open || all.open) return; const r = here.pin.getBoundingClientRect(), y = e.clientY - r.top - (here.string.offsetTop + 40); if (py !== null && Math.sign(y) !== Math.sign(py) && Math.abs(y - py) < 200) pluck(here, e.clientX, clamp(Math.abs(y - py) / 24, 0.4, 1), Math.floor(e.clientX / W * 8)); if (y) py = y; });
    addEventListener('scroll', wake, { passive: true }); addEventListener('resize', measure); document.fonts.ready.then(measure);
    $$('.album h3 a').forEach((l, i) => l.addEventListener('click', (e) => { e.preventDefault(); all.close(); scrollTo({ top: A[i].top, behavior: 'instant' }); }));      // an album's name in the Photos page takes you to it
    $$('.enter').forEach((b) => b.addEventListener('click', () => { if (b.classList.contains('loud')) setSound(true); scrollTo({ top: A[0].top, behavior: 'smooth' }); }));
    $$('a[href="#start"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: 'instant' }); }));
    $$('a[href="#about"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); $('#about').scrollIntoView({ behavior: 'instant' }); }));
    $('.to-all').addEventListener('click', () => { root.classList.add('held'); all.showModal(); const f = here && $(`#all-${here.id}`); if (f) all.scrollTop += f.getBoundingClientRect().top - 130; else all.scrollTop = 0; $('.all-shut').focus({ preventScroll: true }); Sound.hush(0.45); });
    $('.all-shut').addEventListener('click', () => all.close()); all.addEventListener('close', () => { root.classList.remove('held'); Sound.hush(1); });
    history.scrollRestoration = 'manual'; measure();
  }

  /* ================= one photograph, large ================= */
  const stage = $('.stage'); let now = null, layer = null, from = null, zoom = null, drag = null, idle = 0, pushed = false;
  const near = (p, d) => P[(P.indexOf(p) + d + P.length) % P.length];
  const stir = () => { view.classList.remove('alone'); clearTimeout(idle); idle = setTimeout(() => { if (view.open && !zoom && !view.matches(':has(.bar :focus-visible)')) view.classList.add('alone'); }, 2800); };
  const sized = (p) => { const cs = getComputedStyle(layer), w = layer.clientWidth - parseFloat(cs.paddingLeft) * 2, h = layer.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), k = Math.min(w / p.w, h / p.h, 1.35), i = $('img', layer); i.style.width = `${Math.round(p.w * k)}px`; i.style.height = `${Math.round(p.h * k)}px`; };
  const show = (p, dir) => {
    const old = layer; unzoom(true); now = p; layer = el('div', 'layer'); const i = new Image(), big = new Image(); i.alt = p.alt; i.draggable = false; i.src = file(p, 'm'); layer.append(i); stage.append(layer); sized(p); big.src = file(p, 'l'); big.decode().then(() => { i.src = big.src; }, () => {});
    $('.cap b').textContent = p.title; $('.cap span').textContent = numbered(p); history.replaceState(history.state, '', `#photo-${p.id}`); [1, -1].forEach((d) => { new Image().src = file(near(p, d), 'm'); });
    if (!old) return; $$('.layer', stage).forEach((l) => { if (l !== layer && l !== old) l.remove(); }); if (calm) { old.remove(); return; } Sound.turn();
    const o = { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }, a = { opacity: 0, transform: `translateX(${dir * 9}vw)` }, b = { opacity: 1, transform: 'none' }, c = { opacity: 0, transform: `translateX(${dir * -9}vw)` };
    layer.animate([a, b], { ...o, fill: 'backwards' }); old.animate([b, c], o).finished.then(() => old.remove(), () => {});
  };
  const fly = (box, back) => { const i = $('img', layer), a = box.getBoundingClientRect(), b = i.getBoundingClientRect(), f = { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.height / b.height})` }, n = { transform: 'none' }; return i.animate(back ? [n, f] : [f, n], { duration: back ? 320 : 520, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }).finished; };
  function open(p, box) {
    if (view.open) return; from = all.open && !calm ? 'all' : 'walk'; view.className = 'view opening'; view.showModal(); view.focus(); root.classList.add('held'); layer = null; stage.textContent = ''; if (box) { history.pushState({ view: 1 }, ''); pushed = true; } show(p, 1); stir(); Sound.hush(0.35); Sound.open();
    if (box && !calm) { const b = () => { box.style.visibility = ''; }; box.style.visibility = 'hidden'; fly(box).then(b, b); }
  }
  const shut = () => {
    if (!view.open || view.classList.contains('closing')) return; unzoom(true); clearTimeout(idle); view.classList.remove('alone', 'opening'); view.classList.add('closing'); if (from !== 'all' && !calm) { root.classList.remove('held'); walkTo(now, true); } const grid = from === 'all' || calm, box = grid ? $(`.frame[data-id="${now.id}"]`) : photoEl(now);
    const done = () => { view.close(); view.className = 'view'; stage.textContent = ''; layer = null; if (from !== 'all') root.classList.remove('held'); box?.focus({ preventScroll: true }); Sound.hush(from === 'all' ? 0.45 : 1); };
    { const r = box.getBoundingClientRect(); if (grid && (r.bottom < 80 || r.top > innerHeight - 40)) box.scrollIntoView({ block: 'center', behavior: 'instant' }); if (calm) { done(); return; } fly(box, true).then(done, done); return; }
  };
  const leave = () => { if (pushed) history.back(); else { history.replaceState(null, '', location.pathname + location.search); shut(); } };
  addEventListener('popstate', () => { if (pushed) { pushed = false; shut(); } });
  const go = (d) => { if (!view.classList.contains('closing')) { show(near(now, d), d); stir(); } };
  $('.next').addEventListener('click', () => go(1)); $('.prev').addEventListener('click', () => go(-1)); $('.shut').addEventListener('click', leave);
  view.addEventListener('cancel', (e) => { e.preventDefault(); if (zoom) unzoom(); else leave(); });
  view.addEventListener('keydown', (e) => { stir(); if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'z') { if (zoom) unzoom(); else zoomAt(innerWidth / 2, innerHeight / 2); } });
  const place = (slow) => { const i = $('img', layer), x = Math.max(0, (zoom.w * zoom.k - innerWidth) / 2 + 40), y = Math.max(0, (zoom.h * zoom.k - innerHeight) / 2 + 40); zoom.x = clamp(zoom.x, -x, x); zoom.y = clamp(zoom.y, -y, y); i.style.transition = slow && !calm ? 'transform .4s cubic-bezier(.2,.8,.2,1)' : 'none'; i.style.transform = `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.k})`; };
  function zoomAt(x, y) { const r = $('img', layer).getBoundingClientRect(), k = clamp(now.w / r.width, 1.8, 3); zoom = { w: r.width, h: r.height, k, x: (r.left + r.width / 2 - x) * (k - 1), y: (r.top + r.height / 2 - y) * (k - 1) }; view.classList.add('zoomed'); view.classList.remove('alone'); place(true); }
  function unzoom(fast) { if (!zoom) return; zoom = null; view.classList.remove('zoomed'); const i = $('img', layer); i.style.transition = fast || calm ? 'none' : 'transform .35s cubic-bezier(.2,.8,.2,1)'; i.style.transform = ''; stir(); }
  view.addEventListener('pointermove', (e) => { if (!zoom) stir(); if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 6) drag.moved = true; if (zoom && drag.moved) { zoom.x = drag.zx + dx; zoom.y = drag.zy + dy; place(); } });
  stage.addEventListener('pointerdown', (e) => { if (e.button || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, zx: zoom?.x, zy: zoom?.y, img: e.target.tagName === 'IMG' }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointerup', (e) => { const d = drag; if (!d || e.pointerId !== d.id) return; drag = null; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (zoom) { if (!d.moved) unzoom(); return; } if (d.moved) { if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1); else if (dy > 90) leave(); return; } if (d.img) zoomAt(e.clientX, e.clientY); else if (e.pointerType === 'mouse') leave(); else stir(); });
  stage.addEventListener('pointercancel', () => { drag = null; });
  let wheel = 0; view.addEventListener('wheel', (e) => { if (zoom || performance.now() - wheel < 650 || Math.abs(e.deltaY) < 12) return; wheel = performance.now(); go(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  addEventListener('resize', () => { if (view.open && layer) { unzoom(true); sized(now); } });
  $$('.frame').forEach((f) => f.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(byId.get(f.dataset.id), f); }));
  const link = byId.get(location.hash.replace('#photo-', '')); if (link) { walkTo(link, true); open(link, null); }
})();
