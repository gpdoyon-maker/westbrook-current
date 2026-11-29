/* Digest Search page code, shared by every town (first used on Westbrook Currents, 2026-11-29).
   Master copy: Town Meetings/_Shared Tools/Digest Search/digest_search.js. build_digest_search.py copies it into the
   site; edit the master, not the copy.

   The page supplies (ids): #ds-app (data-src = the data file; data-ours-label = label for our summary text),
   #ds-boards (empty fieldset body for the board radio buttons), #ds-covers, #ds-q, #ds-clear, #ds-count, #ds-list,
   #ds-orders (a <details> for the Orders & Resolves list), #ds-orders-list.
   One search box; every typed word must be in the item; numbers must match whole ("2026-9" does not find "2026-91").
   Address options: #q=words, #board=Name (or All boards), #meeting=<summary slug> (every item from one meeting). */
(function () {
  var app = document.getElementById('ds-app'); if (!app) return;
  var $ = function (id) { return document.getElementById(id); };
  var q = $('ds-q'), clr = $('ds-clear'), list = $('ds-list'), count = $('ds-count'), covers = $('ds-covers'), boxes = $('ds-boards');
  var OURS = app.getAttribute('data-ours-label') || 'Our summary (independent, not the official record)';
  var ALL = 'All boards';
  var D = null, ITEMS = [], board = '', meeting = '';

  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function a(h, x) { var l = el('a', '', x); l.href = h; if (/^https?:/.test(h)) { l.target = '_blank'; l.rel = 'noopener'; } return l; }
  function fold(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").toLowerCase(); }
  function esc(w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // A word must start a word in the item ("lease" finds "leases", not "release"). A number must match whole.
  function rx(w) { return /\d/.test(w) ? new RegExp('(^|[^\\w.])' + esc(w) + '(?![\\w]|[.,:-]\\d)') : new RegExp('(^|[^\\w])' + esc(w)); }
  function words(t) { return fold(t).replace(/[^\w.$'\-\s]/g, ' ').split(/\s+/).map(function (w) { return w.replace(/^[.'-]+|[.'-]+$/g, ''); }).filter(Boolean); }
  function list2(xs) { return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]; }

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

  function coverage(name) {
    var bs = D.boards, s;
    if (name === ALL) {
      var parts = bs.map(function (b, i) { return b.name + ' (' + b.meetings + (i === 0 ? ' meetings' : '') + ')'; });
      var first = bs.map(function (b) { return b.first; }).sort(function (x, y) { return new Date(x) - new Date(y); })[0];
      var last = bs.map(function (b) { return b.last; }).sort(function (x, y) { return new Date(y) - new Date(x); })[0];
      s = 'Covers ' + list2(parts) + ', ' + first + ' to ' + last + '.';
    } else {
      var b = bs.filter(function (x) { return x.name === name; })[0];
      s = 'Covers ' + b.name + ' meetings only (' + b.meetings + ' meeting' + (b.meetings === 1 ? '' : 's') + ', ' + b.first + ' to ' + b.last + ').';
    }
    return s + (D.notCovered ? ' ' + D.notCovered : '');
  }

  function foldBox(b, label, cls, lines, empty, ws) {
    var d = el('details', 'ds-fold ' + cls), s = el('summary', '', label), o = el('div');
    d.appendChild(s);
    if (lines && lines.length) lines.forEach(function (x) { var p = el('p'); mark(p, x, ws); o.appendChild(p); });
    else { var p = el('p'); textWithLink(p, empty); o.appendChild(p); }
    d.appendChild(o); b.appendChild(d);
  }

  function card(it, ws) {
    var d = el('details', 'ds-card'), s = el('summary'), meta = el('span', 'ds-meta');
    d.id = 'item-' + it.id;
    meta.textContent = it.dl + ' · ' + it.meeting + (it.nums.length ? ' · ' + it.nums.join(', ') : '');
    s.appendChild(meta);
    var t = el('span', 'ds-title'); mark(t, it.title, ws); s.appendChild(t);
    if (it.line) { var ln = el('span', 'ds-line'); mark(ln, it.line, ws); s.appendChild(ln); }
    d.appendChild(s);
    var b = el('div', 'ds-body');
    if (it.sub) { var sb = el('p', 'ds-sub'); mark(sb, it.sub, ws); b.appendChild(sb); }
    if (it.decisions.length) {
      var dv = el('div', 'ds-decided'); dv.appendChild(el('h3', '', 'What was decided'));
      it.decisions.forEach(function (x) { var p = el('p'); mark(p, x, ws); dv.appendChild(p); });
      dv.appendChild(el('p', 'ds-src', 'From our summary, checked against the meeting video.'));
      b.appendChild(dv);
    }
    var v = el('p', 'ds-video');
    if (it.voteHref) v.appendChild(a(it.voteHref, '▶ Watch the vote (' + it.voteAt + ')'));
    else if (it.start) { v.appendChild(a(it.startHref, '▶ Watch on video (' + it.start + ')')); if (it.decisions.length) v.appendChild(document.createTextNode(' (item start)')); }
    else if (it.startHref) v.appendChild(a(it.startHref, '▶ Whole meeting video'));
    if (v.childNodes.length) b.appendChild(v);
    it.votes.forEach(function (r) {
      var w = el('div', 'ds-vote');
      w.appendChild(el('h3', '', (r.kind ? r.kind + ' ' : '') + r.number + (r.source === 'video' ? ': from the meeting video (minutes not posted yet)' : ': as written in the City’s minutes')));
      var g = el('dl', 'ds-grid');
      [['Reading', r.stage], ['Result', r.result], ['Vote', r.vote], ['Moved by', r.mover], ['Seconded by', r.seconder]].forEach(function (p) {
        if (!p[1]) return; var c = el('div'); c.appendChild(el('dt', '', p[0])); var x = el('dd'); mark(x, p[1], ws); c.appendChild(x); g.appendChild(c);
      });
      w.appendChild(g); b.appendChild(w);
    });
    foldBox(b, it.minutesLabel || 'Official minutes', 'official', it.official, it.officialNote, ws);
    if (it.ours.length) foldBox(b, OURS, 'ours', it.ours, '', ws);
    else b.appendChild(el('p', 'ds-src', 'Our summary text for this item is not in Digest Search. Open the whole-meeting summary below.'));
    var L = el('p', 'ds-links');
    if (it.minutes) L.appendChild(a(it.minutes, 'Official minutes (PDF)'));
    if (it.packet) L.appendChild(a(it.packet, 'Agenda and packet'));
    L.appendChild(a(it.summary, 'Whole-meeting summary'));
    b.appendChild(L); d.appendChild(b); return d;
  }

  var SHOW = 50, shown = [], ws = [];
  function draw(from) {
    shown.slice(from, from + SHOW).forEach(function (it) { list.appendChild(card(it, ws)); });
    var more = $('ds-more'); if (more) more.remove();
    if (shown.length > from + SHOW) {
      var m = el('button', 'ds-more', 'Show ' + Math.min(SHOW, shown.length - from - SHOW) + ' more'); m.id = 'ds-more'; m.type = 'button';
      m.onclick = function () { var next = list.children.length - 1; draw(from + SHOW); var c = list.children[next]; if (c && c.querySelector('summary')) c.querySelector('summary').focus(); };
      list.appendChild(m);
    }
  }
  function isDefault(name) { return D.boards.some(function (b) { return b.default && b.name === name; }); }
  function setHash() {
    var h = [];
    if (q.value.trim()) h.push('q=' + encodeURIComponent(q.value.trim()));
    if (meeting) h.push('meeting=' + encodeURIComponent(meeting));
    else if (board && !isDefault(board)) h.push('board=' + encodeURIComponent(board));
    history.replaceState(null, '', location.pathname + (h.length ? '#' + h.join('&') : ''));
  }
  function run() {
    var raw = q.value.trim(); list.textContent = ''; clr.disabled = !raw && !meeting;
    covers.textContent = coverage(board);
    ws = words(raw);
    var mt = meeting && D.meetings.filter(function (m) { return m.slug === meeting; })[0];
    var res = ITEMS.filter(function (it) { return board === ALL || it.board === board; });
    if (mt) res = res.filter(function (it) { return it.id.indexOf(meeting + '-') === 0; }); else res = res.slice().reverse();
    if (ws.length) res = res.filter(function (it) { return ws.every(function (w) { return rx(w).test(it.hay); }); });
    if (!ws.length && !mt) { count.textContent = ''; shown = []; return; }
    shown = res;
    var where = mt ? ' from the ' + mt.meeting + ', ' + mt.label : '';
    count.textContent = res.length
      ? res.length + ' agenda item' + (res.length === 1 ? '' : 's') + where + (ws.length ? ' with “' + raw + '”' : '') + (mt ? '' : ' (' + (board === ALL ? 'all boards' : board) + ')')
      : 'Nothing found' + (ws.length ? ' for “' + raw + '”' : '') + where + (mt ? '' : ' in ' + (board === ALL ? 'any board' : board)) + '. ' + coverage(board);
    draw(0);
  }

  function setBoard(name) {
    board = name;
    Array.prototype.forEach.call(boxes.querySelectorAll('input'), function (r) { r.checked = r.value === name; });
  }
  function buildBoards() {
    var names = D.boards.map(function (b) { return [b.name, b.meetings]; }).concat([[ALL, D.meetings.length]]);
    names.forEach(function (n, i) {
      var id = 'ds-board-' + i, w = el('div', 'ds-radio'), r = el('input'), l = el('label', '', n[0] + ' (' + n[1] + ' meeting' + (n[1] === 1 ? '' : 's') + ')');
      r.type = 'radio'; r.name = 'ds-board'; r.id = id; r.value = n[0]; l.htmlFor = id;
      r.addEventListener('change', function () { if (r.checked) { board = n[0]; meeting = ''; setHash(); run(); } });
      w.appendChild(r); w.appendChild(l); boxes.appendChild(w);
    });
  }
  function buildOrders() {
    var ol = $('ds-orders-list'); if (!ol || !D.orders.length) { if ($('ds-orders')) $('ds-orders').hidden = true; return; }
    D.orders.forEach(function (o) {
      var li = el('li'), btn = el('button', 'ds-order-num', o.kind + ' ' + o.number);
      btn.type = 'button';
      btn.onclick = function () { q.value = o.number; meeting = ''; setBoard(D.ordersBoard || ALL); setHash(); run(); q.focus(); count.scrollIntoView({ block: 'center' }); };
      li.appendChild(btn); li.appendChild(document.createTextNode(' ' + o.title + '. '));
      var r = el('span', 'ds-readings');
      r.textContent = o.readings.map(function (x) { return x.dl + ': ' + [x.stage, x.result, x.vote].filter(Boolean).join(', '); }).join('; ') + '.';
      li.appendChild(r); ol.appendChild(li);
    });
  }

  count.textContent = 'Loading…';
  fetch(app.getAttribute('data-src')).then(function (r) { if (!r.ok) throw new Error('load'); return r.json(); }).then(function (data) {
    D = data; ITEMS = D.items;
    ITEMS.forEach(function (it) {
      it.hay = fold([it.dl, it.board, it.meeting, it.nums.join(' '), it.title, it.sub, it.section, it.line, (it.official || []).join(' '), it.ours.join(' '),
        it.votes.map(function (v) { return [v.kind, v.number, v.stage, v.result, v.vote, v.mover, v.seconder].join(' '); }).join(' ')].join(' \n '));
    });
    buildBoards(); buildOrders();
    var def = (D.boards.filter(function (b) { return b.default; })[0] || D.boards[0]).name;
    var h = location.hash.replace(/^#/, ''), get = function (k) { var m = h.match(new RegExp('(?:^|&)' + k + '=([^&]*)')); return m ? decodeURIComponent(m[1]) : ''; };
    var hb = get('board'); meeting = get('meeting'); q.value = get('q');
    if (meeting) { var it = ITEMS.filter(function (x) { return x.id.indexOf(meeting + '-') === 0; })[0]; if (it) hb = it.board; else meeting = ''; }
    setBoard(hb === ALL || D.boards.some(function (b) { return b.name === hb; }) ? hb : def);
    var timer;
    q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { meeting = ''; setHash(); run(); }, 200); });
    clr.addEventListener('click', function () { q.value = ''; meeting = ''; setHash(); run(); q.focus(); });
    run();
  }).catch(function () { count.textContent = 'Digest Search could not load. Please try again later.'; });
})();
