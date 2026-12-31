/* Digest Search page code: ONE copy for every town on every site (Westbrook Currents, Well-Informed Town).
   Master copy: Town Meetings/_Shared Tools/Digest Search/digest_search.js. The builder copies it into Westbrook
   Currents; the Well-Informed Town build reads it from here. Edit the master, never a copy.

   It only draws what build_digest_search.py wrote: each card's parts ("blocks") come in the agreed order and with
   their labels. The page supplies (ids): #ds-q, #ds-clear, #ds-count, #ds-list, #ds-covers, and the data either
   inline (<script type="application/json" id="ds-data">) or as a file (#ds-app data-src="..."). Optional: #ds-boards
   (a fieldset body; radio buttons are drawn only when a town has two or more boards, styled by digest_search.css),
   #ds-orders + #ds-orders-list.
   One search box; every typed word must be in the item; numbers must match whole ("2.8" does not find "2.80").
   Address options: #q=words, #board=Name, #meeting=<summary slug>, #from=<YYYY-MM-DD> (every item from one meeting),
   #item=<card id> (one card), #show=open / back / open,back (the "Items to come back" lists).
   Page option (2026-12-06, one search on Westbrook /tldw): #ds-app data-start-board="all" starts on All boards instead
   of the settings' default board (a list page that shows every board's meetings should search them all).
   "Items to come back" (Gerry, 2026-12-05): only when the data has "followups" (a town with a follow-up file). Then each
   card the minutes sent to a later meeting, or that came back from one, gets a note box, a tag and a colored left edge;
   the newest card of a chain leads, with the earlier steps inside it as a trail, newest first; and two toggle buttons
   under the search box list one card per item. Neutral words only, all from the settings' texts. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var q = $('ds-q'); if (!q) return;
  var clr = $('ds-clear'), list = $('ds-list'), count = $('ds-count'), covers = $('ds-covers'), boxes = $('ds-boards');
  var D = null, ITEMS = [], board = '', meeting = '', from = '', MULTI = false, ALL = '', DEF = '';
  var FU = null, BY = {}, POS = {}, SENDS = {}, PREV = {}, only = '', fuBtns = null;

  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function a(h, x) { var l = el('a', '', x); l.href = h; if (/^https?:/.test(h)) { l.target = '_blank'; l.rel = 'noopener'; } return l; }
  function fold(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").toLowerCase(); }
  function esc(w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // A word must start a word in the item ("lease" finds "leases", not "release"). A number must match whole.
  // Apostrophes don't count (Gerry, 2026-12-07): "Roberts" finds "Robert's" and "Robert's" finds "Roberts".
  function wp(w) {
    if (/\d/.test(w)) return esc(w);
    w = one(w.replace(/'/g, '')); var y = w.length > 3 && w.match(/^(.*[^aeiou])(?:y|ies)$/);
    return (y ? y[1] : w).split('').map(esc).join("'?") + (y ? "'?(?:y|ie)" : '');
  }
  // "Did you mean": when nothing is found, the nearest word that IS in these items (one slip in a short word, two in a longer one).
  function slips(a, b) {
    var p2, p = [], c, i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { c = [i]; for (j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); } p2 = p; p = c; }
    return p[b.length];
  }
  function didYouMean(res) {
    if (!ws.length || ws.some(function (w) { return /\d/.test(w); })) return '';
    var n = {}; res.forEach(function (it) { (it.hay.match(/[a-z]{4,}/g) || []).forEach(function (w) { n[w] = (n[w] || 0) + 1; }); });
    var changed = false, out = ws.map(function (w) {
      if (w.length < 4 || res.some(function (it) { return rx(w).test(it.hay); })) return w;
      var best = '', far = w.length > 6 ? 2 : 1;
      Object.keys(n).forEach(function (v) { if (Math.abs(v.length - w.length) > far) return; var s = slips(w, v); if (s < far || (s === far && (!best || n[v] > n[best]))) { far = s; best = v; } });
      if (best) changed = true; return best || w;
    });
    return changed && res.some(function (it) { return out.every(function (w) { return rx(w).test(it.hay); }); }) ? out.join(' ') : '';
  }
  // Plurals (website audit, 2026-12-23): "schools" looks for "school", so both find the same items; "city" and "cities" find each other.
  function one(w) {
    if (/\d|'/.test(w) || w.length < 4) return w;
    if (/(ss|us|is)$/.test(w)) return w;
    if (/(x|z|ch|sh|ss)es$/.test(w) || /^.{2,3}ses$/.test(w)) return w.slice(0, -2);
    return /s$/.test(w) && !/ies$/.test(w) ? w.slice(0, -1) : w;
  }
  function rx(w) { return /\d/.test(w) ? new RegExp('(^|[^\\w.])' + esc(w) + '(?![\\w]|[.,:-]\\d)') : new RegExp('(^|[^\\w])' + wp(w)); }
  function words(t) { return fold(t).replace(/[^\w.$'\-\s]/g, ' ').split(/\s+/).map(function (w) { w = w.replace(/^[.'-]+|[.'-]+$/g, ''); return /\d/.test(w) ? w : w.replace(/'/g, ''); }).filter(Boolean); }

  function mark(node, text, ws) {
    text = String(text || '');
    if (!ws.length) { node.appendChild(document.createTextNode(text)); return; }
    var f = fold(text), hits = [];
    ws.forEach(function (w) { var r = new RegExp(rx(w).source, 'g'), m; while ((m = r.exec(f))) { var s = m.index + m[1].length; hits.push([s, m.index + m[0].length]); if (r.lastIndex === m.index) r.lastIndex++; } });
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

  // ----- "Found in" (Gerry, 2026-12-07) -----
  // When the search words are not all on the closed card (title + line), one sentence from inside the card shows where
  // they are, named by the part it comes from. No sentence holds every word: up to two sentences, one per word.
  // A word's ending may hold an apostrophe: "Manager's report" counts as side by side (2026-12-31).
  function together(ws) { return ws.length > 1 ? new RegExp('(^|[^\\w])' + ws.map(wp).join("(?:'?\\w)*[^\\w]+")) : null; }
  function cardParts(it) {  // [where, text] in card order: the same text hayOf reads, minus "find" (never shown)
    var out = [];
    it.blocks.forEach(function (b) {
      if (b.t === 'sub') out.push(['the item', b.text]);
      else if (b.t === 'agenda') out.push(['the agenda', b.text]);
      else if (b.t === 'differs') out.push([b.label.replace(/:\s*$/, ''), b.text]);
      else if (b.t === 'vote') { out.push(['the motion', b.motion || '']); (b.grid || []).forEach(function (g) { out.push(['the vote', g[1]]); }); }
      else if (b.t === 'fold') (b.lines || []).forEach(function (x) { out.push([b.label, x]); });
      else if (b.t === 'decided') (b.lines || []).forEach(function (x) { out.push([b.head, x]); });
    });
    return out;
  }
  function clip(s, w) {  // about 150 characters around the first word found
    s = s.trim(); if (s.length <= 160) return s;
    var m = new RegExp(rx(w).source).exec(fold(s)), at = m ? m.index : 0, a0 = Math.max(0, at - 60), a1 = Math.min(s.length, a0 + 150);
    if (a0) a0 = s.indexOf(' ', a0) + 1; if (a1 < s.length) a1 = s.lastIndexOf(' ', a1);
    return (a0 ? '…' : '') + s.slice(a0, a1) + (a1 < s.length ? '…' : '');
  }
  // a town's settings may give shorter names for the Found-in line ("foundLabels": {"<long label>": "<short>"}); a fold
  // label that starts with a long one ("<long>: <subject>") keeps its subject.
  function shortWhere(w) {
    var m = (D.texts && D.texts.foundLabels) || {};
    for (var k in m) if (w === k || w.indexOf(k + ':') === 0) return m[k] + w.slice(k.length);
    return w;
  }
  function foundIn(it, ws) {
    if (!ws.length) return null;
    var face = fold(it.title + ' \n ' + (it.line || ''));
    if (ws.every(function (w) { return rx(w).test(face); })) return null;
    var tg = together(ws), sents = [];
    cardParts(it).forEach(function (pt) {
      String(pt[1] || '').split(/(?<=[.!?])\s+/).forEach(function (s) {
        var f = fold(s), has = ws.filter(function (w) { return rx(w).test(f); });
        if (has.length) sents.push({ where: pt[0], s: s, has: has, score: (tg && tg.test(f) ? 100 : 0) + has.length });
      });
    });
    if (!sents.length) return null;
    var best = sents.slice().sort(function (x, y) { return y.score - x.score; })[0], pick = [best];
    if (best.has.length < ws.length) {
      var miss = ws.filter(function (w) { return best.has.indexOf(w) < 0; });
      var other = sents.filter(function (x) { return x.has.indexOf(miss[0]) >= 0; })[0];
      if (other) pick.push(other);
    }
    var box = el('span', 'ds-found');
    pick.forEach(function (x) {
      var ln = el('span', 'ds-found-line');
      ln.appendChild(document.createTextNode('Found in ' + shortWhere(x.where) + ': “'));
      var q = el('span'); mark(q, clip(x.s, x.has[0]), ws); ln.appendChild(q);
      ln.appendChild(document.createTextNode('”'));
      box.appendChild(ln);
    });
    return box;
  }

  function card(it, ws) {
    var d = el('details', 'ds-card'), s = el('summary'), meta = el('span', 'ds-meta');
    d.id = 'item-' + it.id;
    meta.appendChild(document.createTextNode(it.meta));
    if (it.result) { meta.appendChild(document.createTextNode(' · ')); meta.appendChild(el('span', it.result.no ? 'no' : 'ok', it.result.text)); }
    s.appendChild(meta);
    var t = el('span', 'ds-title'); mark(t, it.title, ws); s.appendChild(t);
    if (it.line) { var ln = el('span', 'ds-line'); mark(ln, it.line, ws); s.appendChild(ln); }
    var fi = foundIn(it, ws); if (fi) s.appendChild(fi);
    d.appendChild(s);
    // Opening a card during a search also opens the record folds that hold the words (Gerry, 2026-12-07).
    if (ws.length) d.addEventListener('toggle', function () {
      if (d.open) Array.prototype.forEach.call(d.querySelectorAll('.ds-fold'), function (f) { if (f.querySelector('mark')) f.open = true; });
    });
    var body = el('div', 'ds-body');
    it.blocks.forEach(function (b) {
      var p, w, sp;
      if (b.t === 'sub') { p = el('p', 'ds-sub'); mark(p, b.text, ws); body.appendChild(p); }
      else if (b.t === 'agenda') { p = el('p', 'ds-agenda'); p.appendChild(el('b', '', b.label)); sp = el('span'); mark(sp, b.text, ws); p.appendChild(sp); body.appendChild(p); }
      else if (b.t === 'video') { p = el('p', 'ds-video'); p.appendChild(a(b.href, b.text)); if (b.after) p.appendChild(document.createTextNode(b.after)); body.appendChild(p); }
      else if (b.t === 'vote') {
        w = el('div', 'ds-vote');
        if (b.head) w.appendChild(el('h3', '', b.head));
        else w.appendChild(el('p', 'ds-lab', (D.texts && D.texts.voteLabel) || 'The vote'));  // "Sections with rules" (Gerry, 2026-12-06)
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
    if (FU) followBox(it, d, meta, body);
    body.appendChild(citeButton(it));
    d.appendChild(body); return d;
  }

  // ----- "Items to come back" (Gerry, 2026-12-05) -----
  function fuStatus(id) {
    var s = SENDS[id] || [];
    if (s.length) return s.some(function (l) { return !l.to; }) ? 'open' : 'sent';
    return PREV[id] ? 'back' : '';
  }
  function fuLink(id) {
    var l = a('#item=' + encodeURIComponent(id), FU.labels[id] || id);
    l.onclick = function (e) { e.preventDefault(); jump(id); };
    return l;
  }
  function fuQuote(p, t) { p.appendChild(document.createTextNode(FU.texts.fuSays)); p.appendChild(el('q', '', t)); }
  // every earlier step of this card's chain (the cards that sent it here, and the ones before them), newest first
  function fuTrail(id) {
    var out = [], seen = {};
    (function walk(x) {
      (PREV[x] || []).forEach(function (l) {
        var k = l.from + '|' + l.quote; if (seen[k]) return; seen[k] = 1; out.push(l); walk(l.from);
      });
    })(id);
    return out.sort(function (x, y) { return POS[y.from] - POS[x.from]; });
  }
  function followBox(it, d, meta, body) {
    var st = fuStatus(it.id); if (!st) return;
    var T = FU.texts, cls = { open: 'fu-open', back: 'fu-back', sent: 'fu-sent' }[st];
    var box = el('div', 'ds-follow'), p;
    box.appendChild(el('b', '', { open: T.fuHeadOpen, back: T.fuHeadBack, sent: T.fuHeadSent }[st]));
    (SENDS[it.id] || []).forEach(function (l) {
      p = el('p'); fuQuote(p, l.quote); box.appendChild(p);
      if (l.to) {
        p = el('p'); p.appendChild(document.createTextNode(T.fuTakenUp)); p.appendChild(fuLink(l.to));
        p.appendChild(document.createTextNode(': ' + (SENDS[l.to] ? T.fuAgain : FU.outcome[l.to]) + '.')); box.appendChild(p);
      }
    });
    var tr = fuTrail(it.id);
    if (tr.length) {
      box.appendChild(el('p', 'ds-trail-h', tr.length > 1 ? T.fuTrailMany : T.fuTrailOne));
      var ol = el('ol', 'ds-trail');
      tr.forEach(function (l) { var li = el('li'); li.appendChild(fuLink(l.from)); li.appendChild(document.createTextNode(': ')); li.appendChild(el('q', '', l.quote)); ol.appendChild(li); });
      box.appendChild(ol);
    }
    d.classList.add(cls);
    meta.appendChild(document.createTextNode(' '));
    meta.appendChild(el('span', 'ds-tag ' + cls, { open: T.fuTagOpen, back: T.fuTagBack, sent: T.fuTagSent }[st]));
    var at = body.querySelector('.ds-agenda');
    body.insertBefore(box, at ? at.nextSibling : body.firstChild);
  }
  function fuOn(k) { return !!fuBtns && fuBtns[k].getAttribute('aria-pressed') === 'true'; }
  function unpress() { if (fuBtns) { fuBtns.open.setAttribute('aria-pressed', 'false'); fuBtns.back.setAttribute('aria-pressed', 'false'); } }
  function jump(id) {
    unpress(); only = id; q.value = ''; meeting = ''; from = '';
    if (MULTI && BY[id]) setBoard(BY[id].board);
    setHash(); run();
    var c = $('item-' + id);
    if (c) { c.open = true; c.scrollIntoView({ block: 'start' }); c.querySelector('summary').focus(); }
  }
  function buildFollowups() {
    FU = D.followups;
    ITEMS.forEach(function (it, i) { BY[it.id] = it; POS[it.id] = i; });
    FU.links.forEach(function (l) { (SENDS[l.from] = SENDS[l.from] || []).push(l); if (l.to) (PREV[l.to] = PREV[l.to] || []).push(l); });
    var T = FU.texts, row = el('div', 'ds-fu-row');
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', T.fuGroup);
    // Words first, then the buttons, all inside a dotted box (Gerry, 2026-12-07: separates them from the search wording).
    var hint = el('p', 'ds-hint', T.fuHint); hint.id = 'ds-fu-hint'; row.appendChild(hint);
    fuBtns = {};
    [['open', T.fuOpenButton, FU.open.length], ['back', T.fuBackButton, FU.closed.length]].forEach(function (x) {
      var b = el('button', 'pill fu-btn fu-' + x[0], x[1] + ' '); b.type = 'button'; b.id = 'ds-fu-' + x[0];
      b.appendChild(el('span', 'fu-n', '(' + x[2] + ')')); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-describedby', 'ds-fu-hint');
      b.onclick = function () { b.setAttribute('aria-pressed', String(!fuOn(x[0]))); only = ''; q.value = ''; meeting = ''; from = ''; setHash(); run(); };
      fuBtns[x[0]] = b; row.appendChild(b);
    });
    count.parentNode.insertBefore(row, count);
  }

  // "Copy source citation" (Gerry, 2026-12-04): board, meeting date, item number, what the Town's record calls it, the
  // result, and links to the official minutes and the moment on video, ready to paste into an email. Official sources only:
  // our summary text is never in it.
  function citation(it) {
    var parts = String(it.meta || '').split(' · '), num = parts.slice(2).join(', ');
    var agenda = it.blocks.filter(function (b) { return b.t === 'agenda'; })[0];
    var what = agenda ? agenda.text.replace(/^\s*[\d.]+\s+/, '') : it.title;
    var links = [], minutes = '', packet = '', video = '';
    it.blocks.forEach(function (b) {
      if (b.t === 'vote' && b.link && !video) video = b.link.href;
      else if (b.t === 'video' && !video) video = b.href;
      else if (b.t === 'links') b.links.forEach(function (l) {
        if (/^official minutes/i.test(l[1]) && !minutes) minutes = l[0];
        else if (/^agenda/i.test(l[1]) && !packet) packet = l[0];
        else if (/on video/i.test(l[1]) && !video) video = l[0];
      });
    });
    var head = [D.town, it.meeting].filter(Boolean).join(' ') + ', ' + it.dl + (num ? ', ' + num : '') + ': ' + what +
      (it.result && it.result.text ? ' (' + it.result.text + ')' : '');
    if (minutes) links.push('Official minutes: ' + minutes); else if (packet) links.push('Agenda and packet: ' + packet);
    if (video) links.push('Video: ' + video);
    return [head].concat(links).join('\n');
  }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function (ok, no) {
      var ta = el('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? ok() : no(); } catch (e) { no(e); } ta.remove();
    });
  }
  function citeButton(it) {
    var p = el('p', 'ds-cite'), btn = el('button', 'pill', 'Copy source citation'), msg = el('span', 'ds-cite-msg');
    btn.type = 'button'; msg.setAttribute('role', 'status');
    btn.onclick = function () {
      var t = citation(it);
      copyText(t).then(function () { msg.textContent = 'Copied. Paste it into your email.'; },
        function () { msg.textContent = 'Could not copy. Here it is to select: ' + t; });
      setTimeout(function () { if (/^Copied/.test(msg.textContent)) msg.textContent = ''; }, 6000);
    };
    p.appendChild(btn); p.appendChild(msg); return p;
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
  function isDefault(name) { return !MULTI || name === DEF; }
  function setHash() {
    var h = [];
    if (q.value.trim()) h.push('q=' + encodeURIComponent(q.value.trim()));
    var sh = ['open', 'back'].filter(fuOn);
    if (only) h.push('item=' + encodeURIComponent(only));
    else if (sh.length) h.push('show=' + sh.join(','));
    else if (meeting) h.push('meeting=' + encodeURIComponent(meeting));
    else if (from) h.push('from=' + from);
    else if (!isDefault(board)) h.push('board=' + encodeURIComponent(board));
    history.replaceState(null, '', location.pathname + (h.length ? '#' + h.join('&') : ''));
  }
  function run() {
    var raw = q.value.trim(), c = cov(); list.textContent = ''; clr.disabled = !raw && !meeting && !from;
    covers.textContent = c.covers;
    ws = words(raw);
    if (FU && (only || fuOn('open') || fuOn('back'))) {  // one card (a trail link), or the "to come back" / "came back" lists
      var T = FU.texts, ids = only && BY[only] ? [only] : [].concat(fuOn('open') ? FU.open : [], fuOn('back') ? FU.closed : []);
      ws = []; clr.disabled = !only;
      shown = ids.map(function (i) { return BY[i]; }).filter(Boolean).sort(function (x, y) { return POS[y.id] - POS[x.id]; });
      count.textContent = only ? T.fuCountOne.replace('{label}', FU.labels[only] || BY[only].meta)
        : fuOn('open') && fuOn('back') ? T.fuCountBoth.replace('{n}', shown.length).replace('{open}', FU.open.length).replace('{back}', FU.closed.length)
        : (fuOn('open') ? T.fuCountOpen : T.fuCountBack).replace('{n}', shown.length);
      draw(0); return;
    }
    var mts = D.meetings.filter(function (m) { return m.slug === meeting || m.date === from; });
    var res = ITEMS.filter(function (it) { return board === ALL || it.board === board; });
    if (mts.length) {  // one meeting: in meeting order, unless the town's settings say newest-listed first ("meetingOrder": "reverse")
      res = res.filter(function (it) { return mts.some(function (m) { return m.slug === it.slug; }); });
      if (D.texts.meetingOrder === 'reverse') res.reverse();
    } else res = res.slice().reverse();
    // "item 2.76": the word "item" next to a number is how people say it, not a word to look for (Gerry, 2026-12-04).
    if (ws.some(function (w) { return /\d/.test(w); })) ws = ws.filter(function (w) { return w !== 'item' && w !== 'items'; });
    var pool = res;
    if (ws.length) res = res.filter(function (it) { return ws.every(function (w) { return rx(w).test(it.hay); }); });
    // Two or more words: cards with the words side by side ("fire engine") come first, newest first in each group;
    // the rest follow, nothing hidden (Gerry, 2026-12-07).
    var tg = mts.length ? null : together(ws);
    if (tg) res = res.filter(function (it) { return tg.test(it.hay); }).concat(res.filter(function (it) { return !tg.test(it.hay); }));
    // Cards whose TITLE has every search word come before cards that only mention them inside ("Pineland" lists the lease
    // and the naming before Updates cards that name it in passing); newest first in each group (Gerry, 2026-12-07).
    if (ws.length && !mts.length) {
      var inTitle = function (it) { return ws.every(function (w) { return rx(w).test(it.tf); }); };
      res = res.filter(inTitle).concat(res.filter(function (it) { return !inTitle(it); }));
    }
    // A typed item or order number: the cards that ARE that item come first, then the ones that only mention it.
    var nws = ws.filter(function (w) { return /\d/.test(w); });
    if (nws.length) {
      var own = function (it) { return (it.nums || []).some(function (n) { return nws.indexOf(fold(n)) >= 0; }); };
      res = res.filter(own).concat(res.filter(function (it) { return !own(it); }));
    }
    if (!ws.length && !mts.length) { count.textContent = ''; shown = []; return; }
    shown = res;
    var where = mts.length ? D.texts.meetingWhere.replace('{label}', mts[0].label).replace('{meeting}', mts.length > 1 ? mts.map(function (m) { return m.meeting; }).join(' and ') : mts[0].meeting) : '';
    var which = MULTI && !mts.length ? (board === ALL ? 'all boards' : board) : '';
    var word = D.texts.itemWord;
    count.textContent = res.length
      ? res.length + ' ' + word + (res.length === 1 ? '' : 's') + where + (ws.length ? ' with “' + raw + '”' : '') + (which ? ' (' + which + ')' : '')
      : 'Nothing found' + (ws.length ? ' for “' + raw + '”' : '') + where + (which ? ' in ' + (board === ALL ? 'any board' : board) : '') + '. ' + c.sentence;
    var dym = res.length ? '' : didYouMean(pool);
    if (dym) {
      var dp = el('p', 'ds-dym', 'Did you mean '), db = el('button', 'pill', dym); db.type = 'button';
      db.onclick = function () { q.value = dym; setHash(); run(); q.focus(); };
      dp.appendChild(db); dp.appendChild(document.createTextNode('?')); list.appendChild(dp);
      count.appendChild(el('span', 'ds-sr', ' Did you mean “' + dym + '”?'));   // heard by a screen reader; seen as the button below
      return;
    }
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
      r.addEventListener('change', function () { if (r.checked) { board = n.name; meeting = ''; from = ''; only = ''; unpress(); setHash(); run(); } });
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
    ITEMS.forEach(function (it) { it.hay = hayOf(it); it.tf = fold(it.title); });
    buildBoards(); buildOrders();
    if (D.followups) buildFollowups();
    var def = (D.boards.filter(function (b) { return b.default; })[0] || D.boards[0]).name;
    var app = $('ds-app'); if (MULTI && ALL && app && app.getAttribute('data-start-board') === 'all') def = ALL;
    DEF = def;
    var h = location.hash.replace(/^#/, ''), get = function (k) { var m = h.match(new RegExp('(?:^|&)' + k + '=([^&]*)')); return m ? decodeURIComponent(m[1]) : ''; };
    var hb = get('board'); meeting = get('meeting'); from = get('from');
    var typed = q.value.trim() && !h ? q.value : '';   // words typed while the page was still loading stay (2026-12-23: "housing" became "ousing")
    if (!typed) q.value = get('q');
    var mt = D.meetings.filter(function (m) { return m.slug === meeting || m.date === from; })[0];
    if (mt) hb = MULTI && D.meetings.some(function (m) { return m.date === from && m.board !== mt.board; }) ? ALL : mt.board; else { meeting = ''; from = ''; }
    setBoard((MULTI && hb === ALL) || D.boards.some(function (b) { return b.name === hb; }) ? hb : def);
    if (FU) {
      only = BY[get('item')] ? get('item') : '';
      if (only) { q.value = ''; meeting = ''; from = ''; if (MULTI) setBoard(BY[only].board); }
      else if (!q.value) get('show').split(',').forEach(function (k) { if (fuBtns[k]) fuBtns[k].setAttribute('aria-pressed', 'true'); });
    }
    var timer;
    q.addEventListener('input', function () { only = ''; unpress(); clearTimeout(timer); timer = setTimeout(function () { meeting = ''; from = ''; setHash(); run(); }, 200); });
    clr.addEventListener('click', function () { q.value = ''; meeting = ''; from = ''; only = ''; unpress(); setHash(); run(); q.focus(); });
    if (typed) setHash();
    run();
    if (only && $('item-' + only)) $('item-' + only).open = true;
  }

  var inline = $('ds-data');
  if (inline) { start(JSON.parse(inline.textContent)); return; }
  count.textContent = 'Loading…';
  var app = $('ds-app');
  fetch(app.getAttribute('data-src')).then(function (r) { if (!r.ok) throw new Error('load'); return r.json(); }).then(start)
    .catch(function () { count.textContent = 'Digest Search could not load. Please try again later.'; });
})();
