// Meeting picker: calendar style (Gerry, 2026-12-06). Without this script every calendar shows, as plain links.
// With it: one calendar at a time, year arrows (only if more than one year), board buttons (only if more than one board),
// and a line under the grid showing the full date and topics of the date being pointed at or focused.
// Drop-down + popup (Gerry, 2026-12-06): the script also shows the drop-down bar ("Choose a meeting", Go, Pick a date)
// and moves the calendar into a popup (<dialog>) that the Pick a date button opens.
// Since 2026-12-06 (Gerry: "works much better before a meeting is picked") the picker sits on each site's meeting LIST page;
// meeting pages keep only the Previous / Next line (.mp-nav), which needs no script.
(function () {
  var nav = document.querySelector(".mp");
  if (!nav) return;
  nav.classList.add("js");
  var cals = [].slice.call(nav.querySelectorAll(".mp-cal"));
  var board = nav.dataset.curBoard, year = +nav.dataset.curYear;
  var yearsBox = nav.querySelector(".mp-years"), yr = nav.querySelector(".mp-yr");
  var prevB = nav.querySelector(".mp-yprev"), nextB = nav.querySelector(".mp-ynext");
  var boardsBox = nav.querySelector(".mp-boards"), peek = nav.querySelector(".mp-peek");
  var hint = peek.textContent;

  function years() {
    return cals.filter(function (c) { return c.dataset.board === board; })
               .map(function (c) { return +c.dataset.year; }).sort();
  }
  function show() {
    var ys = years();
    if (ys.indexOf(year) < 0) year = ys[ys.length - 1];
    cals.forEach(function (c) { c.hidden = !(c.dataset.board === board && +c.dataset.year === year); });
    yearsBox.hidden = false;
    prevB.hidden = nextB.hidden = ys.length < 2;
    prevB.disabled = year === ys[0];
    nextB.disabled = year === ys[ys.length - 1];
    yr.textContent = year;
    var bn = nav.querySelector(".mp-bname"); if (bn) bn.textContent = board;  // title names the board shown
    if (boardsBox) {
      boardsBox.hidden = false;
      [].forEach.call(boardsBox.querySelectorAll("button"), function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.board === board));
      });
    }
    peek.textContent = hint;
  }
  function step(d) { var ys = years(), i = ys.indexOf(year) + d; if (i >= 0 && i < ys.length) { year = ys[i]; show(); } }
  prevB.addEventListener("click", function () { step(-1); });
  nextB.addEventListener("click", function () { step(1); });
  if (boardsBox) boardsBox.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    board = b.dataset.board; year = Infinity; show();
  });
  function tell(e) {
    var a = e.target.closest(".mp-days a"); if (!a) return;
    var label = a.getAttribute("aria-label").replace(/ \(this page\)$/, "");
    peek.innerHTML = "";
    var b = document.createElement("b"); b.textContent = label; peek.appendChild(b);
    if (a.dataset.topics) peek.appendChild(document.createTextNode(" · " + a.dataset.topics));
  }
  nav.addEventListener("mouseover", tell);
  nav.addEventListener("focusin", tell);
  peek.hidden = false;
  show();

  // ---- drop-down bar and popup ----
  var wrap = nav.closest(".mpw"), bar = wrap && wrap.querySelector(".mp-bar");
  if (!bar || typeof HTMLDialogElement !== "function") return;  // old browser: calendar stays in place
  var dlg = document.createElement("dialog");
  dlg.className = "mp-dlg";
  dlg.setAttribute("aria-labelledby", "mp-h");
  wrap.insertBefore(dlg, nav);
  dlg.appendChild(nav);
  bar.hidden = false;
  var sel = bar.querySelector("select"), openB = bar.querySelector(".mp-open"), closeB = nav.querySelector(".mp-close");
  closeB.hidden = false;
  // On the list page the drop-down starts on "Choose a meeting" (no address): Go then just puts you back in the drop-down.
  bar.querySelector(".mp-go").addEventListener("click", function () { if (sel.value) location.href = sel.value; else sel.focus(); });
  openB.addEventListener("click", function () {
    dlg.showModal();
    var here = nav.querySelector('.mp-cal:not([hidden]) a[aria-current="page"]') || nav.querySelector(".mp-cal:not([hidden]) .mp-days a");
    (here || closeB).focus();
  });
  closeB.addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });  // click outside the box
  dlg.addEventListener("close", function () { openB.focus(); });
})();
