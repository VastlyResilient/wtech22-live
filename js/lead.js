// Housecall Pro sends a redirect after accepting a request. No form fields,
// caller IDs or customer names are read by this script or stored in this tab.
(function () {
  'use strict';
  var HCP = 'https://book.housecallpro.com';
  var business = 'wtech22-Heating-and-Cooling/';
  var booking = HCP + '/book/' + business + '0b9d98a7345c4b758dca1b073a176f9a';
  var lead = HCP + '/lead-form/' + business + 'c77a01ab9da145ad8818820270b8d3d8';
  var confirm = { estimate: '/booking-confirmed/', contact: '/lead-confirmed/' };
  var path = location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  var choice = document.getElementById('wt-request-type');
  var frame = document.getElementById('hcp-lead-iframe');
  var ttl = 3 * 3600000;
  var slot = 'wt_hcp_receipt';
  var now = function () { return Date.now(); };
  function fresh(time, limit) { var age = now() - time; return time > 0 && age >= 0 && age < limit; }
  function read(key) { try { return window.sessionStorage.getItem(key); } catch (_) { return null; } }
  function put(key, value) { try { window.sessionStorage.setItem(key, value); } catch (_) {} }
  function clear(key) { try { window.sessionStorage.removeItem(key); } catch (_) {} }
  function receiptId() {
    return window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() :
      now().toString(36) + '-' + Math.random().toString(36).slice(2);
  }
  function matches(f, src, event) {
    if (!f || !event.source || event.source !== f.contentWindow) return false;
    try { var u = new URL(f.src); return u.origin + u.pathname === src; } catch (_) { return false; }
  }
  if (path === '/heat-pumps/') put('wt_hp', String(now()));
  // Housecall Pro can open its modal directly for links with ?booking.
  // A start alone never counts. The same verified frame must still redirect.
  var begun = /[?&]booking(=|&|$)/.test(location.search || '') ? now() : 0;
  var contactStarted = 0, consumed = false;
  var open = window.wtBook;
  if (typeof open === 'function') {
    window.wtBook = function () {
      begun = now();
      return open.apply(this, arguments);
    };
  }
  // Preserve direct fallback when the modal cannot load. No marker on a mere page view.
  window.wtDirectBooking = function () {
    if (fresh(begun, ttl)) put('wt_direct_hcp', String(begun));
  };
  function showForm() {
    frame.hidden = !choice.value;
    contactStarted = choice.value ? now() : 0;
    if (choice.value && !frame.hasAttribute('src')) frame.src = lead;
  }
  if (frame && choice) {
    choice.addEventListener('change', showForm);
    showForm();
  }

  // Capture the provider message before the shared Housecall Pro loader navigates.
  // The lead form and booking modal use distinct frames, tokens and success URLs.
  window.addEventListener('message', function (e) {
    if (e.origin !== HCP || !e.data || consumed) return;
    var contact = matches(frame, lead, e);
    if (contact && e.data.type === 'hcp:lead-capture-size') {
      var size = parseFloat(e.data.value);
      if (size > 0) frame.style.height = Math.min(4000, Math.max(400, Math.ceil(size))) + 'px';
      return;
    }
    var modal = document.querySelector('iframe.hcp-iframe');
    var estimate = matches(modal, booking, e);
    if (estimate && e.data === 'hcp:close') { begun = 0; return; }
    if (e.data.type !== 'hcp:redirect' || typeof e.data.url !== 'string') return;
    var kind = contact ? 'contact' : estimate ? 'estimate' : '';
    if (!kind) return;
    var destination;
    try { destination = new URL(e.data.url); } catch (_) { return; }
    if (destination.origin !== location.origin ||
        destination.pathname.replace(/\/?$/, '/') !== confirm[kind]) return;
    consumed = true;
    var valid = contact ? choice && choice.value === 'owner' && fresh(contactStarted, ttl) : fresh(begun, ttl);
    if (valid) put(slot, JSON.stringify({kind: kind, id: receiptId(), at: now()}));
    // The lead form may finish before the lazy booking script is loaded.
    if (contact) {
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      location.assign(location.origin + confirm.contact);
    }
  }, true);

  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest || !e.target.closest('a[href^="tel:"]') ||
        typeof window.oaiq !== 'function' || fresh(+read('wt_call'), 1800000)) return;
    put('wt_call', String(now()));
    window.oaiq('measure', 'custom', {type: 'custom'}, {custom_event_name: 'phone_call_tapped'});
  }, true);

  var prior = read(slot), direct = +read('wt_direct_hcp');
  clear(slot); clear('wt_direct_hcp');
  if (path !== confirm.estimate && path !== confirm.contact) return;
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (nav && nav.type !== 'navigate') return;
  var item;
  try { item = JSON.parse(prior); } catch (_) { return; }
  if (!item && path === confirm.estimate && fresh(direct, ttl)) {
    try {
      if (new URL(document.referrer).origin === HCP) item = {kind: 'estimate', id: receiptId(), at: now()};
    } catch (_) {}
  }
  if (!item || !item.id || !fresh(item.at, 120000) || confirm[item.kind] !== path) return;
  if (item.kind === 'estimate') {
    window.wtBookingConfirmed = true;
    window.wtEstimateReceipt = item.id;
    if (typeof window.oaiq === 'function') {
      window.oaiq('measure', 'custom', {type: 'custom'}, {custom_event_name: 'booking_confirmed'});
      if (fresh(+read('wt_hp'), ttl)) window.oaiq('measure', 'lead_created', {type: 'customer_action'});
    }
  } else if (item.kind === 'contact') {
    window.wtContactReceipt = item.id;
  }
})();
