// Windsor behaviours (library ref framer-windsor-deep; springs, scroll targets and geometry from its dossier), shared by every route.
// Idle rule: the animation loop runs only while a spring is still moving or the page is scrolling; decorative loops step at 30 fps and only while on screen.
(() => {
  const d = document, root = d.documentElement, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  // Bobby, 2026-11-30: every animation plays for everyone, Reduce Motion included (his phone has it on). The logos keep their pause button.
  const reduce = false;
  const mqPhone = matchMedia('(max-width: 809.98px)'); const phone = () => mqPhone.matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, p) => a + (b - a) * p;
  const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
  d.addEventListener('touchstart', () => {}, { passive: true }); // lets :active press states show on iOS

  // Chrome can drop a class-triggered transition on a fresh load (measured on Active Air). Confirm it began; if not, replay on the next frames.
  const start = (el, cls, probe, k = 0) => {
    el.classList.add(cls); probe = probe || el;
    if (reduce || !probe.getAnimations || probe.getAnimations().length || k > 3) return;
    el.classList.remove(cls); void el.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => start(el, cls, probe, k + 1)));
  };
  const once = (els, cls, opts, probeSel) => { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { start(e.target, cls, probeSel ? e.target.querySelector(probeSel) : null); io.unobserve(e.target); } }), opts); els.forEach(el => io.observe(el)); return io; };
  const onView = (el, cb, opts) => { const io = new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting, e)), opts); io.observe(el); return io; };

  /* ---------- hero: film fades in from scale 1.2 over 3 s; words blur in; stats and actions rise ---------- */
  const split = el => { const ws = []; const walk = n => [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = d.createDocumentFragment(); c.textContent.split(/([ \t\n]+)/).forEach(p => { if (!p) return; if (/^[ \t\n]+$/.test(p)) f.appendChild(d.createTextNode(' ')); else { const s = d.createElement('span'); s.className = 'w blurword'; s.textContent = p; f.appendChild(s); ws.push(s); } }); c.replaceWith(f); } else if (c.nodeType === 1) walk(c); }); walk(el); return ws; };
  const animWords = (ws, cfg) => ws.forEach((w, i) => { if (reduce) { w.style.opacity = 1; w.style.filter = 'none'; w.style.transform = 'none'; return; }
    const a = w.animate([{ opacity: .001, filter: 'blur(10px)', transform: 'translateY(10px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }], { duration: cfg.dur, delay: cfg.delay + i * cfg.stagger, easing: cfg.ease, fill: 'forwards' });
    a.onfinish = () => { w.style.opacity = 1; w.style.filter = 'none'; w.style.transform = 'none'; a.cancel(); w.classList.remove('blurword'); }; });
  const hero = $('.hero');
  if (hero) {
    const vid = hero.querySelector('.vid'), v = hero.querySelector('video');
    if (v) { // choose the file before anything loads: phones get the 9:16 film
      const portrait = matchMedia('(max-aspect-ratio: 4/5)').matches;
      v.poster = portrait ? v.dataset.posterM : v.dataset.poster; v.src = portrait ? v.dataset.srcM : v.dataset.src; v.load();
      const play = () => v.play().catch(() => {});
      if (!reduce) { play(); ['touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, play, { once: true, passive: true, capture: true })); }
      onView(hero, on => { if (reduce) return; on ? play() : v.pause(); });
    }
    const words = $$('.hero [data-words]').flatMap(split);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (vid) start(vid, 'in'); animWords(words, { dur: 1100, delay: 250, stagger: 50, ease: 'cubic-bezier(.22,.9,.3,1)' });
      $$('.hero .rise').forEach((el, i) => setTimeout(() => start(el, 'in'), 400 + i * 90)); }));
  }
  /* ---------- hero quick facts (version A): one fact at a time; its line draws across as the timer, then the next blurs in. Tap to skip. Runs only while the hero is on screen. ---------- */
  const facts = $('.hero .stats');
  if (facts && root.dataset.facts === 'a') {
    const it = [...facts.children]; let i = 0, tm = 0, first = true; const dur = 4200;
    it.forEach(x => x.classList.remove('cur'));
    const show = k => { it[i].classList.remove('cur'); i = k % it.length; start(it[i], 'cur', it[i].querySelector('.ln')); };
    const run = () => { clearTimeout(tm); tm = setTimeout(() => { show(i + 1); run(); }, dur + 300); };
    facts.addEventListener('click', () => { show(i + 1); run(); });
    onView(hero, on => { clearTimeout(tm); if (!on) return; if (first) { first = false; tm = setTimeout(() => { show(0); run(); }, 600); } else { show(i); run(); } });
  }
  // inner-page heads use the same word reveal
  $$('.phead [data-words]').forEach(h => { const ws = split(h); requestAnimationFrame(() => animWords(ws, { dur: 1000, delay: 150, stagger: 45, ease: 'cubic-bezier(.22,.9,.3,1)' })); });
  $$('.phead .rise').forEach((el, i) => setTimeout(() => start(el, 'in'), 350 + i * 90));

  // about/gallery versions that aren't chosen are hidden: their elements take no part in the reveals
  // (decided from the chosen version, not from layout, so it works even if the stylesheet is still loading)
  $$('.abv,.gvx').forEach(v => { const shown = v.classList.contains('abv' + root.dataset.about) || v.classList.contains('gvx' + root.dataset.gallery);
    if (!shown) v.querySelectorAll('.up,.from-l,.from-r').forEach(e => e.classList.remove('up', 'from-l', 'from-r')); });
  // the original about and gallery are hidden whenever a version is chosen (Fleet billboard + Stacking cards are the defaults)
  [[$('.about'), root.dataset.about], [$('.gv0'), root.dataset.gallery]].forEach(([el, v]) => { if (el && v !== '0') el.querySelectorAll('.up,.from-l,.from-r').forEach(e => e.classList.remove('up', 'from-l', 'from-r')); });
  /* ---------- reveals (once) ---------- */
  once($$('.pre'), 'on', { threshold: .5 }, 'i');
  once($$('.from-l,.from-r'), 'in', { rootMargin: '0px 0px -60px 0px' });
  once($$('.up'), 'in', { rootMargin: '0px 0px -40px 0px' });
  once($$('.mcard'), 'in', { threshold: .3 });
  once($$('.scard'), 'in', { threshold: .5 });
  // fast-scroll catch-up: anything already scrolled past is shown, never left blank
  // (speed pass, Dec 5: same rule, but the browser reports "fully above the screen" itself, so nothing is measured on scroll frames)
  { const past = new IntersectionObserver(es => es.forEach(e => { const el = e.target, c = el.classList; if (c.contains('in') || c.contains('on')) { past.unobserve(el); return; }
      if (e.isIntersecting && e.boundingClientRect.bottom < 1) { c.add(c.contains('pre') ? 'on' : 'in'); past.unobserve(el); } }), { rootMargin: '100000px 0px -100% 0px', threshold: 1 });
    $$('.up,.from-l,.from-r,.mcard,.pre').forEach(el => past.observe(el)); }

  /* ---------- partners carousel: continuous drift, stepped at 30 fps, only while on screen ---------- */
  $$('.ticker').forEach(t => {
    const ul = t.querySelector('ul'); if (!ul) return; let x = 0, iv = 0, half = 0; const speed = 45; // px/s (reference speed estimated 40–60)
    const measure = () => { half = ul.scrollWidth / 2; };
    measure(); addEventListener('resize', measure);
    if (reduce) return;
    onView(t, on => { clearInterval(iv); if (on && !paused) iv = setInterval(() => { x -= speed / 30; if (-x >= half) x += half; ul.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; }, 1000 / 30); });
    const pb = t.parentElement.querySelector('.tpause'); let paused = false;
    if (pb) pb.addEventListener('click', () => { paused = !paused; pb.setAttribute('aria-pressed', paused); pb.innerHTML = paused ? '<span aria-hidden="true">▶</span> Play logos' : '<span aria-hidden="true">❚❚</span> Pause logos'; clearInterval(iv); if (!paused) iv = setInterval(() => { x -= speed / 30; if (-x >= half) x += half; ul.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; }, 1000 / 30); });
    t.addEventListener('pointerenter', () => { if (matchMedia('(hover:hover)').matches) clearInterval(iv); });
    t.addEventListener('pointerleave', () => { if (matchMedia('(hover:hover)').matches) { clearInterval(iv); iv = setInterval(() => { x -= speed / 30; if (-x >= half) x += half; ul.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; }, 1000 / 30); } });
  });

  /* ---------- impact: rolling emphasis (crossfade every 3 s, only while on screen) ---------- */
  $$('.roll').forEach(r => { const s = [...r.children]; let i = 0, iv = 0; s[0].classList.add('on'); if (reduce) return;
    onView(r, on => { clearInterval(iv); if (on) iv = setInterval(() => { s[i].classList.remove('on'); i = (i + 1) % s.length; s[i].classList.add('on'); }, 3000); }); });

  /* ---------- dot globe centred on Fairfield County (cobe), 30 fps, only while on screen ---------- */
  const gEl = $('.globe');
  if (gEl) {
    once([gEl], 'in', { threshold: .2 });
    const cv = gEl.querySelector('canvas'); let globe = null, iv = 0, t0 = 0;
    let building = null; const build = () => building || (building = make()); // one build, however many callers
    const make = async () => {
      if (globe || !cv) return;
      try { const { default: createGlobe } = await import('https://cdn.jsdelivr.net/npm/cobe@0.6.3/+esm');
        const size = cv.offsetWidth, dpr = Math.min(2, devicePixelRatio || 1);
        const towns = JSON.parse(gEl.dataset.towns || '[]');
        const base = { phi: 3 * Math.PI / 2 - (-73.2 * Math.PI / 180), theta: 41.2 * Math.PI / 180 * .62 }; // cobe focus formula: centres Connecticut (41.2 N, 73.2 W)
        globe = createGlobe(cv, { devicePixelRatio: dpr, width: size * dpr, height: size * dpr, phi: base.phi, theta: base.theta, dark: 0, diffuse: 1.2, mapSamples: 16000, mapBrightness: 6, baseColor: [.86, .93, .97], markerColor: [0, .5, .89], glowColor: [.93, .97, 1], scale: 1.05, markers: towns.map(([la, lo]) => ({ location: [la, lo], size: .035 })),
          onRender: st => { const s = (performance.now() - t0) / 1000; st.phi = base.phi + (reduce ? 0 : Math.sin(s / 6) * .18); st.width = size * dpr; st.height = size * dpr; if (globe && globe.toggle) globe.toggle(false); } }); // one frame per tick: stepped at 30 fps below
        globe.toggle && globe.toggle(false);
      } catch (e) { gEl.classList.add('nogl'); }
    };
    // cobe draws on its own rAF; pause it off screen so idle frames stay at zero
    // speed pass, Dec 6: the globe (WebGL set-up, about 40 ms of work) is built while the browser is idle a screen or two before it arrives,
    // so that work no longer lands in the middle of a scroll. It still starts drawing only when it comes on screen.
    { const pre = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; pre.disconnect(); (window.requestIdleCallback || (f => setTimeout(f, 1)))(() => build(), { timeout: 600 }); }, { rootMargin: '1600px 0px' }); pre.observe(gEl); }
    onView(gEl, async on => { clearInterval(iv); if (on) { await build(); t0 = t0 || performance.now(); if (globe && globe.toggle) { globe.toggle(true); if (!reduce) iv = setInterval(() => globe.toggle(true), 1000 / 30); } } else { globe && globe.toggle && globe.toggle(false); } }, { rootMargin: '100px 0px' });
  }

  /* ---------- springs + scroll targets (Framer onScrollTarget; stiffness 500 / damping 60 / mass 1) ---------- */
  class Spring { constructor(v, k = 500) { this.x = v; this.v = 0; this.t = v; this.k = k; }
    step(dt) { const k = this.k, c = 60; let n = Math.max(1, Math.ceil(dt / .004)); const h = dt / n;
      while (n-- > 0) { const a = -k * (this.x - this.t) - c * this.v; this.v += a * h; this.x += this.v * h; }
      if (Math.abs(this.x - this.t) < 1e-3 && Math.abs(this.v) < 1e-3) { this.x = this.t; this.v = 0; } return this.x; }
    get busy() { return this.x !== this.t || this.v !== 0; } }
  const S = {}; const sp = (k, v, stiff) => (S[k] ||= new Spring(v, stiff));
  const prog = (y, top, h, thr, vh) => clamp((y - (top - 1 - thr * vh)) / h, 0, 1);

  const sol = $('#sol'), why = $('#why'), anim = $('#ctaAnim'), hdr = $('#hdr');
  const film = sol && sol.querySelector('.sol-film');
  let geo = {};
  // Phones: the service cards ride the browser's own scrolling (position: sticky) instead of a script-set transform.
  // Measured in the iOS Simulator on Dec 1: script-moved cards trail iPhone's native scroll by a frame and catch up in
  // double steps (12, 0, 25 px), which reads as bumps. Each card gets an invisible slot placed so it arrives exactly where
  // and when the scripted version did (cards 2-4 slide in 1:1 with the finger, card 1 rises 252 px after the panel pins),
  // sticks in the deck, and leaves with the panel.
  const deck = () => {
    if (!sol) return; const wraps = $$('.scard-wrap'), home = sol.querySelector('.sol-cards'), st = sol.querySelector('.sol-sticky');
    let slots = $$('.sol-slot');
    if (!phone()) { if (slots.length) { wraps.forEach(w => { w.style.transform = ''; home.appendChild(w); }); slots.forEach(x => sol.removeChild(x)); } return; }
    if (!slots.length) { slots = wraps.map(() => { const x = document.createElement('div'); x.className = 'sol-slot'; sol.appendChild(x); return x; }); wraps.forEach((w, i) => { w.style.transform = ''; slots[i].appendChild(w); }); }
    const cs = getComputedStyle(sol), padT = parseFloat(cs.paddingTop), padB = parseFloat(cs.paddingBottom), stTop = parseFloat(getComputedStyle(st).top) || 0;
    const solTop = docTop(sol), pin = solTop + padT - stTop, release = solTop + sol.offsetHeight - padB - stTop - st.offsetHeight;
    const land = [pin + 252, ...[1, 2, 3].map(i => docTop($('#sp' + i)))];
    slots.forEach((x, i) => { const t = stTop + home.offsetTop + i * 14; x.style.top = (land[i] + t - solTop) + 'px'; x.style.height = Math.max(0, release - land[i]) + 'px'; x.firstElementChild.style.setProperty('--t', t + 'px'); });
  };
  const measure = () => {
    deck();
    const vh = innerHeight; geo = { vh };
    if (sol) { geo.solTop = docTop(sol); geo.solH = sol.offsetHeight; geo.sp = [1, 2, 3].map(i => docTop($('#sp' + i))); geo.card0 = docTop($('[data-sc="0"]')); }
    if (why) { geo.whyTop = docTop(why); geo.whyH = why.offsetHeight; geo.trig = [1, 2, 3, 4].map(i => docTop($('#tr' + i))); const tr = $('#track'); geo.trackTravel = Math.max(0, tr.scrollWidth - tr.parentElement.offsetWidth); }
    if (anim) { geo.A = docTop(anim); geo.ctaTop = docTop($('#cta')); geo.ctaH = $('#cta').offsetHeight; }
    geo.heroH = hero ? hero.offsetHeight : 0;
    ver++; kick();
  };

  /* services film: an image sequence scrubbed by the section's scroll (forward and reverse), drawn to a sticky canvas */
  const seq = { frames: [], n: 0, ready: false, cur: -1, want: 0 };
  if (film) {
    const cv = film.querySelector('canvas'), ctx = cv && cv.getContext('2d');
    const portrait = () => matchMedia('(max-aspect-ratio: 4/5)').matches;
    const base = () => portrait() ? film.dataset.seqM : film.dataset.seq;
    seq.n = +film.dataset.count || 0;
    const fit = () => { if (!cv) return; const r = cv.getBoundingClientRect(), dpr = portrait() ? 1 : Math.min(2, devicePixelRatio || 1); /* phone frames are 405 px wide: a 1x canvas loses nothing and draws 4x fewer pixels */ cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); seq.cur = -1; draw(); };
    // draws the frame for the current scroll position, blending into the next frame so a slow scroll glides instead of stepping
    const ok = im => im && im.complete && im.naturalWidth;
    // speed pass, Dec 5: frames around the scroll position are decoded ahead of time off the main thread (ImageBitmap); the same pixels are drawn,
    // and a frame that is not ready yet is drawn from its <img> exactly as before.
    const bmp = []; let warmAt = -1, warmDir = 1;
    const warm = () => { if (!window.createImageBitmap || !window.fetch) return; const c = Math.round(seq.want); if (c === warmAt) return; if (warmAt >= 0) warmDir = c > warmAt ? 1 : -1; warmAt = c;
      const lo = Math.max(0, c - (warmDir > 0 ? 3 : 8)), hi = Math.min(seq.n - 1, c + (warmDir > 0 ? 8 : 3));
      for (let i = 0; i < seq.n; i++) { const b = bmp[i]; if (b && b.close && (i < lo - 4 || i > hi + 4)) { b.close(); bmp[i] = 0; } }
      for (let i = lo; i <= hi; i++) { if (bmp[i] || !ok(seq.frames[i])) continue; bmp[i] = 1;
        fetch(seq.frames[i].src).then(r => r.blob()).then(createImageBitmap).then(b => { if (bmp[i] !== 1 || i < warmAt - 12 || i > warmAt + 12) { b.close(); if (bmp[i] === 1) bmp[i] = 0; return; } bmp[i] = b; }, () => { bmp[i] = -1; }); } };
    const paint = (im, alpha, i) => { const cw = cv.width, ch = cv.height, sc = Math.max(cw / im.naturalWidth, ch / im.naturalHeight), w = im.naturalWidth * sc, h = im.naturalHeight * sc; const b = bmp[i]; ctx.globalAlpha = alpha; ctx.drawImage(b && b.width === im.naturalWidth ? b : im, (cw - w) / 2, (ch - h) / 2, w, h); ctx.globalAlpha = 1; };
    const draw = () => { if (!ctx || !seq.n) return; warm(); const f = clamp(seq.want, 0, seq.n - 1), i = Math.floor(f), t = f - i;
      let a = i; if (!ok(seq.frames[a])) { a = -1; for (let k = 1; k < seq.n; k++) { if (ok(seq.frames[i - k])) { a = i - k; break; } if (ok(seq.frames[i + k])) { a = i + k; break; } } }
      if (a < 0) return; const b = a === i && t > .04 && ok(seq.frames[i + 1]) ? i + 1 : -1;
      const key = b < 0 ? a : a + Math.round(t * 16) / 16; if (key === seq.cur) return; seq.cur = key;
      paint(seq.frames[a], 1, a); if (b >= 0) paint(seq.frames[b], Math.round(t * 16) / 16, b); if (!seq.live) { seq.live = true; film.classList.add('live'); } };
    seq.draw = draw;
    const load = () => { if (seq.ready || !seq.n) return; seq.ready = true; const b = base(); let active = 0, next = 0; const order = [];
      for (let step = 8; step >= 1; step = step >> 1) for (let i = 0; i < seq.n; i += step) if (!order.includes(i)) order.push(i); // coarse pass first, then fill in
      const pump = () => { while (active < 6 && next < order.length) { const i = order[next++], im = new Image(); im.decoding = 'async'; active++; im.onload = im.onerror = () => { active--; if (Math.abs(i - seq.want) < 9) warmAt = -1; if (Math.abs(i - seq.want) < 6) { seq.cur = -1; draw(); } pump(); }; im.src = `${b}${String(i + 1).padStart(3, '0')}.webp`; seq.frames[i] = im; } };
      pump(); };
    onView(sol, on => { if (on) { load(); fit(); } }, { rootMargin: '600px 0px' });
    addEventListener('resize', () => { fit(); });
  }

  // Ring arms (CTA): 7 arms, base rotations -90..90, arm 1 and 7 one tile
  const base = [-90, -60, -30, 0, 30, 60, 90], xs = [-600, -400, -200, 0, 200, 400, 600];
  const arms = $$('.arm');
  const ctaWords = $$('[data-words-view]').flatMap(split); let ctaWordsDone = false;

  let running = false, last = 0, scrolling = 0;
  // speed pass, Dec 5: elements are looked up once instead of on every frame, and a frame is skipped when nothing it depends on has changed
  // (same scroll position, same measurements, every spring at rest), so it would write exactly what the previous frame wrote.
  const scWraps = $$('.scard-wrap'), wCards = $$('.wcard'), wOn = [], elTrack = $('#track'), elWrap = $('#wrap'), elCircle = $('#circle'), elCtext = $('#ctext');
  let fY = -1, fVer = -1, fBusy = true, ver = 0;
  const frame = (now, sync) => {
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    const y = scrollY, g = geo, vh = g.vh, mob = phone(); let busy = false;
    if (y === fY && ver === fVer && !fBusy) { if (sync) return; if (performance.now() - scrolling < 120) requestAnimationFrame(frame); else running = false; return; }
    // phones: scroll-driven motion locks to the finger (no trailing spring, which read as lag on iPhone); desktop keeps the reference springs
    const set = (key, init, target, stiff) => { const s = sp(key, init, stiff); s.t = target; if (mob) { s.x = target; s.v = 0; return target; } const v = s.step(dt); if (s.busy) busy = true; return v; };

    if (sol) {
      // film progress: frame 0 holds while the title arrives, then runs to the last frame as the last card lands
      if (film && seq.n) { const p = clamp((y - (g.solTop - vh * .2)) / (g.solH - vh * .9), 0, 1); const f = set('film', 0, p * (seq.n - 1), 200); seq.want = f; seq.draw(); }
      const wraps = scWraps;
      // Scroll-driven sequences run for everyone, Reduce Motion included: they move only while the visitor scrolls, like the film and the ring.
      if (!mob) { // phones: the cards ride native scrolling (see deck())
        const c0 = clamp((y + vh - g.card0) / 252, 0, 1);
        wraps[0].style.transform = `translateY(${set('c0', 389, lerp(389, 0, c0))}px)`;
        for (let i = 1; i < 4; i++) { const p = prog(y, g.sp[i - 1], vh, 1, vh); const from = 720; wraps[i].style.transform = `translateY(${set('c' + i, from, lerp(from, 0, p))}px)`; }
      }
    }
    if (why) {
      const wc = wCards;
      { const p = prog(y, g.whyTop, mob ? Math.max(1, g.whyH - vh * 1.1) : g.whyH, 0, vh); const travel = mob ? g.trackTravel : 2000; elTrack.style.transform = `translateX(${set('trk', 0, lerp(0, -travel, p)).toFixed(1)}px)`; }
      g.trig.forEach((t, i) => { if (!wOn[i] && y >= t - 1 - vh) { wOn[i] = true; wc[i].classList.add('on'); } });
    }
    if (anim) {
      const A = g.A;
      const pArms = prog(y, A + 400, 873, 1, vh), pRot = prog(y, A + 1003, 3004, 1, vh), pScale = prog(y, A + 1114, 2080, 1, vh), pText = prog(y, A + 2832, 1175, 1, vh);
      arms.forEach((a, i) => { const r = set('ar' + i, -base[i], lerp(-base[i], 0, pArms)), x = set('ax' + i, xs[i], lerp(xs[i], 0, pArms)); a.style.transform = `translate(-50%,-50%) translateX(${x}px) rotate(${base[i] + r}deg)`; });
      elWrap.style.transform = `rotate(${set('wr', 0, lerp(0, -120, pRot))}deg)`;
      elCircle.style.transform = `scale(${set('cs', 1, lerp(1, .8, pScale))})`;
      const tx = set('tx', 746, lerp(746, 0, pText));
      elCtext.style.transform = mob ? `translateY(${tx}px)` : `translate(-50%,-50%) translateY(${tx}px)`;
      if (!ctaWordsDone && pText > .35) { ctaWordsDone = true; animWords(ctaWords, { dur: 400, delay: 50, stagger: 50, ease: 'cubic-bezier(.3,.9,.4,1)' }); }
    }
    // header logo: white over the hero film and the dark end of the CTA, colour on light sections
    if (hdr) { const probe = y + 40; let light = !!hero && (mob ? y < 30 : probe < g.heroH); if (sol && probe > g.solTop + 60 && probe < g.solTop + g.solH - 120) light = true; if (anim && probe > g.ctaTop + g.ctaH * .2 && probe < g.ctaTop + g.ctaH) light = true; if (hdr.dataset.over === 'dark' && probe < 400) light = true; hdr.classList.toggle('dark', !light); }

    fY = y; fVer = ver; fBusy = busy;
    if (sync) return; // phones also run a step inside the scroll event itself (below)
    if (busy || performance.now() - scrolling < 120) requestAnimationFrame(frame); else running = false;
  };
  const kick = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  // phones: position the cards and film inside the scroll event, the same moment the page moves, so a slow scroll never trails by a frame
  addEventListener('scroll', () => { scrolling = performance.now(); if (phone()) frame(scrolling, true); kick(); }, { passive: true });
  addEventListener('resize', measure); addEventListener('load', measure); measure();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(measure);

  /* ---------- information blocks (?info=2: numbered rows open on tap; ?info=3: timeline lights up and its line fills as you scroll) ---------- */
  const info = root.dataset.info;
  const rowsOn = info === '0' || info === '4'; // the item-card rows are the default layout (Bobby, Dec 1)
  if (info === '2' || rowsOn) $$('.item').forEach((it, k) => { const h = it.querySelector('h3'), p = it.querySelector('p'); if (!h || !p) return;
    const id = 'it' + k; p.id = id; const b = d.createElement('button'); b.type = 'button'; b.className = 'ib'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', id);
    b.append(...h.childNodes); const pl = d.createElement('span'); pl.className = 'pl'; pl.setAttribute('aria-hidden', 'true'); b.append(pl); h.append(b);
    b.addEventListener('click', () => { const on = !it.classList.contains('open'); it.classList.toggle('open', on); b.setAttribute('aria-expanded', on); });
    if (rowsOn && !it.previousElementSibling) { it.classList.add('open'); b.setAttribute('aria-expanded', 'true'); } }); // combo: the first row of each list starts open, so visitors see the rows hold detail
  if (info === '3' || rowsOn) {
    const rows = $$(rowsOn ? '.item' : '.item,.step'), lists = $$(rowsOn ? '.items' : '.items,.steps'); // combo touches only the item cards
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('lit', e.isIntersecting || e.boundingClientRect.top < 0)), { rootMargin: '0px 0px -38% 0px' });
    rows.forEach(r => io.observe(r));
    let q = 0; const fill = () => { q = 0; const line = innerHeight * .62; lists.forEach(l => { const r = l.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return; l.style.setProperty('--tl', clamp((line - r.top) / r.height, 0, 1).toFixed(3)); }); };
    addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(fill); }, { passive: true }); addEventListener('resize', fill); fill();
  }

  /* ---------- FAQ accordion ---------- */
  $$('.faq li button').forEach(b => b.addEventListener('click', () => { const li = b.closest('li'), on = !li.classList.contains('on'); li.classList.toggle('on', on); b.setAttribute('aria-expanded', on); }));

  /* ---------- menu ---------- */
  const kb = $('.kebab'), menu = $('#menu');
  if (kb && menu) {
    // links inside a closed group are skipped by Tab; opening a group closes the other one (one open at a time, like the reference)
    const tabs = () => { const o = d.body.classList.contains('mopen'); menu.querySelectorAll('a,button').forEach(a => { const g = a.closest('.mpanel'); a.tabIndex = o && (!g || g.closest('.mgrp').classList.contains('open')) ? 0 : -1; }); };
    const groups = [...menu.querySelectorAll('.mgrp')];
    const openGroup = (g, on) => { groups.forEach(x => { const v = x === g ? on : false; x.classList.toggle('open', v); x.querySelector('.mtog').setAttribute('aria-expanded', v); }); tabs(); };
    groups.forEach(g => g.querySelector('.mtog').addEventListener('click', () => openGroup(g, !g.classList.contains('open'))));
    const set = o => { d.body.classList.toggle('mopen', o); kb.setAttribute('aria-expanded', o); kb.setAttribute('aria-label', o ? 'Close menu' : 'Menu'); menu.setAttribute('aria-hidden', !o); if (!o) openGroup(null, false); tabs(); if (o) menu.querySelector('a').focus(); };
    set(false); kb.addEventListener('click', () => set(!d.body.classList.contains('mopen')));
    menu.addEventListener('click', e => { if (e.target === menu || e.target.closest('a') || e.target.closest('[data-assist]')) set(false); });
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && d.body.classList.contains('mopen')) { set(false); kb.focus(); } });
    d.addEventListener('keydown', e => { if (e.key !== 'Tab' || !d.body.classList.contains('mopen')) return; const f = [kb, ...[...menu.querySelectorAll('a,button')].filter(a => a.tabIndex === 0)]; const i = f.indexOf(d.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } });
  }

  /* ---------- call/book dock on phones: after the first screen, hidden over the footer and the CTA ring ---------- */
  const dock = $('.dock'), first = $('.hero, .phead'), foot = $('.foot');
  if (dock && first) { let past = false; const busy = new Set(); const upd = () => { const on = past && !busy.size; dock.classList.toggle('show', on); d.body.classList.toggle('docked', on); };
    onView(first, v => { past = !v; upd(); }, { rootMargin: '-80px 0px 0px 0px' });
    [foot, $('.cta .ctext')].filter(Boolean).forEach(el => onView(el, v => { v ? busy.add(el) : busy.delete(el); upd(); }, { rootMargin: '0px 0px -10% 0px' })); }

  /* (the dot that followed the pointer was removed on Dec 5, 2026: it trails by design, and the owner read that as a slow mouse) */

  /* ---------- gallery filter ---------- */
  /* ---------- blog: topic filter and "On this page" highlight ---------- */
  $$('.bfilters').forEach(f => { const btns = [...f.querySelectorAll('button')], items = $$('.bidx [data-k]').filter(e => e.tagName !== 'BUTTON');
    btns.forEach(b => b.addEventListener('click', () => { btns.forEach(x => x.setAttribute('aria-pressed', x === b)); const k = b.dataset.k; items.forEach(it => { it.hidden = k !== 'all' && it.dataset.k !== k; });
      const g = $('.np-grid'); if (g) g.classList.toggle('filtered', k !== 'all'); })); }); // The wtech22 Times: a topic shows as a simple ruled list
  const tocLinks = $$('.btoc a'); if (tocLinks.length) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) tocLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-20% 0px -70% 0px' });
    $$('.bbody h2[id]').forEach(h => io.observe(h)); if (phone()) { const det = $('.btoc details'); if (det) det.open = false; } }

  $$('.filters:not(.bfilters)').forEach(f => { const btns = [...f.querySelectorAll('button')], items = $$('.gal figure');
    btns.forEach(b => b.addEventListener('click', () => { btns.forEach(x => x.setAttribute('aria-pressed', x === b)); const k = b.dataset.k; items.forEach(it => { it.hidden = k !== 'all' && !it.dataset.k.split(' ').includes(k); }); })); });

  /* ---------- forms: no backend in this preview, never fake success ---------- */
  $$('form[data-preview]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); if (!f.reportValidity()) return; const m = f.querySelector('.msg'); m.classList.add('show'); m.focus(); }));

  /* ---------- service-area map: plays once when 45% in view (runs with Reduce Motion too) ---------- */
  const amap = document.querySelector('.amap');
  // speed pass, Dec 6 (b): the four "why choose us" card photos (and the project photos right after them) load a couple of screens early, so a card never opens before its photo exists.
  { const w = document.querySelector('#why'); if (w && 'IntersectionObserver' in window) { const pre = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; pre.disconnect();
    [...w.querySelectorAll('.wcard img'), ...document.querySelectorAll('#projects img')].forEach(i => { i.loading = 'eager'; if (i.decode) i.decode().catch(() => {}); }); }, { rootMargin: '2000px 0px' }); pre.observe(w); } }
  // speed pass, Dec 6: the two large map photos are fetched and decoded a couple of screens early (off the main thread),
  // so they are ready pixels by the time the map scrolls in instead of decoding mid-scroll. Same images, same animation.
  if (amap && 'IntersectionObserver' in window) { const pre = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; pre.disconnect();
    amap.querySelectorAll('img').forEach(i => { i.loading = 'eager'; if (i.decode) i.decode().catch(() => {}); }); }, { rootMargin: '2000px 0px' }); pre.observe(amap); }
  if (amap && amap.animate) { amap.classList.add('amap-wait'); const EASE = 'cubic-bezier(.16,1,.3,1)', o = { easing: EASE, fill: 'backwards' };
    const play = () => { amap.classList.add('on');
      amap.querySelectorAll('img').forEach(i => i.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], { ...o, duration: 2600 }));
      amap.querySelector('.am-trace').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1500, delay: 150, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' });
      amap.querySelector('.am-lit').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, delay: 1100, easing: 'ease-out', fill: 'backwards' });
      amap.querySelectorAll('.mj').forEach((g, i) => g.animate([{ opacity: 0, transform: 'translate(0,-22px)' }, { opacity: 1, transform: 'none' }], { ...o, duration: 650, delay: 2000 + i * 160 }));
      amap.querySelectorAll('.mn').forEach((g, i) => g.animate([{ opacity: 0 }, { opacity: 1 }], { ...o, duration: 500, delay: 2900 + i * 40 })); };
    new IntersectionObserver((es, ob) => { if (!es[0].isIntersecting) return; ob.disconnect(); play(); }, { threshold: 0.45 }).observe(amap); }
})();
