// Usage counter (Gerry, 2026-12-12: "counts and words … anonymous … which features are being used the most").
// Master: Town Meetings/_Shared Tools/Usage Counter/count.js. Copy it UNCHANGED into Well-Informed Town (assets/count.js)
// and Westbrook Currents (site/public/scripts/count.js). One script, every page of both sites.
//
// What it sends, one line per action, to wellinformedtown.com/api/count (the WIT worker keeps it in the wit-live database):
//   f = what was used (search, video, button, filter, menu, pdf, phone, …), d = which one (a button's label, the search box,
//   a link's site), p = the page address, and for searches only q = the words typed and n = how many results came back.
// What it never sends: no cookies, no id, nothing typed except the words in a search box. The worker keeps no internet address.
// It counts only on the two live sites, never on staging or this Mac. A device can opt out: open any page with
// ?dontcountme=1 (undo with ?dontcountme=0). WIT Control's Traffic section gives Gerry those links. An opted-out device is
// left out of Cloudflare's page counts too, because this script is what loads Cloudflare's counter (2026-12-14).
(() => {
  const LIVE = ['wellinformedtown.com', 'westbrookcurrents.com', 'www.westbrookcurrents.com'];
  const URL_ = window.WIT_COUNT_URL || 'https://wellinformedtown.com/api/count';   // a test page may set WIT_COUNT_URL
  const qs = new URLSearchParams(location.search);
  try { if (qs.has('dontcountme')) localStorage.setItem('wit-nocount', qs.get('dontcountme') === '0' ? '' : '1'); } catch (e) {}
  let off = false; try { off = localStorage.getItem('wit-nocount') === '1'; } catch (e) {}

  // Cloudflare page counts (2026-12-14, Gerry: "Yes, build it"): this script loads Cloudflare's counter itself, so an
  // opted-out device is left out of the page counts too. Each site's own page must NOT also load beacon.min.js, and
  // Cloudflare's "automatic setup" must be OFF for wellinformedtown.com, or every page would be counted twice.
  const CF_TOKEN = window.WIT_CF_TOKEN || {   // a test page may set WIT_CF_TOKEN
    'wellinformedtown.com': '8aab78e40db3430a8c1495029f50e446',
    'westbrookcurrents.com': 'ad6d6fc1ad494d2faefb8ebe0b3de46c', 'www.westbrookcurrents.com': 'ad6d6fc1ad494d2faefb8ebe0b3de46c',
  }[location.hostname];
  if (!off && CF_TOKEN && !document.querySelector('script[data-cf-beacon]')) {
    const s = document.createElement('script');
    s.defer = true; s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', JSON.stringify({ token: CF_TOKEN }));
    document.head.appendChild(s);
  }

  if (off || !(LIVE.includes(location.hostname) || window.WIT_COUNT_URL)) { window.witCount = () => {}; return; }

  const cut = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  function send(f, d, extra) {
    const body = JSON.stringify(Object.assign({ f, d: cut(d, 80), p: location.pathname.slice(0, 160), s: window.WIT_COUNT_SITE }, extra || {}));
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(URL_, new Blob([body], { type: 'text/plain' }))) return;
      fetch(URL_, { method: 'POST', body, keepalive: true, mode: 'no-cors', headers: { 'content-type': 'text/plain' } });
    } catch (e) {}
  }
  window.witCount = send;   // other scripts may count their own actions: witCount('feature', 'which one')

  // ---------- searches: the words, once the reader stops typing (2 seconds), presses Enter, or leaves the page ----------
  const firstNum = sel => { const t = ((document.querySelector(sel) || {}).textContent || '').trim();
                            if (/^(nothing|no )/i.test(t)) return 0;   // "Nothing found … (covers 21 meetings)": the 21 is not a result count
                            const m = t.match(/\d[\d,]*/); return m ? Number(m[0].replace(/,/g, '')) : null; };
  const BOXES = {
    'ds-q':        { name: 'Digest Search',  results: () => firstNum('#ds-count') },
    'fd-q':        { name: 'Vote finder',    results: () => firstNum('#fd-count') },
    'searchInput': { name: 'Events search',  results: () => document.querySelectorAll('.event-entry:not([hidden])').length },
  };
  const timers = new Map(), lastSent = new Map();
  function reportSearch(box) {
    clearTimeout(timers.get(box)); timers.delete(box);
    const words = cut(box.value, 100).toLowerCase(), key = box.id || box.name || 'search';
    if (words.length < 2 || lastSent.get(key) === words) return;
    lastSent.set(key, words);
    const b = BOXES[box.id], n = b ? b.results() : null;
    send('search', b ? b.name : (box.getAttribute('aria-label') || box.placeholder || key), { q: words, n: n == null ? null : n });
  }
  const isSearch = el => el && el.tagName === 'INPUT' && (BOXES[el.id] || el.type === 'search');
  document.addEventListener('input', e => {
    if (!isSearch(e.target)) return;
    clearTimeout(timers.get(e.target));
    timers.set(e.target, setTimeout(() => reportSearch(e.target), 2000));
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && isSearch(e.target)) setTimeout(() => reportSearch(e.target), 600); }, true);
  addEventListener('pagehide', () => { for (const box of timers.keys()) reportSearch(box); });

  // ---------- clicks: what kind of thing, and which one ----------
  const label = el => cut(el.getAttribute('aria-label') || el.textContent || el.title || el.value, 60).replace(/\s*\(\d[\d,]*\)$/, '');   // "To come back (7)" → "To come back"
  const VIDEO = /vimeo\.com|youtube\.com|youtu\.be|castus|\.tv\//i;
  function kindOfLink(a) {
    const href = a.getAttribute('href') || '';
    if (/^tel:/i.test(href)) return ['phone', label(a)];
    if (/^mailto:/i.test(href)) return ['email', ''];
    if (a.closest('.ts') || a.classList.contains('ts') || (VIDEO.test(href) && /#t=|[?&](t|start)=/.test(href))) return ['video', 'video time'];
    if (VIDEO.test(href)) return ['video', 'whole meeting video'];
    if (/\.pdf($|[?#])/i.test(href)) return ['pdf', label(a)];
    if (/feed|\.xml($|\?)|rss/i.test(href)) return ['feed', label(a)];
    if (/calendar\.google\.com/.test(href)) return ['calendar', 'Google Calendar'];
    let u; try { u = new URL(href, location.href); } catch (e) { return null; }
    if (u.host !== location.host) return ['outside', u.host.replace(/^www\./, '')];
    if (a.closest('header, .site-nav, nav[aria-label="Main"]')) return ['menu', label(a)];
    if (a.closest('footer')) return ['footer', label(a)];
    if (a.closest('nav.jump, #tldw-jump-head, nav[aria-labelledby="jump-head"], nav[aria-labelledby="tldw-jump-head"]')) return ['jump-list', ''];
    if (a.closest('.mp-nav')) return ['prev-next', label(a)];
    if (a.closest('#ds-list, #fd-list')) return ['result', 'opened a meeting from a search'];
    if (u.pathname === location.pathname && u.hash) return ['in-page', ''];
    return null;   // ordinary page-to-page links are already in the page counts
  }
  function kindOfButton(b) {
    if (b.closest('[aria-label="Board"], #ds-boards, .tldw-board-filter, .board-filter')) return ['filter', 'board: ' + label(b)];
    if (b.closest('.tldw-view-toggle, .view-toggle')) return ['view', label(b)];
    if (b.closest('.filter-chip-row')) return ['filter', label(b)];
    if (b.closest('.mp-bar, .mp')) return ['meeting-picker', label(b)];
    if (b.classList.contains('event-row')) return ['event-opened', ''];
    if (b.classList.contains('detail-share')) return ['share', 'event'];
    return ['button', label(b)];
  }
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target : e.target.parentElement;
    if (!t) return;
    const a = t.closest('a[href]'), b = !a && t.closest('button, [role="button"], summary');
    let k = null;
    if (a) k = kindOfLink(a);
    else if (b && b.tagName === 'SUMMARY') { if (!b.parentElement.open) k = ['opened', label(b)]; }
    else if (b) k = kindOfButton(b);
    if (k) send(k[0], k[1]);
  }, true);
  document.addEventListener('change', e => {
    const s = e.target;
    if (s.tagName === 'INPUT' && /^(radio|checkbox)$/.test(s.type)) {   // board choices on the Digest are radio buttons
      const lab = cut((s.labels && s.labels[0] && s.labels[0].textContent) || s.value, 60).replace(/\s*\(?\d[\d,]*\s*(meetings?|items?)?\)?$/i, '').slice(0, 40);   // "School Committee 22 meetings" → "School Committee"
      if (s.checked) send('filter', (s.closest('#ds-boards, [aria-label="Board"]') ? 'board: ' : '') + lab);
      return;
    }
    if (s.tagName !== 'SELECT') return;
    const which = s.id === 'mp-sel' ? 'meeting-picker' : s.id === 'monthJump' ? 'filter' : /^f[dx]-/.test(s.id) ? 'vote-finder' : 'choice';
    const lab = (s.labels && s.labels[0] && cut(s.labels[0].textContent, 30)) || s.getAttribute('aria-label') || s.id;
    send(which, cut(lab, 30) + (s.id === 'mp-sel' ? '' : ': ' + cut(s.options[s.selectedIndex] && s.options[s.selectedIndex].text, 40)));
  }, true);
  addEventListener('beforeprint', () => send('print', ''));
})();
