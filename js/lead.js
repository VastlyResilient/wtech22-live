// ChatGPT Ads: counts ONE "Heat Pump Estimate Lead" when Housecall Pro confirms a booking.
// Housecall Pro's pop-up has no "booked" callback. Its only success signal is the Booking Redirect: after a successful
// booking it sends the visitor to /booking-confirmed/. This file makes sure nothing else can count:
//   - opening the pop-up, clicking buttons or a failed submission never reach /booking-confirmed/ through Housecall Pro;
//   - a direct visit, a refresh or the Back button finds no one-time marker, so nothing is sent;
//   - a booking by someone who did not open the heat pump page in the last 3 hours of this visit is not counted.
// Housecall Pro does not tell the website which service was booked, so "heat pump" means "this visitor was on the heat pump page".
// The markers live in this browser tab only (sessionStorage). No names, no form contents.
(function () {
  var S;
  try { S = window.sessionStorage; S.setItem('wt_probe', '1'); S.removeItem('wt_probe'); } catch (e) { return; }
  var HP = 'wt_hp', START = 'wt_bk_start', OK = 'wt_bk_ok', CALL = 'wt_call', HOURS3 = 3 * 3600e3, MIN10 = 10 * 60e3, MIN30 = 30 * 60e3;
  var HCP = /^https:\/\/([a-z0-9-]+\.)*housecallpro\.com$/;
  var PAGE = function (name) { return new RegExp('^(/wtech22-housecall-pro)?/' + name + '/?$'); };
  var clean = function (p) { return String(p).replace(/index\.html$/, ''); };
  var path = clean(location.pathname), onConfirm = PAGE('booking-confirmed').test(path);
  var num = function (k) { return +S.getItem(k) || 0; };

  // 1. The visitor opened the heat pump page during this visit.
  if (PAGE('heat-pumps').test(path)) S.setItem(HP, String(Date.now()));

  // 2. The visitor opened the booking pop-up (or was sent to Housecall Pro's own booking page).
  var started = function () { S.setItem(START, String(Date.now())); };
  if (!onConfirm && /[?&]booking(=|&|$)/.test(location.search)) started();
  var open = window.wtBook;
  if (typeof open === 'function' && !open.wtLead) {
    var wrapped = function () { started(); return open.apply(this, arguments); };
    wrapped.wtLead = true; window.wtBook = wrapped;
  }

  // 3. Housecall Pro says the booking succeeded: its pop-up posts "hcp:redirect" just before it moves the visitor on.
  //    Only a redirect to this site's confirmation page is accepted.
  window.addEventListener('message', function (e) {
    if (!HCP.test(e.origin || '')) return;
    var m = e.data, u;
    if (!m || m.type !== 'hcp:redirect' || typeof m.url !== 'string') return;
    try { u = new URL(m.url, location.href); } catch (err) { return; }
    if (u.origin === location.origin && PAGE('booking-confirmed').test(clean(u.pathname))) S.setItem(OK, String(Date.now()));
  });

  // A tap on a phone number is reported as its own event ("phone_call_tapped"), separate from the heat pump estimate lead,
  // and at most once per half hour in a tab, so tapping the number twice is still one call.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="tel:"]') : null;
    if (!a || typeof window.oaiq !== 'function') return;
    var t = Date.now();
    if (num(CALL) && t - num(CALL) < MIN30) return;
    S.setItem(CALL, String(t));
    window.oaiq('measure', 'custom', { type: 'custom' }, { custom_event_name: 'phone_call_tapped' });
  }, true);
  if (!onConfirm) { S.removeItem(OK); return; } // a "confirmed" marker is only ever valid on the very next page

  // 4. On the confirmation page: send the lead once, only for a booking Housecall Pro just confirmed.
  var now = Date.now(), ok = num(OK), st = num(START), hp = num(HP);
  S.removeItem(OK); S.removeItem(START); // one-time markers: a refresh or a second visit finds nothing
  var ref = ''; try { ref = new URL(document.referrer).origin; } catch (e) {}
  var confirmed = (ok && now - ok < MIN10) || (HCP.test(ref) && st && now - st < HOURS3);
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (nav && nav.type !== 'navigate') confirmed = false;
  window.wtBookingConfirmed = !!confirmed; // read by the Google Ads lead on /booking-confirmed/ (any service)
  // ChatGPT Ads "Booking Confirmed": any booking Housecall Pro just confirmed, whatever the service (custom event).
  if (confirmed && typeof window.oaiq === 'function') window.oaiq('measure', 'custom', { type: 'custom' }, { custom_event_name: 'booking_confirmed' });
  if (confirmed && hp && now - hp < HOURS3 && typeof window.oaiq === 'function') window.oaiq('measure', 'lead_created', { type: 'customer_action' });
})();
