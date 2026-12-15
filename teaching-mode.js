/* Scholarly Prompt Lab: the switch between Research Mode and Teaching Mode.
   Research Mode is the default and is never changed by this file. Teaching Mode is an educational extension: its modules
   (teaching-core.js, teaching-analysis.js, teaching-reports.js, teaching-library.js, teaching.js) are loaded only the first
   time Teaching Mode is opened, and they keep their records in a separate store.
   Switching never loses work: typed research work is saved first, and the research sections are only hidden, never
   cleared, while Teaching Mode is open. Nothing here sends anything anywhere. */
(function () {
  "use strict";
  var KEY = "spl.ui.mode";
  var MODULES = ["teaching-core.js", "teaching-analysis.js", "teaching-reports.js", "teaching-library.js", "teaching-legacy.js", "teaching.js"];
  var $ = function (id) { return document.getElementById(id); };
  var btnR = $("modeResearch"), btnT = $("modeTeaching"), rootEl = $("teachingRoot");
  if (!btnR || !btnT || !rootEl) return;
  var version = (self.LAB_RELEASE && self.LAB_RELEASE.version) || "dev";
  var loading = null, mode = "research";

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* storage blocked: the choice is not remembered */ } }

  function load() {
    if (window.LAB_TEACHING_UI) return Promise.resolve();
    if (loading) return loading;
    loading = MODULES.reduce(function (p, f) {
      return p.then(function () {
        return new Promise(function (resolve, reject) {
          var s = document.createElement("script");
          s.src = f + "?v=" + version;
          s.onload = resolve;
          s.onerror = function () { reject(new Error(f)); };
          document.body.appendChild(s);
        });
      });
    }, Promise.resolve()).catch(function (e) { loading = null; throw e; });
    return loading;
  }

  function researchTab() { return document.querySelector('.site-header nav.tabs:not(.tm-nav) [role="tab"][aria-selected="true"]'); }

  function show(m) {
    mode = m;
    document.body.classList.toggle("tm-on", m === "teaching");
    btnR.setAttribute("aria-pressed", m === "research" ? "true" : "false");
    btnT.setAttribute("aria-pressed", m === "teaching" ? "true" : "false");
    rootEl.hidden = m !== "teaching";
    var nav = document.querySelector(".site-header nav.tm-nav");
    if (nav) nav.hidden = m !== "teaching";
  }

  function setMode(m, opts) {
    opts = opts || {};
    if (m === mode && !opts.force) return Promise.resolve();
    if (m === "teaching") {
      try { if (window.LAB_APP && window.LAB_APP.flush) window.LAB_APP.flush(); } catch (e) { /* research work is saved as usual */ }
      write("teaching");
      show("teaching");
      if (!window.LAB_TEACHING_UI) rootEl.innerHTML = '<p class="tm-loading" role="status">Opening Teaching Mode…</p>';
      return load().then(function () {
        window.LAB_TEACHING_UI.open({ route: opts.route || "", focus: opts.focus !== false });
      }, function () {
        rootEl.textContent = "";
        var p = document.createElement("p");
        p.className = "notice warn";
        p.setAttribute("role", "alert");
        p.textContent = "Teaching Mode could not be loaded. If you are offline, open the Lab once while online so that it can be saved for offline use. Research Mode is not affected.";
        rootEl.appendChild(p);
      });
    }
    if (window.LAB_TEACHING_UI) { try { window.LAB_TEACHING_UI.close(); } catch (e) { /* teaching work is saved as it is typed */ } }
    write("research");
    show("research");
    var t = researchTab();
    if (t) {
      try { history.replaceState(null, "", "#" + t.id.replace("tab-", "")); } catch (e) { /* ignore */ }
      if (opts.focus !== false) t.focus({ preventScroll: true });
    }
    return Promise.resolve();
  }

  btnR.addEventListener("click", function () { setMode("research"); });
  btnT.addEventListener("click", function () { setMode("teaching"); });
  // the product name always returns to the start of the research workflow
  var home = $("brandHome");
  if (home) home.addEventListener("click", function (e) { if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && mode === "teaching") setMode("research", { focus: false }); });

  window.addEventListener("hashchange", function () {
    var h = location.hash.replace("#", "");
    if (/^teach/.test(h)) { if (mode !== "teaching") setMode("teaching", { route: h }); else if (window.LAB_TEACHING_UI) window.LAB_TEACHING_UI.route(h); }
    else if (h && $("tab-" + h) && mode === "teaching") setMode("research", { focus: false });
  });

  window.LAB_TEACHING_MODE = { setMode: setMode, mode: function () { return mode; }, load: load };

  // Research Mode unless the link asks for Teaching Mode or the user last chose it.
  var h0 = location.hash.replace("#", "");
  if (/^teach/.test(h0)) setMode("teaching", { route: h0, focus: false, force: true });
  else if (read() === "teaching" && !(h0 && $("tab-" + h0))) setMode("teaching", { focus: false, force: true });
  else show("research");
})();
