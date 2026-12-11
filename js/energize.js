/* Energize CT badge: start each block's animation when it comes into view, then a light glint
   crosses the letters every 9 s while the badge is on screen. Numbers count up once. No layout reads per frame. */
(function () {
  var d = document, blocks = d.querySelectorAll('[data-ec]');
  if (!blocks.length || !('IntersectionObserver' in window)) { blocks.forEach(function (b) { b.classList.add('go'); }); return; }
  function glint(logo) { var a = logo.classList.contains('gA'); logo.classList.remove(a ? 'gA' : 'gB'); logo.classList.add(a ? 'gB' : 'gA'); }
  function count(el) {
    var to = +el.dataset.to, t0 = 0, dur = 1400;
    function f(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = '$' + Math.round(to * e).toLocaleString('en-US'); if (p < 1) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }
  function run(b) {
    if (b.dataset.ec === '3') { // the card opens like an iris from the Energize CT starburst
      var c = b.querySelector('.ec3-card'), l = b.querySelector('.ec-logo');
      var cr = c.getBoundingClientRect(), lr = l.getBoundingClientRect();
      c.style.setProperty('--cx', (lr.left - cr.left + lr.width * .692).toFixed(0) + 'px');
      c.style.setProperty('--cy', (lr.top - cr.top + lr.height * .63).toFixed(0) + 'px');
    }
    b.classList.add('go');
    var logo = b.querySelector('.ec-logo'), first = +(b.dataset.glint || 1900), seen = true;
    setTimeout(function () { glint(logo); }, first);
    b.querySelectorAll('[data-to]').forEach(function (n) { n.textContent = '$0'; setTimeout(function () { count(n); }, +(n.dataset.delay || 900)); });
    new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(logo);
    setInterval(function () { if (seen && !d.hidden) glint(logo); }, 9000);
    logo.addEventListener('mouseenter', function () { glint(logo); });
  }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
  blocks.forEach(function (b) { io.observe(b); });
})();
