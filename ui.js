/* Scholarly Prompt Lab: page layout helpers.
   1. Step-by-step forms with a progress rail, or all steps at once: the Build tab (seven steps)
      and the Log & evaluate tab (four steps).
   2. On small screens, the Build tab's prompt panel as a sheet fixed to the bottom of the screen.
   3. In the Sensitivity study, each condition's prompt shows its first lines until opened in full.
   4. The privacy statement in the footer opens and closes when the researcher selects it.
   5. Evaluation scores from 1 to 5 as a row of buttons, kept in step with the original menus.
   6. The theory library folds away. 7. Text fields follow the direction of the script typed into them.
   Nothing here reads or stores research content. Only the chosen layout and step are remembered. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) n.append(c); });
    return n;
  }
  function read(store, k) { try { return store.getItem(k); } catch (e) { return null; } }
  function write(store, k, v) { try { store.setItem(k, v); } catch (e) { /* storage blocked: layout still works */ } }
  // the interface language (i18n.js); English when no translation is active
  var tr = (window.LAB_I18N && window.LAB_I18N.t) || function (x) { return x; };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // a step counts as started once any of its own answers has content (search boxes and add-forms do not count)
  function started(fs) {
    var f = fs.querySelectorAll("input, textarea, select");
    for (var i = 0; i < f.length; i++) {
      var x = f[i];
      if (x.closest("#addTheoryForm, #discAddForm, .picker-search, .no-progress") || x.id === "theorySearch" || x.type === "file") continue;
      if (x.tagName === "SELECT") { if ((x.dataset.counts === "yes" || x.closest(".criteria")) && x.value) return true; continue; }
      if (x.type === "checkbox" || x.type === "radio") { if (x.checked) return true; }
      else if (x.type !== "button" && x.type !== "submit" && x.value && x.value.trim() && !x.dataset.preset) return true;
    }
    var shown = fs.querySelector("[data-step-content]");
    return !!(shown && shown.textContent.trim());
  }

  /* ---------- 1. step-by-step forms ---------- */
  var steppers = [];
  function makeStepper(o) {
    var form = o.form, sets = o.sets;
    if (!form || !sets.length) return null;
    var mode = read(localStorage, o.keyMode) === "all" ? "all" : "steps";
    var cur = Math.min(sets.length - 1, Math.max(0, parseInt(read(sessionStorage, o.keyStep) || "0", 10) || 0));
    var titles = sets.map(function (fs) { var t = fs.querySelector(".leg-title"); return t ? t.textContent.trim() : "Step"; });
    var railBtns = [];
    var rail = el("nav", { class: "stepper" + (o.compact ? " stepper-" + sets.length : ""), "aria-label": o.railLabel });
    var ol = el("ol");
    var toggle = el("button", { type: "button", class: "ghost small-btn step-mode" });
    var live = el("p", { class: "vh", role: "status" });
    // on phones the step names do not fit under the numbers, so the current one is written out (screen readers hear the live region)
    var caption = el("p", { class: "rail-caption", "aria-hidden": "true" });

    function render() {
      caption.hidden = mode !== "steps";
      caption.textContent = "Step " + (cur + 1) + " of " + sets.length + ": " + titles[cur];
      sets.forEach(function (fs, i) {
        fs.hidden = mode === "steps" && i !== cur;
        var nav = fs.querySelector(".step-nav");
        if (nav) nav.hidden = mode !== "steps";
      });
      railBtns.forEach(function (b, i) {
        var done = started(sets[i]);
        b.classList.toggle("done", done);
        b.classList.toggle("is-current", mode === "steps" && i === cur);
        if (mode === "steps" && i === cur) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
        b.querySelector(".vh").textContent = done ? " (has answers)" : " (not started)";
      });
      toggle.textContent = mode === "steps" ? "Show all steps on one page" : "Show one step at a time";
      toggle.setAttribute("aria-pressed", mode === "all" ? "true" : "false");
      form.classList.toggle("stepped", mode === "steps");
      // on narrow screens the rail scrolls sideways: keep the current step in view
      if (ol.scrollWidth > ol.clientWidth && railBtns[cur]) ol.scrollLeft = Math.max(0, railBtns[cur].parentNode.offsetLeft - ol.offsetLeft - 8);
    }

    function go(i, focus) {
      if (i < 0 || i >= sets.length) return;
      cur = i;
      write(sessionStorage, o.keyStep, String(i));
      if (mode === "all") { sets[i].scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); return; }
      render();
      live.textContent = "Step " + (i + 1) + " of " + sets.length + ": " + titles[i];
      if (focus) {
        sets[i].setAttribute("tabindex", "-1");
        sets[i].focus({ preventScroll: true });
        var top = rail.getBoundingClientRect().top;
        if (top < 0 || top > window.innerHeight * 0.6) rail.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      }
    }

    function reveal(target) {
      if (!target || !target.closest || mode !== "steps") return false;
      for (var i = 0; i < sets.length; i++) {
        if (sets[i].contains(target)) { if (i !== cur) go(i, false); return true; }
      }
      return false;
    }

    titles.forEach(function (t, i) {
      var b = el("button", { type: "button", class: "step-btn" }, [
        el("span", { class: "sn", "aria-hidden": "true", text: String(i + 1) }),
        el("span", { class: "st", text: t }),
        el("span", { class: "vh" })
      ]);
      b.addEventListener("click", function () { go(i, true); });
      railBtns.push(b);
      ol.append(el("li", {}, [b]));
    });
    toggle.addEventListener("click", function () {
      mode = mode === "steps" ? "all" : "steps";
      write(localStorage, o.keyMode, mode);
      render();
    });
    rail.append(ol, caption, toggle, live);
    o.place(rail);

    sets.forEach(function (fs, i) {
      var nav = el("div", { class: "step-nav" });
      if (i > 0) {
        var back = el("button", { type: "button", class: "ghost", text: "Back" });
        back.addEventListener("click", function () { go(i - 1, true); });
        nav.append(back);
      }
      if (i < sets.length - 1) {
        var next = el("button", { type: "button", text: tr("Next:") + " " + titles[i + 1] });
        next.addEventListener("click", function () { go(i + 1, true); });
        nav.append(next);
      } else if (o.finish) {
        var fin = el("button", { type: "button", text: o.finish.text });
        fin.addEventListener("click", o.finish.action);
        nav.append(fin);
      } else if (o.lastNav) {
        // the form's own last control row (for example Save entry) sits beside Back
        nav.classList.add("step-nav-end");
      }
      fs.append(nav);
    });

    // a required field on an earlier step: show that step before the browser reports it
    form.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest('button[type="submit"]');
      if (!b || mode !== "steps" || form.checkValidity()) return;
      var bad = form.querySelector(":invalid:not(fieldset)");
      if (bad) { e.preventDefault(); reveal(bad); bad.reportValidity(); }
    }, true);

    var t;
    function later() { clearTimeout(t); t = setTimeout(render, 250); }
    form.addEventListener("input", later);
    form.addEventListener("change", later);
    if (o.watch) new MutationObserver(later).observe(o.watch, { childList: true });
    render();
    var api = { reveal: reveal, go: go, mode: function () { return mode; }, count: sets.length, render: render };
    steppers.push(api);
    return api;
  }

  /* the Build tab: seven steps, rail above the form and the prompt panel */
  var builder = $("builder");
  var build = builder ? makeStepper({
    form: builder,
    sets: Array.prototype.filter.call(builder.children, function (n) { return n.tagName === "FIELDSET"; }),
    keyMode: "spl.ui.mode", keyStep: "spl.ui.step",
    railLabel: "Steps in building your prompt",
    place: function (rail) { var grid = builder.parentNode; grid.parentNode.insertBefore(rail, grid); },
    finish: { text: "Done: review and copy your prompt", action: function () {
      var c = $("copyPrompt");
      openSheet(true);
      if (c) { c.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); c.focus({ preventScroll: true }); }
    } }
  }) : null;

  /* the Log & evaluate tab: four steps, rail above the form and the summary */
  var logForm = $("logForm");
  var logSteps = logForm ? makeStepper({
    form: logForm,
    sets: Array.prototype.filter.call(logForm.querySelectorAll(":scope > fieldset.log-step"), function () { return true; }),
    keyMode: "spl.ui.logmode", keyStep: "spl.ui.logstep",
    railLabel: "Steps in logging and evaluating an output",
    compact: true,
    watch: $("autoChecks"),
    lastNav: true,
    place: function (rail) { var grid = logForm.parentNode; grid.parentNode.insertBefore(rail, grid); }
  }) : null;

  // show whichever step holds an element, so links, the demo and file loading always land on something visible
  function reveal(target) {
    var hit = false;
    // the theory library opens when something inside it (or its heading) has to be shown, for example by the guided demo
    if (target && openLibrary && (target.id === "theoryLabel" || (theoryLibrary && theoryLibrary.contains(target)))) openLibrary();
    steppers.forEach(function (s) { if (s.reveal(target)) hit = true; });
    if (target && target.closest && target.closest(".sheet")) openSheet(true);
    return hit;
  }

  /* ---------- 2. the prompt panel as a sheet on small screens ---------- */
  var aside = document.querySelector("#panel-build aside.sticky");
  var sheetBtn = null;
  function openSheet(on) {
    if (!aside || !sheetBtn) return;
    aside.classList.toggle("open", on);
    sheetBtn.setAttribute("aria-expanded", on ? "true" : "false");
    sheetBtn.textContent = on ? "Hide prompt" : "Show prompt";
  }
  if (aside) {
    aside.classList.add("sheet");
    aside.id = aside.id || "promptPanel";
    sheetBtn = el("button", { type: "button", class: "ghost small-btn sheet-toggle", "aria-controls": aside.id, "aria-expanded": "false", text: "Show prompt" });
    sheetBtn.addEventListener("click", function () { openSheet(!aside.classList.contains("open")); });
    var head = aside.querySelector(".panel-head");
    if (head) head.append(sheetBtn);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && aside.classList.contains("open") && window.matchMedia("(max-width: 959px)").matches) { openSheet(false); sheetBtn.focus(); } });
  }

  /* ---------- 3. study prompts: first lines, then the full text on request ---------- */
  var conds = $("conditions");
  var openConds = {};
  function foldPrompts() {
    if (!conds) return;
    Array.prototype.forEach.call(conds.querySelectorAll("pre.prompt"), function (pre, i) {
      pre.id = pre.id || "condPrompt" + (i + 1);
      var key = pre.id;
      if (pre.dataset.fold) return;
      pre.dataset.fold = "1";
      var b = el("button", { type: "button", class: "ghost small-btn fold-toggle", "aria-controls": pre.id });
      function set(open) {
        openConds[key] = open;
        pre.classList.toggle("folded", !open);
        b.setAttribute("aria-expanded", open ? "true" : "false");
        b.textContent = open ? "Show fewer lines" : "Show the full prompt";
      }
      b.addEventListener("click", function () { set(!openConds[key]); });
      var row = pre.parentNode.querySelector(".actions");
      if (row) row.append(b); else pre.after(b);
      set(!!openConds[key]);
    });
  }
  if (conds) { new MutationObserver(foldPrompts).observe(conds, { childList: true }); foldPrompts(); }

  /* ---------- 4. privacy statement: opened and closed by the researcher ---------- */
  var pvBtn = $("privacyBtn"), pvPanel = $("privacyPanel");
  function pvShow(on) { if (!pvBtn || !pvPanel) return; pvPanel.hidden = !on; pvBtn.setAttribute("aria-expanded", on ? "true" : "false"); }
  if (pvBtn && pvPanel) {
    pvBtn.addEventListener("click", function () { pvShow(pvPanel.hidden); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !pvPanel.hidden && $("privacy").contains(document.activeElement)) { pvShow(false); pvBtn.focus(); }
    });
  }

  /* ---------- 7. text in any script: each text field follows the direction of what is typed in it,
     so Arabic, Hebrew, Persian or Urdu sources read right to left. Fields the Lab adds later are included. ---------- */
  var TEXTY = 'textarea, input:not([type]), input[type="text"], input[type="search"]';
  function autoDir(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.matches && root.matches(TEXTY) && !root.hasAttribute("dir")) root.setAttribute("dir", "auto");
    root.querySelectorAll(TEXTY).forEach(function (f) { if (!f.hasAttribute("dir")) f.setAttribute("dir", "auto"); });
  }
  autoDir(document);
  new MutationObserver(function (list) { list.forEach(function (m) { m.addedNodes.forEach(autoDir); }); })
    .observe(document.body, { childList: true, subtree: true });

  /* ---------- 6. the theory library folds away, so the step stays short; the chosen theories stay visible as chips ----------
     The researcher's choice is remembered on this device. Without one, the library starts folded. */
  var theoryLibrary = document.querySelector("#builder .picker"), theoryHead = document.querySelector("#builder .theory-head");
  var openLibrary = null;
  if (theoryLibrary && theoryHead) {
    theoryLibrary.id = theoryLibrary.id || "theoryLibrary";
    var libBtn = el("button", { type: "button", class: "lib-toggle", "aria-controls": theoryLibrary.id });
    var setLibrary = function (open, remember) {
      theoryLibrary.hidden = !open;
      libBtn.setAttribute("aria-expanded", open ? "true" : "false");
      libBtn.textContent = open ? "Hide the theory library" : "Show the theory library";
      if (remember) write(localStorage, "spl.ui.theorylib", open ? "open" : "closed");
    };
    openLibrary = function () { if (theoryLibrary.hidden) setLibrary(true, false); };
    libBtn.addEventListener("click", function () { setLibrary(theoryLibrary.hidden, true); });
    theoryHead.append(libBtn);
    var savedLib = read(localStorage, "spl.ui.theorylib");
    // folded by default: the chosen theories stay visible as chips, and one click opens the library with its search and field filter
    setLibrary(savedLib === "open", false);
  }

  /* ---------- on narrow screens the tab bar scrolls sideways: keep the open tab in view ---------- */
  var tabBar = document.querySelector(".tabs");
  function tabInView() {
    var on = tabBar && tabBar.querySelector('[aria-selected="true"]');
    if (!on || tabBar.scrollWidth <= tabBar.clientWidth) return;
    var left = on.getBoundingClientRect().left - tabBar.getBoundingClientRect().left + tabBar.scrollLeft, right = left + on.offsetWidth;
    if (left < tabBar.scrollLeft || right > tabBar.scrollLeft + tabBar.clientWidth - 40) tabBar.scrollLeft = Math.max(0, left - 16);
  }
  if (tabBar) { new MutationObserver(tabInView).observe(tabBar, { attributes: true, subtree: true, attributeFilter: ["aria-selected"] }); tabInView(); }

  /* ---------- the letter of each CONTEXT dimension in a step's label, set in rubric (the words are unchanged) ---------- */
  document.querySelectorAll(".ctx-tag").forEach(function (t) {
    if (t.querySelector(".dim-l")) return;
    var parts = t.textContent.split(/\b([A-Z])(?= ?:)/);   // French puts a space before the colon
    if (parts.length < 3) return;
    t.replaceChildren.apply(t, parts.map(function (p, i) { return i % 2 ? el("span", { class: "dim-l", text: p }) : document.createTextNode(p); }));
  });

  /* ---------- project menu in the header: on wide screens Manage projects opens as a panel,
     which Escape or a click elsewhere closes ---------- */
  var pm = $("projManage");
  if (pm) {
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && pm.open && pm.contains(document.activeElement)) { pm.open = false; pm.querySelector("summary").focus(); }
    });
    document.addEventListener("click", function (e) {
      // a button the project list has just redrawn is no longer in the page; that click came from inside the panel
      // (a download the Lab starts is a click on a link it adds for a moment: that is not a click elsewhere)
      if (e.target.closest && e.target.closest("a[download]")) return;
      if (pm.open && e.target.isConnected && !pm.contains(e.target) && !e.target.closest("dialog") && window.matchMedia("(min-width: 960px)").matches) pm.open = false;
    });
  }

  /* ---------- 5. scores from 1 to 5 as a row of buttons ----------
     The original menu stays in the page, hidden, and still holds the score. Choosing a number sets the menu
     and sends the same "change" event as before, so the scoring logic is untouched. When the Lab sets a score
     itself (a suggestion, a confirmation, a cleared form), the row is redrawn from the menu. */
  function scoreRow(sel) {
    var id = sel.id, name = "seg_" + id;
    var group = el("div", { class: "score-seg", role: "radiogroup", "aria-label": (sel.getAttribute("aria-label") || "Score") + ", score from 1 to 5" });
    for (var i = 1; i <= 5; i++) {
      var r = el("input", { type: "radio", name: name, value: String(i) });
      group.append(el("label", {}, [r, el("span", { "aria-hidden": "true", text: String(i) })]));
      r.setAttribute("aria-label", String(i));
    }
    var clear = el("button", { type: "button", class: "score-clear", text: "Clear" });
    clear.setAttribute("aria-label", "Clear the score for " + (sel.getAttribute("aria-label") || "this criterion"));
    var ctl = el("div", { class: "score-ctl" });
    sel.before(ctl);
    ctl.append(group, clear, sel);
    sel.hidden = true;
    function sync() {
      group.querySelectorAll("input").forEach(function (r) { r.checked = r.value === sel.value; });
      group.classList.toggle("is-suggested", sel.classList.contains("suggested"));
      clear.hidden = !sel.value;
    }
    function set(v) { sel.value = v; sel.dispatchEvent(new Event("change", { bubbles: true })); sync(); }
    group.addEventListener("change", function (e) { if (e.target.name === name) set(e.target.value); });
    clear.addEventListener("click", function () { set(""); var first = group.querySelector("input"); if (first) first.focus(); });
    sel.addEventListener("change", sync);
    new MutationObserver(sync).observe(sel, { attributes: true, attributeFilter: ["class"] });
    var badge = $("st_" + id.replace(/^sc_/, ""));
    if (badge) new MutationObserver(sync).observe(badge, { childList: true, subtree: true });
    sync();
  }
  document.querySelectorAll("#criteria select[id^='sc_']").forEach(scoreRow);

  window.LAB_STEPS = {
    reveal: reveal,
    go: function (i, focus) { if (build) build.go(i, focus); },
    mode: function () { return build ? build.mode() : "all"; },
    count: build ? build.count : 0,
    log: logSteps
  };
})();
