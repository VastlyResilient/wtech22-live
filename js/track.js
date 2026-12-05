// wtech22 visit counter for the owner's dashboard.
// Sends anonymous counts only: which page was opened, which button was pressed, how far down the home page someone got,
// which booking step they reached, and the topic (never the words) of a chat question.
// No cookies, no names, nothing typed into a form. Automated browsers and local previews are not counted.
// Add ?count=off to any page to leave this device out of the count (?count=on puts it back).
(function () {
  var d = document, s = d.currentScript, EP = s && s.getAttribute('data-ep'); if (!EP) return;
  var base = (s.getAttribute('data-base') || '/').replace(/\/$/, ''), L = location, qs = new URLSearchParams(L.search), qa = false, off = false;
  var say = function (t) { var n = d.createElement('div'); n.setAttribute('role', 'status'); n.textContent = t; n.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;background:#053a64;color:#fff;font:500 15px/1.4 system-ui,sans-serif;padding:12px 18px;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.25);max-width:calc(100vw - 32px)'; d.body.appendChild(n); setTimeout(function () { n.remove(); }, 6000); };
  try {
    var c = qs.get('count');
    if (c === 'off') localStorage.setItem('w22-ignore', '1'); if (c === 'on') localStorage.removeItem('w22-ignore');
    off = localStorage.getItem('w22-ignore') === '1';
    if (c === 'off' || c === 'on') d.addEventListener('DOMContentLoaded', function () { say(off ? 'Visits from this device are no longer counted on the wtech22 dashboard.' : 'Visits from this device are counted again.'); });
    if (qs.get('w22qa') === '1') sessionStorage.setItem('w22-qa', '1'); qa = sessionStorage.getItem('w22-qa') === '1';
  } catch (e) {}
  if (!qa && (off || navigator.webdriver || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(L.hostname))) return;

  var path = L.pathname; if (base && path.indexOf(base) === 0) path = path.slice(base.length); path = path.replace(/\/index\.html$/, '/').replace(/(.)\/$/, '$1') || '/';
  var send = function (o) { o.p = path; if (qa) o.s = 'qa'; var b = JSON.stringify(o);
    try { if (navigator.sendBeacon && navigator.sendBeacon(EP, b)) return; } catch (e) {}
    try { fetch(EP, { method: 'POST', body: b, keepalive: true, mode: 'no-cors' }); } catch (e) {} };

  // ---- page view: where they came from is only what the browser reports (the other site's name, never the full address)
  var ref = ''; try { if (d.referrer) { ref = new URL(d.referrer).hostname; if (ref === L.hostname) ref = ''; } } catch (e) {}
  var w = Math.min(screen.width || innerWidth, innerWidth || screen.width), touch = navigator.maxTouchPoints > 0;
  send({ t: 'view', r: ref, us: qs.get('utm_source') || '', um: qs.get('utm_medium') || '', uc: qs.get('utm_campaign') || '',
    g: qs.get('gclid') || qs.get('gbraid') || qs.get('wbraid') ? 1 : 0, f: qs.get('fbclid') ? 1 : 0, d: w < 760 ? 'p' : touch && w < 1200 ? 't' : 'c' });

  // ---- buttons and links people press
  var kind = function (a) { var h = a.getAttribute('href') || '';
    if (/^tel:/i.test(h)) return 'call'; if (/^sms:/i.test(h)) return 'text'; if (/^mailto:/i.test(h)) return 'email';
    var u; try { u = new URL(a.href); } catch (e) { return ''; }
    if (u.hostname === L.hostname) return /\/book\/?$/.test(u.pathname) && path !== '/book' ? 'book' : '';
    if (/(^|\.)google\.[a-z.]+$/.test(u.hostname) && /^\/maps/.test(u.pathname)) return 'google';
    if (/(^|\.)(bbb\.org|angi\.com|thumbtack\.com|yelp\.com)$/.test(u.hostname)) return 'reviews';
    if (/(^|\.)(synchrony\.com|wisetack\.us|ctgreenbank\.com|energizect\.com)$/.test(u.hostname)) return 'financing';
    if (/(^|\.)(facebook\.com|tiktok\.com|instagram\.com)$/.test(u.hostname)) return 'social';
    return ''; };
  d.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('a[href],[data-assist],.assist-fab') : null; if (!t) return;
    if (t.matches('[data-assist],.assist-fab')) { var p = d.querySelector('.assist-panel'); if (p && p.hidden) send({ t: 'act', k: 'chat' }); return; }
    var k = kind(t); if (k) send({ t: 'act', k: k }); }, true);

  var ready = function (fn) { if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', fn); else fn(); };
  ready(function () {
    // ---- chat: count each question and file it under a topic by its keywords. The question's words stay in the browser.
    var log = d.querySelector('.assist-log'), form = d.querySelector('.assist-form');
    var TOPICS = [['emergency', /no heat|no hot water|no cooling|not working|stopped working|won'?t (turn|start|work)|broke|emergency|urgent|leak|frozen|asap|right now|today|tonight|sin calefacci|emergencia|no funciona/],
      ['financing', /financ|monthly|payment plan|pay over|loan|credit|synchrony|wisetack|interest|0 ?%|pagos/],
      ['rebates', /rebate|incentive|tax credit|energize|green bank|discount|coupon|reembolso/],
      ['price', /price|pricing|cost|how much|estimate|quote|fee|charge|\$|cu[aá]nto|precio/],
      ['booking', /book|appointment|schedul|availab|come out|when can|hours|open on|cita/],
      ['area', /town|area|serve|near me|location|zip|where are you|come to|pueblo|ciudad/],
      ['heatpump', /heat ?pump|mini.?split|ductless|bomba de calor/],
      ['boiler', /boiler|furnace|radiator|oil tank|water heater|caldera|calentador/]];
    if (log && form) new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) {
      if (n.nodeType !== 1 || !n.classList.contains('user') || !form.classList.contains('busy')) return; // only a question just asked, not earlier ones redrawn
      var q = (n.textContent || '').toLowerCase(), k = 'other'; for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i][1].test(q)) { k = TOPICS[i][0]; break; }
      send({ t: 'q', k: k }); }); }); }).observe(log, { childList: true });

    // ---- booking form: the furthest step reached (1 to 4), then 5 when the form is finished
    var panel = d.querySelector('.bk-panel');
    if (panel) { var far = 0, steps = [].slice.call(panel.querySelectorAll('.bk-step')), done = panel.querySelector('.bk-done');
      var look = function () { var at = done && !done.hidden ? 5 : steps.findIndex(function (x) { return !x.hidden; }); if (at > far) { far = at; send({ t: 'book', k: String(at) }); } };
      new MutationObserver(look).observe(panel, { attributes: true, attributeFilter: ['hidden'], subtree: true }); }

    // ---- home page only: how far down people get (a quarter, half, three quarters, the bottom)
    if (path === '/') { var hit = 0, wait = 0, marks = [25, 50, 75, 100];
      var depth = function () { wait = 0; var h = d.documentElement.scrollHeight, pct = h > innerHeight ? (scrollY + innerHeight) / h * 100 : 100;
        while (hit < 4 && pct >= marks[hit] - (hit === 3 ? 1 : 0)) send({ t: 'scroll', k: String(marks[hit++]) });
        if (hit === 4) removeEventListener('scroll', onScroll); };
      var onScroll = function () { if (!wait) wait = setTimeout(depth, 300); };
      addEventListener('scroll', onScroll, { passive: true }); }
  });
})();
