// "Ask wtech22": website chat. Answers stream from the wtech22 assistant server (Railway), which holds the OpenRouter key
// and the verified-facts prompt. Nothing here can change what the assistant knows. Conversation is kept for this tab only.
(() => {
  const d = document, box = d.querySelector('.assist'); if (!box) return;
  const API = box.dataset.api, BASE = (box.dataset.base || '/').replace(/\/?$/, '/');
  const panel = box.querySelector('.assist-panel'), log = box.querySelector('.assist-log'), form = box.querySelector('.assist-form'), q = form.querySelector('textarea');
  const chips = box.querySelector('.assist-chips'), fab = box.querySelector('.assist-fab'), openers = [fab, ...d.querySelectorAll('[data-assist]')].filter(Boolean);
  const phone = '(475) 422-4628', tel = 'tel:+14754224628';
  const HELLO = `Hi! I can answer questions about wtech22's services, the towns they cover, financing and booking. If I don't know something, I'll say so and point you to the team at ${phone}.`;
  const SUGGEST = ['Do you serve my town?', 'What financing do you offer?', 'Do you give free estimates?', 'My heat stopped working', '¿Hablan español?'];
  let msgs = []; try { msgs = JSON.parse(sessionStorage.getItem('w22-chat') || '[]'); } catch (e) {}
  const save = () => { try { sessionStorage.setItem('w22-chat', JSON.stringify(msgs.slice(-20))); } catch (e) {} };

  // safe, small formatter: escape everything, then add bold, lists, and links for the phone and site pages
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const links = s => s
    .replace(/\(475\) 422-4628/g, `<a href="${tel}">${phone}</a>`)
    .replace(/\b(Book online|Book Online)( page)?/g, m => `<a href="${BASE}book/">${m}</a>`)
    .replace(/\bFinancing page\b/g, `<a href="${BASE}financing/">Financing page</a>`)
    .replace(/\bContact page\b/g, `<a href="${BASE}contact-us/">Contact page</a>`)
    .replace(/\b(ctgreenbank\.com|energizect\.com|elicense\.ct\.gov)\b/g, m => `<a href="https://www.${m.replace(/^www\./, '')}" target="_blank" rel="noopener">${m}</a>`);
  const fmt = t => { const lines = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n'); let html = '', list = null;
    for (const raw of lines) { const l = raw.trim(); const m = l.match(/^(?:[-*•]|\d+\.)\s+(.*)$/);
      if (m) { const tag = /^\d/.test(l) ? 'ol' : 'ul'; if (list !== tag) { if (list) html += `</${list}>`; html += `<${tag}>`; list = tag; } html += `<li>${links(m[1])}</li>`; continue; }
      if (list) { html += `</${list}>`; list = null; } if (l) html += `<p>${links(l)}</p>`; }
    if (list) html += `</${list}>`; return html; };

  const bubble = (role, text) => { const el = d.createElement('div'); el.className = 'am ' + role; el.innerHTML = role === 'user' ? `<p>${esc(text)}</p>` : fmt(text); log.appendChild(el); log.scrollTop = log.scrollHeight; return el; };
  const renderAll = () => { log.replaceChildren(); bubble('bot', HELLO); msgs.forEach(m => bubble(m.role === 'user' ? 'user' : 'bot', m.content)); chips.hidden = msgs.length > 0; };
  SUGGEST.forEach(s => { const b = d.createElement('button'); b.type = 'button'; b.textContent = s; b.addEventListener('click', () => ask(s)); chips.appendChild(b); });

  let busy = false;
  async function ask(text) {
    text = text.trim(); if (!text || busy) return; busy = true; chips.hidden = true; form.classList.add('busy');
    msgs.push({ role: 'user', content: text }); bubble('user', text); save();
    const out = bubble('bot', ''); out.classList.add('typing'); out.innerHTML = '<span class="dots" aria-label="Typing"><i></i><i></i><i></i></span>';
    let got = '';
    try {
      const r = await fetch(API + '/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: msgs }) });
      if (!r.ok) { let t = ''; try { t = (await r.json()).text; } catch (e) {} throw new Error(t || 'HTTP ' + r.status); }
      const rd = r.body.getReader(), dec = new TextDecoder();
      for (;;) { const { done, value } = await rd.read(); if (done) break; got += dec.decode(value, { stream: true });
        const cut = got.lastIndexOf('\u001e'); if (cut >= 0) got = got.slice(cut + 1); // the assistant looked something up: replace the half-answer
        if (!got.trim()) { out.classList.add('typing'); out.innerHTML = '<span class="dots" aria-label="Looking that up"><i></i><i></i><i></i></span>'; continue; }
        out.classList.remove('typing'); out.innerHTML = fmt(got); log.scrollTop = log.scrollHeight; }
    } catch (e) { got = (e && e.message && !/^HTTP|Failed to fetch|NetworkError|Load failed/i.test(e.message)) ? e.message : `I can't reach the assistant right now. Please call or text the team at ${phone}.`; }
    if (!got.trim()) got = `Sorry, I don't have an answer for that. Please call or text the team at ${phone}.`;
    out.classList.remove('typing'); out.innerHTML = fmt(got); msgs.push({ role: 'assistant', content: got }); save();
    busy = false; form.classList.remove('busy'); log.scrollTop = log.scrollHeight;
  }
  function askQuestion(e) { e.preventDefault(); const t = q.value; q.value = ''; grow(); ask(t); }
  if (form.tagName === 'FORM') form.addEventListener('submit', askQuestion);
  else form.querySelector('button').addEventListener('click', askQuestion);
  q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) askQuestion(e); });
  const grow = () => { q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight, 120) + 'px'; }; q.addEventListener('input', grow);

  // open the connection to the assistant as soon as someone shows interest, so the first answer doesn't wait for a handshake
  let warmed = 0; const warm = () => { if (Date.now() - warmed < 60000) return; warmed = Date.now(); fetch(API + '/health', { mode: 'cors' }).catch(() => {}); };
  openers.forEach(o => ['pointerenter', 'touchstart', 'focus'].forEach(t => o.addEventListener(t, warm, { passive: true })));
  let lastFocus = null; const phoneW = matchMedia('(max-width: 809.98px)');
  const setOpen = on => { panel.hidden = !on; box.classList.toggle('open', on); d.body.classList.toggle('assist-on', on && phoneW.matches);
    openers.forEach(o => o.setAttribute('aria-expanded', on));
    if (on) { warm(); lastFocus = d.activeElement; if (!log.childElementCount) renderAll(); setTimeout(() => q.focus({ preventScroll: true }), 60); log.scrollTop = log.scrollHeight; } else if (lastFocus) lastFocus.focus(); };
  openers.forEach(o => o.addEventListener('click', e => { e.preventDefault(); setOpen(panel.hidden); }));
  box.querySelector('.assist-x').addEventListener('click', () => setOpen(false));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) setOpen(false); });

  // the floating button appears once the first screen has scrolled away, like the call/book bar (no pop-ups on the first screen)
  const first = d.querySelector('.hero, .phead');
  if (first && fab) new IntersectionObserver(es => es.forEach(en => fab.classList.toggle('show', !en.isIntersecting)), { rootMargin: '-80px 0px 0px 0px' }).observe(first); else if (fab) fab.classList.add('show');
})();
