// About and gallery versions (?about=1|2|3, ?gallery=1|2|3). Scroll effects run only while the page scrolls and only for the
// version on screen; nothing loops at rest.
(() => {
  const d = document, root = d.documentElement, A = root.dataset.about, G = root.dataset.gallery;
  const q = (s, el = d) => el.querySelector(s), qa = (s, el = d) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const BASE = ((q('.assist') || {}).dataset || {}).base || '/';
  const jobs = [];
  let ticking = false; const run = () => { ticking = false; const vh = innerHeight; jobs.forEach(f => f(vh)); };
  const kick = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };

  // about 1: the statement lights up word by word as it moves up the screen
  if (A === '1') { const say = q('[data-lit]');
    if (say) { const words = say.textContent.split(/\s+/); say.innerHTML = words.map(w => `<span class="lw">${w}</span>`).join(' '); const spans = qa('.lw', say);
      jobs.push(vh => { const r = say.getBoundingClientRect(); const p = clamp((vh * .88 - r.top) / (vh * .55), 0, 1); const n = Math.round(p * spans.length); spans.forEach((s, i) => s.classList.toggle('on', i < n)); }); } }
  // about 3: the wordmark fills with the logo gradient as it crosses the screen
  if (A === '3') { const w = q('[data-fill]');
    // speed pass, Dec 5: measured only while the wordmark is within a screen of the viewport (plus once as it leaves, to settle at 0% or 100%)
    if (w) { let near = true, settled = false; new IntersectionObserver(es => { near = es[es.length - 1].isIntersecting; settled = false; kick(); }, { rootMargin: '100% 0px' }).observe(w);
      jobs.push(vh => { if (!near && settled) return; settled = !near; const r = w.getBoundingClientRect(); w.style.setProperty('--fill', (clamp((vh * .95 - r.top) / (vh * .6), 0, 1) * 100).toFixed(1) + '%'); }); } }

  // gallery 1: tabs
  if (G === '1') { const grid = q('.gv1-grid'), btns = qa('.gvx1 .gv-tabs button');
    btns.forEach(b => b.addEventListener('click', () => { btns.forEach(x => x.setAttribute('aria-pressed', x === b)); const k = b.dataset.k;
      qa('figure', grid).forEach(f => f.hidden = k !== 'all' && f.dataset.k !== k); grid.classList.toggle('filtered', k !== 'all'); })); }
  // gallery 2: each reel drifts sideways as its row moves through the screen; rows alternate direction
  if (G === '2') qa('.gv2-row').forEach(row => { const t = q('.gv2-track', row), dir = +row.dataset.dir;
    jobs.push(vh => { const r = row.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return; const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
      const travel = Math.max(0, t.scrollWidth - innerWidth); const x = dir < 0 ? -p * travel : -(1 - p) * travel; t.style.transform = `translate(${x.toFixed(1)}px,0)`; }); });
  // gallery 3: a pinned card shrinks back a little each time a later card arrives on top of it
  const cards = G === '3' ? qa('.gv3-card') : []; // only on the gallery page
  if (cards.length) {
    jobs.push(vh => { const tops = cards.map(c => c.getBoundingClientRect().top), pin = parseFloat(getComputedStyle(cards[0]).top) || 100;
      cards.forEach((c, i) => { let k = 0; for (let j = i + 1; j < cards.length; j++) k += clamp((vh - tops[j]) / (vh - pin), 0, 1);
        k = Math.min(k, 2); c.style.transform = k ? `scale(${(1 - .05 * k).toFixed(3)}) translateY(${(-18 * k).toFixed(1)}px)` : ''; c.style.filter = k ? `brightness(${(1 - .06 * k).toFixed(3)})` : ''; }); }); }

  if (jobs.length) { addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); kick(); }

  // photo viewer for the gallery versions
  const lb = q('#lb'); if (!lb || G === '0' || !G) return;
  const data = JSON.parse((q('#lb-data') || {}).textContent || '{}'), cap = q('figcaption', lb);
  let im = null; // created the first time a photo opens, so the page never carries an empty image
  let list = [], at = 0, last = null;
  const show = i => { if (!im) { im = d.createElement('img'); q('figure', lb).prepend(im); } at = (i + list.length) % list.length; const id = list[at], x = data[id]; im.src = `${BASE}img/m/${id}-${x.s}.webp`; im.alt = x.a; cap.innerHTML = `<b>${x.k}</b>${x.a}`; };
  const open = btn => { const scope = btn.closest('.gvx'); list = qa('.lbx', scope).filter(b => b.offsetParent !== null).map(b => b.dataset.id).filter((v, i, a) => a.indexOf(v) === i);
    last = btn; show(list.indexOf(btn.dataset.id)); lb.hidden = false; d.body.style.overflow = 'hidden'; q('.lb-x', lb).focus(); };
  const close = () => { lb.hidden = true; d.body.style.overflow = ''; if (last) last.focus(); };
  d.addEventListener('click', e => { const b = e.target.closest('.gvx .lbx'); if (b) open(b); });
  q('.lb-x', lb).addEventListener('click', close); q('.lb-p', lb).addEventListener('click', () => show(at - 1)); q('.lb-n', lb).addEventListener('click', () => show(at + 1));
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  d.addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  let sx = 0; lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1)); }, { passive: true });
})();
