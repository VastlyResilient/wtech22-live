// wtech22 booking (demo). Five short steps in one panel: service, system, time, details, review.
// Nothing is sent anywhere: the confirmation says so plainly. Availability is sample data generated per day.
(() => {
  const d = document, f = d.querySelector('.bk-panel'); if (!f) return;
  const steps = [...f.querySelectorAll('.bk-step')], marks = [...f.querySelectorAll('.bk-steps li')];
  const next = f.querySelector('.bk-next'), back = f.querySelector('.bk-back'), err = f.querySelector('.bk-err'), done = f.querySelector('.bk-done');
  const sum = k => d.querySelector(`[data-sum="${k}"]`);
  let at = 0, pick = { date: null, win: null };
  const F = n => f.elements.namedItem(n); // not F('name') / F('photos'): form properties can shadow fields

  // ---------- step 0/1: choices ----------
  const val = n => (f.querySelector(`input[name="${n}"]:checked`) || {}).value || '';
  f.addEventListener('change', e => {
    if (e.target.name === 'need') { f.querySelector('.bk-urgent').hidden = e.target.value !== 'No heat or cooling'; sum('need').textContent = e.target.value === 'No heat or cooling' ? 'No heat or no cooling' : e.target.closest('label').querySelector('b').textContent; }
    if (e.target.name === 'system' || e.target.name === 'fuel') sum('system').textContent = [val('system'), val('fuel')].filter(Boolean).join(' · ') || 'Not chosen yet';
    if (['street', 'town'].includes(e.target.name)) where();
  });
  // deep link: /book/?need=Maintenance&system=Boiler
  const qs = new URLSearchParams(location.search);
  ['need', 'system'].forEach(n => { const v = qs.get(n); const el = v && [...f.querySelectorAll(`input[name="${n}"]`)].find(i => i.value.toLowerCase() === v.toLowerCase()); if (el) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); } });

  // ---------- step 2: days and arrival windows (sample availability) ----------
  const WINS = [['8–10 AM', 8], ['10 AM–12 PM', 10], ['12–2 PM', 12], ['2–4 PM', 14], ['4–6 PM', 16]];
  const days = [], start = new Date(); start.setHours(0, 0, 0, 0);
  for (let i = 1; days.length < 14; i++) { const dt = new Date(start); dt.setDate(start.getDate() + i); days.push(dt); }
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; };
  const key = dt => dt.toISOString().slice(0, 10);
  const open = dt => dt.getDay() === 0 ? [] : WINS.filter((w, i) => hash(key(dt) + i) > (i === 0 ? .55 : .3));
  const fmtDay = dt => dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const dateBox = f.querySelector('.bk-dates'), timeBox = f.querySelector('.bk-times');
  days.forEach((dt, i) => { const n = open(dt).length, b = d.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.disabled = !n; b.dataset.i = i;
    b.innerHTML = `<span class="dw">${dt.toLocaleDateString('en-US', { weekday: 'short' })}</span><span class="dn">${dt.getDate()}</span><span class="dm">${dt.toLocaleDateString('en-US', { month: 'short' })}</span><span class="do">${n ? n + ' open' : 'Full'}</span>`;
    b.setAttribute('aria-label', `${fmtDay(dt)}, ${n ? n + ' arrival windows open' : 'no openings'}`);
    b.addEventListener('click', () => selDay(i)); dateBox.appendChild(b); });
  const selDay = i => { pick.date = days[i]; pick.win = null; [...dateBox.children].forEach(b => b.setAttribute('aria-checked', b.dataset.i == i)); renderTimes(); time(); };
  const renderTimes = () => { timeBox.replaceChildren(); if (!pick.date) { timeBox.innerHTML = '<p class="bk-pick">Pick a day to see arrival windows.</p>'; return; }
    const o = open(pick.date).map(w => w[1]);
    WINS.forEach(([t, h]) => { const b = d.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.textContent = t; b.disabled = !o.includes(h); if (b.disabled) b.title = 'Booked';
      b.addEventListener('click', () => { pick.win = [t, h]; [...timeBox.children].forEach(x => x.setAttribute('aria-checked', x === b)); time(); }); timeBox.appendChild(b); }); };
  const time = () => { sum('time').textContent = pick.date ? `${fmtDay(pick.date)}${pick.win ? ', ' + pick.win[0] : ''}` : 'Not chosen yet'; };
  renderTimes();
  // preselect the earliest open day so the first view is useful
  const first = days.findIndex(dt => open(dt).length); if (first >= 0) selDay(first);
  f.querySelectorAll('.bk-arrow').forEach(a => a.addEventListener('click', () => dateBox.scrollBy({ left: (a.classList.contains('next') ? 1 : -1) * dateBox.clientWidth * .8, behavior: 'smooth' })));

  // ---------- step 3: details ----------
  const ph = f.querySelector('input[name="phone"]');
  ph.addEventListener('input', () => { const n = ph.value.replace(/\D/g, '').replace(/^1/, '').slice(0, 10); ph.value = n.length > 6 ? `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}` : n.length > 3 ? `(${n.slice(0, 3)}) ${n.slice(3)}` : n; });
  const where = () => { const st = F('street').value.trim(), tw = F('town').value.trim(); sum('where').textContent = st || tw ? [st, tw].filter(Boolean).join(', ') : 'Not entered yet'; };
  F('street').addEventListener('input', where); F('town').addEventListener('input', where);
  const thumbs = f.querySelector('.bk-thumbs');
  F('photos').addEventListener('change', () => { thumbs.replaceChildren(); [...F('photos').files].slice(0, 6).forEach(file => { const r = new FileReader(); r.onload = () => { const im = d.createElement('img'); im.src = r.result; im.alt = 'Photo you added: ' + file.name; thumbs.appendChild(im); }; r.readAsDataURL(file); }); });

  // ---------- navigation ----------
  const towns = JSON.parse(f.dataset.towns || '[]').map(t => t.toLowerCase());
  const check = () => {
    if (at === 0 && !val('need')) return 'Choose what you need to continue.';
    if (at === 2 && !(pick.date && pick.win)) return pick.date ? 'Choose an arrival window.' : 'Choose a day and an arrival window.';
    if (at === 3) { for (const [n, m] of [['name', 'Enter your name.'], ['phone', 'Enter a mobile number so we can text your confirmation.'], ['street', 'Enter the street address.'], ['town', 'Enter your town.']]) if (!F(n).value.trim()) { F(n).focus(); return m; }
      if (F('phone').value.replace(/\D/g, '').length < 10) { F('phone').focus(); return 'Enter a 10-digit mobile number.'; } }
    return '';
  };
  const review = () => { const dl = f.querySelector('.bk-review'); const town = F('town').value.trim(), out = town && !towns.includes(town.toLowerCase());
    const rows = [['Service', sum('need').textContent, 0], ['System', sum('system').textContent === 'Not chosen yet' ? 'Not sure' : sum('system').textContent, 1], ['Arrival', sum('time').textContent, 2], ['Name', F('name').value.trim(), 3], ['Mobile', F('phone').value, 3], ['Address', `${F('street').value.trim()}, ${town}`, 3]];
    if (F('notes').value.trim()) rows.push(['Notes', F('notes').value.trim(), 3]); if (F('photos').files.length) rows.push(['Photos', `${F('photos').files.length} added`, 3]);
    dl.innerHTML = rows.map(([k, v, s]) => `<div><dt>${k}</dt><dd></dd><button type="button" class="bk-edit" data-go="${s}">Edit</button></div>`).join('') + (out ? `<p class="bk-warn">${town} isn't on wtech22's listed towns. The team will confirm they can reach you.</p>` : '');
    [...dl.querySelectorAll('dd')].forEach((dd, i) => { dd.textContent = rows[i][1]; });
    dl.querySelectorAll('.bk-edit').forEach(b => b.addEventListener('click', () => go(+b.dataset.go))); };
  const go = (n, quiet) => { at = n; steps.forEach((s, i) => s.hidden = i !== n); marks.forEach((m, i) => { m.classList.toggle('on', i === n); m.classList.toggle('ok', i < n); m.setAttribute('aria-current', i === n ? 'step' : 'false'); });
    back.hidden = n === 0; next.textContent = n === 4 ? 'Book this visit' : 'Continue'; err.hidden = true; if (n === 4) review();
    const lg = steps[n].querySelector('legend'); lg.tabIndex = -1; if (!quiet) lg.focus({ preventScroll: true });
    if (quiet) return; const top = f.getBoundingClientRect().top; if (top < 0 || top > innerHeight * .5) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  next.addEventListener('click', () => { const m = check(); if (m) { err.textContent = m; err.hidden = false; return; }
    if (at === 1 && !val('system')) sum('system').textContent = 'Not sure';
    if (at < 4) return go(at + 1);
    // "book": demo only, nothing leaves the page
    steps.forEach(s => s.hidden = true); f.querySelector('.bk-nav').hidden = true; f.querySelector('.bk-steps').hidden = true; done.hidden = false;
    done.querySelector('.bk-when').textContent = `${sum('need').textContent} · ${sum('time').textContent}`; done.focus();
    f.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  back.addEventListener('click', () => go(Math.max(0, at - 1)));
  f.addEventListener('submit', e => e.preventDefault());
  done.querySelector('.bk-again').addEventListener('click', () => location.reload());
  done.querySelector('.bk-ics').addEventListener('click', () => {
    const dt = pick.date, h = pick.win[1], p2 = n => String(n).padStart(2, '0'), ymd = `${dt.getFullYear()}${p2(dt.getMonth() + 1)}${p2(dt.getDate())}`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//wtech22//booking demo//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@wtech22-demo`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART:${ymd}T${p2(h)}0000`, `DTEND:${ymd}T${p2(h + 2)}0000`, `SUMMARY:wtech22 visit (${sum('need').textContent}) - demo`, `LOCATION:${(F('street').value + ', ' + F('town').value + ', CT').replace(/[,;]/g, m => '\\' + m)}`,
      'DESCRIPTION:Arrival window. Questions: call or text (475) 422-4628.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = d.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'wtech22-visit.ics'; d.body.appendChild(a); a.click(); a.remove(); });
  go(0, true);
})();
