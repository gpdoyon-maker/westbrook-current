/* Digest Search page code: ONE copy for every town on every site (Westbrook Currents, Well-Informed Town).
   Master copy: Town Meetings/_Shared Tools/Digest Search/digest_search.js. The builder copies it into Westbrook
   Currents; the Well-Informed Town build reads it from here. Edit the master, never a copy.

   It only draws what build_digest_search.py wrote: each card's parts ("blocks") come in the agreed order and with
   their labels. The page supplies (ids): #ds-q, #ds-clear, #ds-count, #ds-list, #ds-covers, and the data either
   inline (<script type="application/json" id="ds-data">) or as a file (#ds-app data-src="..."). Optional: #ds-boards
   (a fieldset body; radio buttons are drawn only when a town has two or more boards, styled by digest_search.css),
   #ds-orders + #ds-orders-list.
   One search box; every typed word must be in the item; numbers must match whole ("2.8" does not find "2.80").
   Address options: #q=words, #board=Name, #meeting=<summary slug>, #from=<YYYY-MM-DD> (every item from one meeting). */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var q = $('ds-q'); if (!q) return;
  var clr = $('ds-clear'), list = $('ds-list'), count = $('ds-count'), covers = $('ds-covers'), boxes = $('ds-boards');
  var D = null, ITEMS = [], board = '', meeting = '', from = '', MULTI = false, ALL = '';

  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function a(h, x) { var l = el('a', '', x); l.href = h; if (/^https?:/.test(h)) { l.target = '_blank'; l.rel = 'noopener'; } return l; }
  function fold(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").toLowerCase(); }
  function esc(w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // A word must start a word in the item ("lease" finds "leases", not "release"). A number must match whole.
  function rx(w) { return /\d/.test(w) ? new RegExp('(^|[^\\w.])' + esc(w) + '(?![\\w]|[.,:-]\\d)') : new RegExp('(^|[^\\w])' + esc(w)); }
  function words(t) { return fold(t).replace(/[^\w.$'\-\s]/g, ' ').split(/\s+/).map(function (w) { return w.replace(/^[.'-]+|[.'-]+$/g, ''); }).filter(Boolean); }

  function mark(node, text, ws) {
    text = String(text || '');
    if (!ws.length) { node.appendChild(document.createTextNode(text)); return; }
    var f = fold(text), hits = [];
    ws.forEach(function (w) { var r = new RegExp(rx(w).source, 'g'), m; while ((m = r.exec(f))) { var s = m.index + m[1].length; hits.push([s, s + w.length]); if (r.lastIndex === m.index) r.lastIndex++; } });
    hits.sort(function (x, y) { return x[0] - y[0]; }); var at = 0;
    hits.forEach(function (h) { if (h[0] < at) return; node.appendChild(document.createTextNode(text.slice(at, h[0]))); node.appendChild(el('mark', '', text.slice(h[0], h[1]))); at = h[1]; });
    node.appendChild(document.createTextNode(text.slice(at)));
  }
  // plain text that may end in a web address: the address becomes a link
  function textWithLink(node, t) {
    var m = String(t || '').match(/^(.*?)(https?:\/\/\S+?)([.)]?)$/);
    if (!m) { node.textContent = t || ''; return; }
    node.appendChild(document.createTextNode(m[1])); node.appendChild(a(m[2], m[2].replace(/^https?:\/\/(www\.)?/, ''))); node.appendChild(document.createTextNode(m[3]));
  }
  // the words a search looks in: never labels or link names
  function hayOf(it) {
    var t = (it.find || []).concat([it.title, it.line]);
    it.blocks.forEach(function (b) {
      if (b.t === 'sub' || b.t === 'agenda' || b.t === 'differs') t.push(b.text);
      else if (b.t === 'vote') { t.push(b.motion || ''); (b.grid || []).forEach(function (g) { t.push(g[1]); }); }
      else if (b.t === 'fold' || b.t === 'decided') t = t.concat(b.lines || []);
    });
    return fold(t.join(' \n '));
  }

  function card(it, ws) {
    var d = el('details', 'ds-card'), s = el('summary'), meta = el('span', 'ds-meta');
    d.id = 'item-' + it.id;
    meta.appendChild(document.createTextNode(it.meta));
    if (it.result) { meta.appendChild(document.createTextNode(' · ')); meta.appendChild(el('span', it.result.no ? 'no' : 'ok', it.result.text)); }
    s.appendChild(meta);
    var t = el('span', 'ds-title'); mark(t, it.title, ws); s.appendChild(t);
    if (it.line) { var ln = el('span', 'ds-line'); mark(ln, it.line, ws); s.appendChild(ln); }
    d.appendChild(s);
    var body = el('div', 'ds-body');
    it.blocks.forEach(function (b) {
      var p, w, sp;
      if (b.t === 'sub') { p = el('p', 'ds-sub'); mark(p, b.text, ws); body.appendChild(p); }
      else if (b.t === 'agenda') { p = el('p', 'ds-agenda'); p.appendChild(el('b', '', b.label)); sp = el('span'); mark(sp, b.text, ws); p.appendChild(sp); body.appendChild(p); }
      else if (b.t === 'video') { p = el('p', 'ds-video'); p.appendChild(a(b.href, b.text)); if (b.after) p.appendChild(document.createTextNode(b.after)); body.appendChild(p); }
      else if (b.t === 'vote') {
        w = el('div', 'ds-vote');
        if (b.head) w.appendChild(el('h3', '', b.head));
        if (b.motion) { p = el('p'); p.appendChild(el('b', '', 'Motion: ')); sp = el('span'); mark(sp, b.motion, ws); p.appendChild(sp); w.appendChild(p); }
        var g = el('div', 'ds-grid');
        (b.grid || []).forEach(function (x) { var c = el('div'); c.appendChild(el('b', '', x[0])); var v = el('span'); mark(v, x[1], ws); c.appendChild(v); g.appendChild(c); });
        w.appendChild(g);
        if (b.link) { p = el('p'); p.appendChild(a(b.link.href, b.link.text)); w.appendChild(p); }
        else if (b.note) w.appendChild(el('p', '', b.note));
        body.appendChild(w);
      }
      else if (b.t === 'differs') { p = el('p', 'ds-differs'); p.appendChild(el('b', '', b.label)); sp = el('span'); mark(sp, b.text, ws); p.appendChild(sp); body.appendChild(p); }
      else if (b.t === 'fold') {
        var f = el('details', 'ds-fold ' + b.cls), o = el('div'), qs = b.quotes || [];
        f.appendChild(el('summary', '', b.label));
        if (b.lines && b.lines.length) b.lines.forEach(function (x) { var pp = el('p', qs.indexOf(x) >= 0 ? 'q' : ''); mark(pp, x, ws); o.appendChild(pp); });
        else { p = el('p'); textWithLink(p, b.empty); o.appendChild(p); }
        f.appendChild(o); body.appendChild(f);
      }
      else if (b.t === 'decided') {
        w = el('div', 'ds-decided'); w.appendChild(el('h3', '', b.head));
        b.lines.forEach(function (x) { var pp = el('p'); mark(pp, x, ws); w.appendChild(pp); });
        if (b.note) w.appendChild(el('p', 'ds-src', b.note));
        body.appendChild(w);
      }
      else if (b.t === 'note') body.appendChild(el('p', 'ds-src', b.text));
      else if (b.t === 'links') { p = el('p', 'ds-links'); b.links.forEach(function (l) { p.appendChild(a(l[0], l[1])); }); body.appendChild(p); }
    });
    d.appendChild(body); return d;
  }

  var SHOW = 50, shown = [], ws = [];
  function draw(start) {
    shown.slice(start, start + SHOW).forEach(function (it) { list.appendChild(card(it, ws)); });
    var more = $('ds-more'); if (more) more.remove();
    if (shown.length > start + SHOW) {
      var m = el('button', 'ds-more pill', 'Show ' + Math.min(SHOW, shown.length - start - SHOW) + ' more'); m.id = 'ds-more'; m.type = 'button';
      m.onclick = function () { var next = list.children.length - 1; draw(start + SHOW); var c = list.children[next]; if (c && c.querySelector('summary')) c.querySelector('summary').focus(); };
      list.appendChild(m);
    }
  }
  function cov() { return board === ALL ? D.all : D.boards.filter(function (b) { return b.name === board; })[0]; }
  function isDefault(name) { return !MULTI || D.boards.some(function (b) { return b.default && b.name === name; }); }
  function setHash() {
    var h = [];
    if (q.value.trim()) h.push('q=' + encodeURIComponent(q.value.trim()));
    if (meeting) h.push('meeting=' + encodeURIComponent(meeting));
    else if (from) h.push('from=' + from);
    else if (!isDefault(board)) h.push('board=' + encodeURIComponent(board));
    history.replaceState(null, '', location.pathname + (h.length ? '#' + h.join('&') : ''));
  }
  function run() {
    var raw = q.value.trim(), c = cov(); list.textContent = ''; clr.disabled = !raw && !meeting && !from;
    covers.textContent = c.covers;
    ws = words(raw);
    var mts = D.meetings.filter(function (m) { return m.slug === meeting || m.date === from; });
    var res = ITEMS.filter(function (it) { return board === ALL || it.board === board; });
    if (mts.length) {  // one meeting: in meeting order, unless the town's settings say newest-listed first ("meetingOrder": "reverse")
      res = res.filter(function (it) { return mts.some(function (m) { return m.slug === it.slug; }); });
      if (D.texts.meetingOrder === 'reverse') res.reverse();
    } else res = res.slice().reverse();
    if (ws.length) res = res.filter(function (it) { return ws.every(function (w) { return rx(w).test(it.hay); }); });
    if (!ws.length && !mts.length) { count.textContent = ''; shown = []; return; }
    shown = res;
    var where = mts.length ? D.texts.meetingWhere.replace('{label}', mts[0].label).replace('{meeting}', mts.length > 1 ? mts.map(function (m) { return m.meeting; }).join(' and ') : mts[0].meeting) : '';
    var which = MULTI && !mts.length ? (board === ALL ? 'all boards' : board) : '';
    var word = D.texts.itemWord;
    count.textContent = res.length
      ? res.length + ' ' + word + (res.length === 1 ? '' : 's') + where + (ws.length ? ' with “' + raw + '”' : '') + (which ? ' (' + which + ')' : '')
      : 'Nothing found' + (ws.length ? ' for “' + raw + '”' : '') + where + (which ? ' in ' + (board === ALL ? 'any board' : board) : '') + '. ' + c.sentence;
    draw(0);
  }

  function setBoard(name) {
    board = name;
    if (boxes) Array.prototype.forEach.call(boxes.querySelectorAll('input'), function (r) { r.checked = r.value === name; });
  }
  function buildBoards() {
    var fs = boxes && boxes.closest('fieldset');
    if (!MULTI) { if (fs) fs.hidden = true; return; }
    // Compact pills (Gerry, 2026-11-29): real radio buttons, the name, then the meeting count in smaller text.
    boxes.classList.add('ds-pills');
    D.boards.concat([D.all]).forEach(function (n, i) {
      var id = 'ds-board-' + i, w = el('span', 'ds-radio'), r = el('input'), l = el('label');
      l.appendChild(document.createTextNode((n.short || n.name) + ' '));
      l.appendChild(el('span', 'ds-n', String(n.meetings)));
      l.appendChild(el('span', 'ds-vh', ' meeting' + (n.meetings === 1 ? '' : 's')));
      r.type = 'radio'; r.name = 'ds-board'; r.id = id; r.value = n.name; l.htmlFor = id;
      r.addEventListener('change', function () { if (r.checked) { board = n.name; meeting = ''; from = ''; setHash(); run(); } });
      w.appendChild(r); w.appendChild(l); boxes.appendChild(w);
    });
  }
  function buildOrders() {
    var ol = $('ds-orders-list'); if (!ol) return;
    if (!D.orders.length) { if ($('ds-orders')) $('ds-orders').hidden = true; return; }
    D.orders.forEach(function (o) {
      var li = el('li'), btn = el('button', 'ds-order-num', o.kind + ' ' + o.number);
      btn.type = 'button';
      btn.onclick = function () { q.value = o.number; meeting = ''; from = ''; setBoard(D.ordersBoard || ALL); setHash(); run(); q.focus(); count.scrollIntoView({ block: 'center' }); };
      li.appendChild(btn); li.appendChild(document.createTextNode(' ' + o.title + '. '));
      var r = el('span', 'ds-readings');
      r.textContent = o.readings.map(function (x) { return x.dl + ': ' + [x.stage, x.result, x.vote].filter(Boolean).join(', '); }).join('; ') + '.';
      li.appendChild(r); ol.appendChild(li);
    });
  }

  function start(data) {
    D = data; ITEMS = D.items; MULTI = D.boards.length > 1; ALL = D.all ? D.all.name : '';
    ITEMS.forEach(function (it) { it.hay = hayOf(it); });
    buildBoards(); buildOrders();
    var def = (D.boards.filter(function (b) { return b.default; })[0] || D.boards[0]).name;
    var h = location.hash.replace(/^#/, ''), get = function (k) { var m = h.match(new RegExp('(?:^|&)' + k + '=([^&]*)')); return m ? decodeURIComponent(m[1]) : ''; };
    var hb = get('board'); meeting = get('meeting'); from = get('from'); q.value = get('q');
    var mt = D.meetings.filter(function (m) { return m.slug === meeting || m.date === from; })[0];
    if (mt) hb = MULTI && D.meetings.some(function (m) { return m.date === from && m.board !== mt.board; }) ? ALL : mt.board; else { meeting = ''; from = ''; }
    setBoard((MULTI && hb === ALL) || D.boards.some(function (b) { return b.name === hb; }) ? hb : def);
    var timer;
    q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { meeting = ''; from = ''; setHash(); run(); }, 200); });
    clr.addEventListener('click', function () { q.value = ''; meeting = ''; from = ''; setHash(); run(); q.focus(); });
    run();
  }

  var inline = $('ds-data');
  if (inline) { start(JSON.parse(inline.textContent)); return; }
  count.textContent = 'Loading…';
  var app = $('ds-app');
  fetch(app.getAttribute('data-src')).then(function (r) { if (!r.ok) throw new Error('load'); return r.json(); }).then(start)
    .catch(function () { count.textContent = 'Digest Search could not load. Please try again later.'; });
})();
