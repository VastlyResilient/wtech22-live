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
  // Keep the external ad reference entirely with the first-party OpenAI Pixel.
  // A timestamp only lets the office distinguish a recent tagged journey from
  // an old cookie, an untagged visit, or a competing paid arrival in this tab.
  var arrival = 'wt_tagged_entry_at';
  function hasPixelReference() {
    try { return /(?:^|;\s*)__oppref=[^;\s]+/.test(document.cookie); } catch (_) { return false; }
  }
  function checkEntry() {
    try {
      var query = location.search || '';
      if (!/[?&](?:oppref|utm_source|gclid|gbraid|wbraid|msclkid|fbclid)(?:[=&]|$)/i.test(query)) return;
      clear(arrival);
      var sources = query.match(/[?&]utm_source(?:=[^&]*)?(?=&|$)/ig) || [];
      var refs = query.match(/[?&]oppref(?:=[^&]*)?(?=&|$)/ig) || [];
      if (sources.length !== 1 || sources[0].slice(1) !== 'utm_source=chatgpt_ads' ||
          refs.length !== 1 || !/^[?&]oppref=.+$/.test(refs[0]) ||
          /[?&](?:gclid|gbraid|wbraid|msclkid|fbclid)(?:[=&]|$)/i.test(query)) return;
      // Only flag a match to the consent-aware SDK cookie. Never copy, decode,
      // log or pass the click ID to the provider or to the other ad platform.
      var token = refs[0].slice(8);
      if (token && document.cookie.split(/;\s*/).indexOf('__oppref=' + token) !== -1) {
        put(arrival, String(now()));
      }
    } catch (_) { clear(arrival); }
  }
  if (path !== confirm.estimate && path !== confirm.contact) {
    checkEntry();
    window.addEventListener('load', checkEntry, { once: true });
  }
  // Scope the service to this booking start, never an earlier page view.
  var pumpPage = ['/heat-pumps/', '/heat-pump-cost/', '/heat-pump-replacement/'].indexOf(path) !== -1;
  clear('wt_hp');
  // Housecall Pro can open its modal directly for links with ?booking.
  // A start alone never counts. The same verified frame must still redirect.
  var begun = /[?&]booking(=|&|$)/.test(location.search || '') ? now() : 0;
  var contactStarted = 0, consumed = false, pumpStart = false;
  var open = window.wtBook;
  if (typeof open === 'function') {
    window.wtBook = function (intent) {
      // Only a visibly service-specific estimate button supplies this value.
      // Navigation, chat, automatic opens and generic booking links do not.
      pumpStart = pumpPage && intent === 'heat-pump';
      begun = now();
      return open.call(this);
    };
  }
  // Preserve direct fallback when the modal cannot load. No marker on a mere page view.
  window.wtDirectBooking = function () {
    if (fresh(begun, ttl)) {
      put('wt_direct_hcp', String(begun));
      if (pumpStart) put('wt_direct_pump', String(begun));
      else clear('wt_direct_pump');
    }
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
    if (estimate && e.data === 'hcp:close') { begun = 0; pumpStart = false; return; }
    if (e.data.type !== 'hcp:redirect' || typeof e.data.url !== 'string') return;
    var kind = contact ? 'contact' : estimate ? 'estimate' : '';
    if (!kind) return;
    var destination;
    try { destination = new URL(e.data.url); } catch (_) { return; }
    if (destination.origin !== location.origin ||
        destination.pathname.replace(/\/?$/, '/') !== confirm[kind]) return;
    consumed = true;
    var valid = contact ? choice && choice.value === 'owner' && fresh(contactStarted, ttl) : fresh(begun, ttl);
    if (valid) put(slot, JSON.stringify({kind: kind, id: receiptId(), at: now(), pump: estimate && pumpStart}));
    // The lead form may finish before the lazy booking script is loaded.
    if (contact) {
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      location.assign(location.origin + confirm.contact);
    }
  }, true);

  // Isolate the two platforms. No fields from the HCP frame, Google transaction
  // IDs, URL parameters or contact information go in the Pixel event payload.
  function measure(name, id) {
    try {
      if (typeof window.oaiq !== 'function') return false;
      var options = { event_id: id };
      if (name === 'lead_created') {
        window.oaiq('measure', name, {type: 'customer_action'}, options);
      } else {
        options.custom_event_name = name;
        window.oaiq('measure', 'custom', {type: 'custom'}, options);
      }
      return true;
    } catch (_) { return false; }
  }
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest || !e.target.closest('a[href^="tel:"]') ||
        typeof window.oaiq !== 'function' || fresh(+read('wt_call'), 1800000)) return;
    put('wt_call', String(now()));
    measure('phone_call_tapped', receiptId());
  }, true);

  var prior = read(slot), direct = +read('wt_direct_hcp');
  var directPump = +read('wt_direct_pump');
  clear(slot); clear('wt_direct_hcp'); clear('wt_direct_pump');
  if (path !== confirm.estimate && path !== confirm.contact) return;
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (nav && nav.type !== 'navigate') return;
  var item;
  try { item = JSON.parse(prior); } catch (_) { return; }
  if (!item && path === confirm.estimate && fresh(direct, ttl)) {
    try {
      if (new URL(document.referrer).origin === HCP) item = {kind: 'estimate', id: receiptId(), at: now(), pump: directPump === direct};
    } catch (_) {}
  }
  if (!item || !item.id || !fresh(item.at, 120000) || confirm[item.kind] !== path) return;
  if (item.kind === 'estimate') {
    window.wtBookingConfirmed = true;
    window.wtEstimateReceipt = item.id;
  } else if (item.kind === 'contact') {
    window.wtContactReceipt = item.id;
  } else return;
  // The historical booking_confirmed key measures a request. Scheduling is
  // confirmed later by the office in Housecall Pro, never by this redirect.
  try {
    var estimateRequest = item.kind === 'estimate';
    var eventId = receiptId();
    var sent = measure(estimateRequest ? 'booking_confirmed' : 'homeowner_contact_submitted', eventId);
    // The validated one-use receipt above is either an accepted estimate
    // request or an accepted contact from a self-identified homeowner.
    // One standard lead covers all systems, including heat pumps. The
    // separate reporting event describes the same request, not a second lead.
    measure('lead_created', 'lead-' + eventId);
    // Optional callback reference for manual matching. Only this random
    // event prefix is visible, never the click reference or Google receipt.
    var note = document.getElementById('wt-web-reference');
    if (sent && note && fresh(+read(arrival), ttl) && hasPixelReference() && /^[0-9a-f]{8}-/i.test(eventId)) {
      note.textContent = 'When our office calls, you can mention web reference W22-' + eventId.slice(0, 8).toUpperCase() + '.';
      note.hidden = false;
    }
  } catch (_) {}
})();
