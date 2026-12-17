/* Scholarly Prompt Lab: Teaching Mode, the interface.
   Loaded by teaching-mode.js the first time Teaching Mode is opened. Teaching records are kept in their own IndexedDB
   database, "spl-teaching" (with a localStorage fallback under "spl.teaching."), never in the research project's storage.
   Research records are only read: a research conversation is copied into a teaching workbook with its identifiers, and a
   research project is copied only when the user explicitly asks, through the Lab's existing project functions.
   The instructor and student workspaces are local interface perspectives, not access control.
   Imported text is only ever shown as text. Nothing here sends anything anywhere, and nothing is written to the console. */
(function () {
  "use strict";
  const T = window.LAB_TEACHING, A = window.LAB_TEACHING_ANALYSIS, R = window.LAB_TEACHING_REPORTS, LIB = window.LAB_TEACHING_LIBRARY;
  const P = window.LAB_PROTOCOL || null, APP = window.LAB_APP || {}, CK = window.LAB_CHECKS || null;
  const rootEl = document.getElementById("teachingRoot");
  if (!T || !A || !R || !LIB || !rootEl) return;
  const VERSION = (self.LAB_RELEASE && self.LAB_RELEASE.version) || "dev";
  const now = () => new Date().toISOString();
  const str = T.str;

  /* ---------- small DOM helpers ---------- */
  let uidN = 0;
  const uid = (p) => (p || "tm") + "-" + (++uidN);
  const PROPS = ["value", "checked", "selected", "indeterminate"];
  function h(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach((k) => {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "text") n.textContent = v;
      else if (k === "class") n.className = v;
      else if (k === "on") Object.keys(v).forEach((ev) => n.addEventListener(ev, v[ev]));
      else if (PROPS.indexOf(k) !== -1) n[k] = v;
      else n.setAttribute(k, v === true ? "" : v);
    });
    add(n, kids);
    return n;
  }
  function add(n, kids) {
    (Array.isArray(kids) ? kids : [kids]).forEach((c) => {
      if (Array.isArray(c)) { add(n, c); return; }
      if (c === null || c === undefined || c === false || c === "") return;
      n.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    });
    return n;
  }
  const btn = (label, fn, cls, attrs) => h("button", Object.assign({ type: "button", class: cls === undefined ? "ghost small-btn" : cls, text: label, on: { click: fn } }, attrs || {}));
  const hint = (t) => h("p", { class: "hint", text: t });
  const notice = (t, cls) => h("p", { class: "notice " + (cls || ""), text: t });
  const keep = (tag, t, cls) => h(tag, { class: "conv-keep " + (cls || ""), text: t });   // student and record text: never translated
  function when(iso) { if (!iso) return "not recorded"; const d = new Date(iso); return isNaN(d) ? str(iso) : d.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); }
  function slug(s) { return str(s || "teaching").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "teaching"; }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many || one + "s"); }
  function announce(msg) { const a = document.getElementById("tmAnnounce"); if (a) { a.textContent = ""; setTimeout(() => { a.textContent = msg; }, 30); } }

  function download(name, text, type) {
    if (APP.download) { APP.download(name, text, type); return; }
    const blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
    const a = h("a", { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function printHtml(doc) {
    const f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
    f.style.cssText = "position:fixed;width:0;height:0;border:0;left:-10px;top:-10px";
    document.body.appendChild(f);
    f.contentDocument.open(); f.contentDocument.write(doc); f.contentDocument.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { announce("Printing is not available here. Use the Word download instead."); } setTimeout(() => f.remove(), 60000); }, 200);
  }
  function pickFiles(accept, multiple) {
    return new Promise((resolve) => {
      const inp = h("input", { type: "file", accept: accept || ".json,application/json", hidden: true });
      if (multiple) inp.multiple = true;
      inp.addEventListener("change", () => { const fs = [...inp.files]; inp.remove(); resolve(fs); });
      document.body.appendChild(inp);
      inp.click();
    });
  }
  function readText(file) {
    if (file.size > T.MAX_FILE) return Promise.reject(new Error("too_large"));
    return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => reject(r.error); r.readAsText(file); });
  }
  const FAIL = { format: "This file is not a Teaching Mode file of the expected kind.", newer: "This file was made by a newer version of the Lab. Update the Lab to open it.", not_json: "This file could not be read as JSON.", too_large: "This file is too large.", unreadable: "This file could not be read." };

  /* ---------- storage: a separate database ---------- */
  const store = (function () {
    let dbp = null, useLocal = false;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise((resolve, reject) => {
        let req;
        try { req = indexedDB.open("spl-teaching", 1); } catch (e) { reject(e); return; }
        req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains("workspaces")) db.createObjectStore("workspaces", { keyPath: "id" }); };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        req.onblocked = () => reject(new Error("blocked"));
      }).catch((e) => { useLocal = true; throw e; });
      return dbp;
    }
    const LKEY = (id) => "spl.teaching.ws." + id;
    function getLocal(id) { try { return JSON.parse(localStorage.getItem(LKEY(id)) || "null"); } catch (e) { return null; } }
    function get(id) {
      return open().then((db) => new Promise((resolve, reject) => {
        const r = db.transaction(["workspaces"], "readonly").objectStore("workspaces").get(id);
        r.onsuccess = () => resolve(r.result || null); r.onerror = () => reject(r.error);
      })).catch(() => { useLocal = true; return getLocal(id); });
    }
    // Writes only if nobody else saved in the meantime: a different revision means another tab or window changed it.
    function put(id, data, expectRev) {
      const rec = { id: id, rev: expectRev + 1, savedAt: now(), data: data };
      if (useLocal) {
        const cur = getLocal(id);
        if (cur && cur.rev !== expectRev) return Promise.reject({ conflict: true });
        try { localStorage.setItem(LKEY(id), JSON.stringify(rec)); return Promise.resolve(rec.rev); } catch (e) { return Promise.reject({ quota: true }); }
      }
      return open().then((db) => new Promise((resolve, reject) => {
        const t = db.transaction(["workspaces"], "readwrite"), os = t.objectStore("workspaces");
        let failed = null;
        const g = os.get(id);
        g.onsuccess = () => {
          const cur = g.result;
          if (cur && cur.rev !== expectRev) { failed = { conflict: true }; t.abort(); return; }
          os.put(rec);
        };
        t.oncomplete = () => resolve(rec.rev);
        t.onabort = () => reject(failed || (t.error && /quota/i.test(t.error.name + t.error.message) ? { quota: true } : { error: t.error }));
        t.onerror = () => { /* reported by onabort */ };
      }));
    }
    function remove(id) {
      if (useLocal) { try { localStorage.removeItem(LKEY(id)); } catch (e) { /* ignore */ } return Promise.resolve(); }
      return open().then((db) => new Promise((resolve, reject) => { const t = db.transaction(["workspaces"], "readwrite"); t.objectStore("workspaces").delete(id); t.oncomplete = resolve; t.onerror = () => reject(t.error); }));
    }
    return { get, put, remove, local: () => useLocal };
  })();

  /* ---------- state ---------- */
  const S = { kind: "genuine", ws: null, rev: 0, dirty: false, conflict: false, quota: false, recovery: null, ready: false,
    group: "overview", sub: "home", activityId: "", studentId: "", claimId: "", present: null, editing: "" };
  const UIKEY = "spl.teaching.ui";
  function rememberUi() { try { sessionStorage.setItem(UIKEY, JSON.stringify({ kind: S.kind, group: S.group, sub: S.sub, activityId: S.activityId, studentId: S.studentId, claimId: S.claimId })); } catch (e) { /* ignore */ } }
  function recallUi() { try { return JSON.parse(sessionStorage.getItem(UIKEY) || "{}") || {}; } catch (e) { return {}; } }
  const ws = () => S.ws;
  const instructor = () => S.ws.settings.perspective === "instructor";

  let saveTimer = null;
  function touch() {
    S.dirty = true;
    setStatus("Unsaved changes…");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 600);
  }
  function save() {
    clearTimeout(saveTimer);
    if (!S.dirty || S.conflict || !S.ws) return Promise.resolve();
    S.ws.updatedAt = now();
    const snapshot = JSON.parse(JSON.stringify(S.ws));
    return store.put(S.kind, snapshot, S.rev).then((rev) => {
      S.rev = rev; S.ws.rev = rev; S.dirty = false; S.quota = false;
      setStatus("Saved " + new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }));
      try { localStorage.removeItem("spl.teaching.recovery." + S.kind); } catch (e) { /* ignore */ }
      quotaCheck();
    }, (e) => {
      if (e && e.conflict) { S.conflict = true; setStatus("Not saved: changed elsewhere"); renderBanner(); }
      else if (e && e.quota) { S.quota = true; setStatus("Not saved: storage is full"); renderBanner(); }
      else { setStatus("Not saved"); }
    });
  }
  function setStatus(t) { const s = document.getElementById("tmSave"); if (s) s.textContent = t; }
  // If the page is closed during the short delay before saving, the work is kept for recovery on the next visit.
  function keepForRecovery() {
    if (!S.dirty || !S.ws) return;
    try { localStorage.setItem("spl.teaching.recovery." + S.kind, JSON.stringify({ at: now(), rev: S.rev, data: S.ws })); } catch (e) { /* too large: the last saved state remains */ }
  }
  window.addEventListener("pagehide", () => { keepForRecovery(); save(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { keepForRecovery(); save(); } });

  let quotaWarn = "";
  function quotaCheck() {
    if (!navigator.storage || !navigator.storage.estimate) return;
    navigator.storage.estimate().then((e) => {
      const frac = e.quota ? e.usage / e.quota : 0;
      const msg = frac > 0.8 ? "This browser's storage for the Lab is " + Math.round(frac * 100) + "% full. Back up your teaching workspace and remove records you no longer need." : "";
      if (msg !== quotaWarn) { quotaWarn = msg; renderBanner(); }
    }).catch(() => { /* estimate not available */ });
  }

  function loadKind(kind) {
    return store.get(kind).then((rec) => {
      let w = null, rev = 0;
      if (rec && rec.data) { const n = T.normaliseWorkspace(rec.data); if (n.ok) { w = n.workspace; rev = rec.rev || 0; } }
      // a demonstration saved by version 1.11.0 is renamed in place, keeping any changes made to it
      if (w && kind === "demo" && window.LAB_TEACHING_LEGACY) { const m = window.LAB_TEACHING_LEGACY.migrateDemo(w, now()); if (m.migrated) { w = m.workspace; S.migratedDemo = true; } }
      if (!w && kind === "demo") { w = LIB.buildDemonstration(T, A, P, VERSION); }
      if (!w) w = T.emptyWorkspace("genuine");
      S.kind = kind; S.ws = w; S.rev = rev; S.dirty = !rec; S.conflict = false;
      S.recovery = null;
      try {
        const r = JSON.parse(localStorage.getItem("spl.teaching.recovery." + kind) || "null");
        if (r && r.data && (!rec || r.at > (rec.savedAt || ""))) S.recovery = r;
        else if (r) localStorage.removeItem("spl.teaching.recovery." + kind);
      } catch (e) { /* ignore */ }
      if (S.migratedDemo) { S.migratedDemo = false; S.dirty = true; }
      if (S.dirty) return save();
    });
  }
  function switchKind(kind) {
    return save().then(() => loadKind(kind)).then(() => {
      S.activityId = ""; S.studentId = ""; S.claimId = "";
      pickDefaults(); renderAll(true);
      announce(kind === "demo" ? "Opened the Teaching Demonstration workspace." : "Opened your teaching workspace.");
    });
  }
  function pickDefaults() {
    const w = S.ws;
    if (!T.findActivity(w, S.activityId)) { const a = w.activities.filter((x) => x.status !== "archived")[0] || w.activities[0]; S.activityId = a ? a.id : ""; }
    if (instructor()) { if (!w.students.some((s) => s.id === S.studentId)) { const a = T.findActivity(w, S.activityId); const s = w.students.filter((x) => !a || !a.courseId || x.courseId === a.courseId)[0]; S.studentId = s ? s.id : ""; } }
    else S.studentId = "self";
  }

  /* ---------- navigation ---------- */
  // The instructor's areas follow the assessment process: evidence (Student Work, Claim Analysis), the test of it
  // (Independent Claim Defence), then judgement (Assessment and Feedback). Reports, resources and data are secondary.
  const INSTRUCTOR_GROUPS = [
    { id: "overview", label: "Overview", subs: [["home", "Overview"], ["class", "Class overview"]] },
    { id: "activities", label: "Activities", subs: [["designer", "Activity designer"]] },
    { id: "work", label: "Student Work", subs: [["baseline", "Independent baseline"], ["authorship", "Prompt authorship"], ["interaction", "Research interaction"], ["language", "Linguistic annotation"]] },
    { id: "claims", label: "Claim Analysis", subs: [["claims", "Claim analysis"]] },
    { id: "defence", label: "Independent Claim Defence", subs: [["defence", "Independent Claim Defence"]] },
    { id: "assess", label: "Assessment and Feedback", subs: [["feedback", "Assessment and feedback"], ["transfer", "Transfer assessment"]] },
    { id: "reports", label: "Reports", secondary: true, subs: [["reports", "Reports"]] },
    { id: "resources", label: "Resources", secondary: true, subs: [["resources", "Teaching activities"], ["demonstration", "Teaching Demonstration"]] },
    { id: "data", label: "Data and backup", secondary: true, subs: [["data", "Data and backup"], ["research", "Research configuration"]] }
  ];
  // A student's areas follow the student's tasks, in the order they are done.
  const STUDENT_GROUPS = [
    { id: "activities", label: "My activities", subs: [["designer", "My activities"], ["home", "How this works"], ["resources", "Teaching activities"]] },
    { id: "baseline", label: "My baseline", subs: [["baseline", "Independent baseline"]] },
    { id: "interaction", label: "My research interaction", subs: [["authorship", "Prompt authorship"], ["interaction", "Research interaction"], ["language", "Linguistic annotation"]] },
    { id: "claims", label: "My claims", subs: [["claims", "My claims"]] },
    { id: "defence", label: "Claim defence", subs: [["defence", "Claim defence"], ["transfer", "Transfer exercise"]] },
    { id: "feedback", label: "Feedback", subs: [["feedback", "Feedback"]] },
    { id: "data", label: "Data and backup", secondary: true, subs: [["data", "Data and backup"]] }
  ];
  // areas renamed since version 1.11.0, so that saved links and bookmarks still arrive where they meant to
  const OLD_SUBS = (window.LAB_TEACHING_LEGACY && window.LAB_TEACHING_LEGACY.AREAS) || {};
  function groups() { return instructor() ? INSTRUCTOR_GROUPS : STUDENT_GROUPS; }
  function subsOf(g) { return g.subs; }
  function groupOfSub(sub) { return groups().filter((g) => g.subs.some((x) => x[0] === sub))[0] || null; }

  let nav = null, navFor = "";
  function buildNav() {
    const who = instructor() ? "instructor" : "student";
    if (nav && navFor === who) return;
    const inner = document.querySelector(".site-header .header-inner");
    if (nav) nav.remove();
    navFor = who;
    const GROUPS = groups();
    nav = h("nav", { class: "tabs tm-nav", role: "tablist", "aria-label": "Teaching Mode sections", "aria-orientation": "vertical" });
    GROUPS.forEach((g, i) => {
      const b = h("button", { type: "button", role: "tab", id: "ttab-" + g.id, "aria-controls": "tmPanel", "aria-selected": "false", tabIndex: -1, class: g.secondary ? "tm-secondary" + (i && !GROUPS[i - 1].secondary ? " tm-secondary-first" : "") : "" });
      b.addEventListener("click", () => go(g.id));
      b.addEventListener("keydown", (e) => {
        const k = e.key;
        if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].indexOf(k) === -1) return;
        e.preventDefault();
        const n = k === "Home" ? 0 : k === "End" ? GROUPS.length - 1 : (i + (k === "ArrowRight" || k === "ArrowDown" ? 1 : GROUPS.length - 1)) % GROUPS.length;
        go(GROUPS[n].id); document.getElementById("ttab-" + GROUPS[n].id).focus();
      });
      nav.appendChild(b);
    });
    inner.appendChild(nav);
  }
  function renderNav() {
    groups().forEach((g) => {
      const b = document.getElementById("ttab-" + g.id);
      if (!b) return;
      b.textContent = g.label;
      const on = g.id === S.group;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
  }
  function go(group, sub, opts) {
    const GROUPS = groups();
    if (sub && OLD_SUBS[sub]) sub = OLD_SUBS[sub];
    // an area is found by its own name first, so links of earlier versions, and links between perspectives, still work
    const bySub = sub ? groupOfSub(sub) : null;
    const g = bySub || GROUPS.filter((x) => x.id === group)[0] || GROUPS[0];
    const subs = subsOf(g);
    S.group = g.id;
    S.sub = sub && subs.some((s) => s[0] === sub) ? sub : (S.group === group && subs.some((s) => s[0] === S.sub) ? S.sub : subs[0][0]);
    if (!subs.some((s) => s[0] === S.sub)) S.sub = subs[0][0];
    try { history.replaceState(null, "", "#teach-" + S.group + "-" + S.sub); } catch (e) { /* ignore */ }
    rememberUi();
    renderAll(!(opts && opts.keepFocus));
  }
  function route(h0) {
    const m = /^teach(?:-([a-z]+))?(?:-([a-z]+))?/.exec(str(h0).replace("#", ""));
    if (!m) return;
    go(m[1] || S.group, m[2] || "", { keepFocus: true });
  }

  /* ---------- the shell ---------- */
  function renderAll(focusPanel) {
    if (!S.ws) return;
    buildNav(); renderNav();
    rootEl.textContent = "";
    const g = groups().filter((x) => x.id === S.group)[0] || groups()[0];
    const persp = h("div", { class: "tm-persp", role: "group", "aria-label": "Workspace perspective" },
      h("span", { class: "tm-label", text: "View as" }),
      ["instructor", "student"].map((p) => h("button", { type: "button", class: "tm-seg", "aria-pressed": S.ws.settings.perspective === p ? "true" : "false", text: p === "instructor" ? "Instructor" : "Student",
        on: { click: () => { if (S.ws.settings.perspective === p) return; S.ws.settings.perspective = p; touch(); pickDefaults(); go(S.group, S.sub); announce((p === "instructor" ? "Instructor" : "Student") + " workspace."); } } })));
    const wsSel = h("select", { id: "tmKind", "aria-label": "Teaching workspace", on: { change: (e) => switchKind(e.target.value) } },
      h("option", { value: "genuine", text: "My teaching workspace", selected: S.kind === "genuine" }), h("option", { value: "demo", text: "Teaching Demonstration", selected: S.kind === "demo" }));
    add(rootEl, h("div", { class: "tm-shell" },
      h("div", { class: "tm-bar" },
        h("div", { class: "tm-bar-l" }, h("p", { class: "tm-mode-name" }, h("span", { class: "tm-badge", text: "Teaching Mode" }), " ", h("label", { for: "tmKind", class: "vh", text: "Teaching workspace" }), wsSel), persp),
        h("p", { class: "tm-save", id: "tmSave", role: "status", text: S.dirty ? "Unsaved changes…" : "Saved" })),
      h("p", { class: "tm-persp-note" }, instructor()
        ? "Instructor view. “View as” is a local view on this device, not a login and not access control: anyone using this browser can switch. Student-facing exports never contain instructor notes or assessment guidance."
        : "Student view. This is a local view on this device, not a login. Your work stays in this browser until you export it for your instructor."),
      h("div", { id: "tmBanner" }),
      subsOf(g).length > 1 ? subNav(g) : null,
      h("section", { class: "tm-panel", id: "tmPanel", role: "tabpanel", "aria-labelledby": "ttab-" + S.group, tabindex: "-1" }),
      h("div", { class: "vh", id: "tmAnnounce", "aria-live": "polite" })));
    renderBanner();
    renderPanel();
    if (focusPanel) { const hd = document.querySelector("#tmPanel h2"); if (hd) { hd.setAttribute("tabindex", "-1"); hd.focus({ preventScroll: false }); } }
  }
  function subNav(g) {
    const subs = subsOf(g);
    const list = h("div", { class: "tm-subnav", role: "tablist", "aria-label": g.label + " areas" });
    subs.forEach((s, i) => {
      const on = s[0] === S.sub;
      const b = h("button", { type: "button", role: "tab", id: "tsub-" + s[0], "aria-selected": on ? "true" : "false", tabIndex: on ? 0 : -1, text: s[1], "aria-controls": "tmPanel" });
      b.addEventListener("click", () => go(g.id, s[0]));
      b.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const n = subs[(i + (e.key === "ArrowRight" ? 1 : subs.length - 1)) % subs.length];
        go(g.id, n[0]); const nb = document.getElementById("tsub-" + n[0]); if (nb) nb.focus();
      });
      list.appendChild(b);
    });
    return list;
  }
  function renderBanner() {
    const b = document.getElementById("tmBanner");
    if (!b) return;
    b.textContent = "";
    if (S.kind === "demo") add(b, h("div", { class: "notice tm-demo" }, h("strong", { text: "Teaching Demonstration workspace. " }),
      "All students and AI responses here are fictional, constructed for teaching. Changes here never affect genuine teaching or research records. ",
      btn("Present", () => present(0)), " ", btn("Return to my teaching workspace", () => switchKind("genuine"))));
    if (S.conflict) add(b, h("div", { class: "notice warn", role: "alert" }, "This workspace was changed in another tab or window, so your latest changes were not saved over it. ",
      btn("Download my version as a backup file", () => download("teaching-workspace-unsaved-" + now().slice(0, 10) + ".json", JSON.stringify(T.backupFile(S.ws, VERSION), null, 2), "application/json")), " ",
      btn("Reload the saved version", () => { S.conflict = false; S.dirty = false; loadKind(S.kind).then(() => renderAll(true)); })));
    if (S.quota) add(b, h("p", { class: "notice warn", role: "alert", text: "This browser's storage is full, so recent teaching work was NOT saved. Download a backup under Data and backup, then remove records you no longer need." }));
    if (quotaWarn && !S.quota) add(b, h("p", { class: "notice warn", text: quotaWarn }));
    if (S.recovery) add(b, h("div", { class: "notice warn", role: "alert" }, "Unsaved teaching work from " + when(S.recovery.at) + " was kept when the page closed. ",
      btn("Restore it", () => { const n = T.normaliseWorkspace(S.recovery.data); if (n.ok) { S.ws = n.workspace; S.recovery = null; touch(); renderAll(true); announce("Unsaved work restored."); } }), " ",
      btn("Discard it", () => { S.recovery = null; try { localStorage.removeItem("spl.teaching.recovery." + S.kind); } catch (e) { /* ignore */ } renderBanner(); })));
    if (store.local()) add(b, h("p", { class: "notice", text: "This browser's database is not available, so Teaching Mode is using the smaller ordinary browser storage. Back up regularly." }));
  }
  function panelHead(title, intro) { return [h("h2", { text: title }), intro ? h("p", { class: "tm-intro", text: intro }) : null]; }

  const VIEWS = {};
  function renderPanel() {
    const p = document.getElementById("tmPanel");
    p.textContent = "";
    const v = VIEWS[S.sub];
    try { add(p, v ? v() : h("p", { text: "This area is not available." })); }
    catch (e) { S.lastError = String(e && e.stack || e); add(p, notice("This area could not be shown. Your records are unchanged. Try another area, or reload the page.", "warn")); }
  }
  function refresh() { const y = window.scrollY; const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.f : ""; renderPanel(); renderNav(); window.scrollTo(0, y); if (f) { const n = document.querySelector('#tmPanel [data-f="' + f + '"]'); if (n) n.focus({ preventScroll: true }); } }

  /* ---------- form controls bound to records ---------- */
  function field(label, get, set, o) {
    o = o || {};
    const id = uid("f");
    const tag = o.multiline ? "textarea" : "input";
    const inp = h(tag, { id: id, class: (o.mono ? "tm-mono " : "") + (o.cls || ""), rows: o.multiline ? (o.rows || 3) : null, type: o.multiline ? null : (o.type || "text"), placeholder: o.placeholder || null,
      readonly: o.readonly || null, "data-f": o.f || null, lang: o.lang || null, spellcheck: o.mono ? "false" : null, "aria-describedby": o.hint ? id + "-h" : null, maxlength: o.max || null, min: o.min, max: o.maxv });
    inp.value = get() == null ? "" : String(get());
    if (!o.readonly) inp.addEventListener("input", () => { set(o.type === "number" ? (parseInt(inp.value, 10) || 0) : inp.value); touch(); if (o.after) o.after(inp.value); });
    return h("div", { class: "tm-field" + (o.wide ? " tm-wide" : "") }, h("label", { for: id, text: label }), inp, o.hint ? h("p", { class: "hint", id: id + "-h", text: o.hint }) : null);
  }
  function choose(label, options, get, set, o) {
    o = o || {};
    const id = uid("s");
    const sel = h("select", { id: id, "data-f": o.f || null, "aria-describedby": o.hint ? id + "-h" : null },
      options.map((x) => h("option", { value: x[0], text: x[1], selected: String(get()) === String(x[0]) })));
    sel.addEventListener("change", () => { set(sel.value); touch(); if (o.rerender) refresh(); if (o.after) o.after(sel.value); });
    return h("div", { class: "tm-field" }, h("label", { for: id, text: label }), sel, o.hint ? h("p", { class: "hint", id: id + "-h", text: o.hint }) : null);
  }
  function check(label, get, set, o) {
    o = o || {};
    const id = uid("c");
    const c = h("input", { type: "checkbox", id: id, checked: !!get(), "data-f": o.f || null, "aria-describedby": o.hint ? id + "-h" : null });
    c.addEventListener("change", () => { set(c.checked); touch(); if (o.rerender) refresh(); });
    return h("div", { class: "tm-check" }, c, h("label", { for: id, text: label }), o.hint ? h("p", { class: "hint", id: id + "-h", text: o.hint }) : null);
  }
  function radios(legend, options, get, set, o) {
    o = o || {};
    const name = uid("r");
    return h("fieldset", { class: "tm-radios" }, h("legend", { text: legend }), options.map((x) => {
      const id = uid("ro");
      const r = h("input", { type: "radio", name: name, id: id, value: x[0], checked: String(get()) === String(x[0]), "aria-describedby": x[2] ? id + "-h" : null });
      r.addEventListener("change", () => { if (r.checked) { set(x[0]); touch(); if (o.rerender) refresh(); } });
      return h("div", { class: "tm-radio" }, r, h("label", { for: id, text: x[1] }), x[2] ? h("p", { class: "hint", id: id + "-h", text: x[2] }) : null);
    }));
  }
  // Open and closed sections stay as the user left them when an area is redrawn.
  const opened = new Map();
  function disclosure(title, body, open, cls) {
    const key = S.sub + "|" + String(title).replace(/\s*\(\d+\)/g, "");
    const was = opened.has(key) ? opened.get(key) : !!open;
    const d = h("details", { class: "tm-details " + (cls || ""), open: was || null }, h("summary", {}, title));
    d.addEventListener("toggle", () => opened.set(key, d.open));
    add(d, body);
    return d;
  }
  function table(head, rows, caption, cls) {
    return h("div", { class: "table-wrap tm-table-wrap", tabindex: "0", role: "region", "aria-label": (caption || "Table") + ": scroll sideways if needed" },
      h("table", { class: "tm-table " + (cls || "") }, caption ? h("caption", { text: caption }) : null,
        h("thead", {}, h("tr", {}, head.map((x) => h("th", { scope: "col" }, x)))),
        h("tbody", {}, rows.map((r) => h("tr", {}, r.map((c, i) => i === 0 ? h("th", { scope: "row" }, c) : h("td", {}, c)))))));
  }
  function levelOptions(numericOn) {
    return [["", "No judgement"]].concat(A.LEVELS.map((l) => [String(l.id), (numericOn ? l.id + " · " : "") + l.label])).concat([["na", "Not assessed"]]);
  }

  /* ---------- context: which activity and student ---------- */
  function act() { return T.findActivity(S.ws, S.activityId); }
  function rubricOf(a) { return (a && a.rubric) || A.defaultRubric(); }
  function studentOf(id) { return S.ws.students.filter((s) => s.id === id)[0] || null; }
  function wbFor(aid, sid) { return S.ws.workbooks.filter((w) => w.activityId === aid && w.studentId === sid)[0] || null; }
  function currentWb(create) {
    const a = act();
    if (!a) return null;
    const sid = instructor() ? S.studentId : "self";
    if (!sid) return null;
    let wb = wbFor(a.id, sid);
    if (!wb && create) { wb = T.blankWorkbook(a.id, sid); wb.activityVersion = a.version; S.ws.workbooks.push(wb); touch(); }
    return wb;
  }
  function contextBar(needStudent) {
    const w = S.ws, a = act();
    const acts = w.activities.filter((x) => x.status !== "archived" || x.id === S.activityId);
    if (!acts.length) return h("div", { class: "tm-context" }, notice(instructor() ? "No activity yet. Create one in Activities, or add a teaching resource from Overview." : "No activity yet. Open the activity package your instructor gave you, in My activities.", "warn"),
      btn(instructor() ? "Go to the activity designer" : "Go to My activities", () => go("activities")));
    const aSel = choose("Activity", acts.map((x) => [x.id, x.title || "Untitled activity"]), () => S.activityId, (v) => { S.activityId = v; S.claimId = ""; pickDefaults(); rememberUi(); }, { rerender: true });
    const bits = [aSel];
    if (instructor() && needStudent !== false) {
      const studs = w.students.filter((s) => !a || !a.courseId || s.courseId === a.courseId);
      if (!studs.length) bits.push(h("div", { class: "tm-field" }, h("p", { class: "hint", text: "No students are on the roster for this activity's course." }), btn("Add students in Class overview", () => go("overview", "class"))));
      else bits.push(choose("Student", studs.map((s) => [s.id, T.displayName(w, s) + (s.illustrative ? " (fictional)" : "")]), () => S.studentId, (v) => { S.studentId = v; S.claimId = ""; rememberUi(); }, { rerender: true }));
    }
    return h("div", { class: "tm-context", role: "group", "aria-label": "Activity and student" }, bits);
  }
  function needWorkbook(content) {
    const a = act();
    if (!a) return contextBar();
    const wb = currentWb(false);
    if (!wb) {
      if (instructor() && !S.studentId) return [contextBar()];
      return [contextBar(), h("div", { class: "tm-empty" },
        h("p", { text: instructor() ? "No work is recorded for this student in this activity yet." : "You have not started this activity yet." }),
        instructor() ? hint("Import the student's submission file in Class overview, or start a workbook here to record work done in class.") : null,
        btn(instructor() ? "Start a workbook for this student" : "Start the activity", () => { currentWb(true); refresh(); announce("Workbook started."); }, ""))];
    }
    return [contextBar(), content(wb, a)];
  }

  /* ========== OVERVIEW ========== */
  VIEWS.home = function () {
    const w = S.ws;
    if (!instructor()) return [
      panelHead("How this works", "Your instructor uses Teaching Mode to understand how you reason, not only what you or an AI system produced."),
      h("ol", { class: "tm-steps" },
        h("li", {}, h("strong", { text: "Open your activity. " }), "In My activities, open the activity package file from your instructor. It stays in this browser."),
        h("li", {}, h("strong", { text: "Record your starting point. " }), "Answer the independent baseline before using AI, if your activity includes one. Once submitted, your original answer is kept unchanged."),
        h("li", {}, h("strong", { text: "Document your inquiry. " }), "Say honestly how each prompt was produced. Using AI as your activity allows is expected; declaring it is not penalised. Add your research conversation."),
        h("li", {}, h("strong", { text: "Explain your claims. " }), "In My claims, explain why you accepted, rejected or qualified a claim, in your own words."),
        h("li", {}, h("strong", { text: "Submit. " }), "Export your submission file and give it to your instructor. Later you may receive defence questions to answer without AI.")),
      notice("Teaching Mode is not an AI detector and does not judge you automatically. Your instructor reads your work and makes every judgement."),
      glossary()
    ];
    const active = w.activities.filter((a) => a.status !== "archived").length;
    return [
      panelHead("Overview", "Teaching Mode is an educational extension of Scholarly Prompt Lab. It connects a student's documented inquiry with AI to an independent assessment of the student's own reasoning, centred on knowledge claims."),
      h("div", { class: "tm-cols" },
        h("div", { class: "tm-col" }, h("h3", { text: "The problem it addresses" }),
          h("p", { text: "A student may submit a sophisticated sequence of prompts without independently possessing the competence those prompts express: an AI system can write the questions a student then asks another AI system. The sophistication of a prompt therefore cannot establish the reasoning ability of its apparent author." }),
          h("p", {}, "Teaching Mode keeps two constructs apart throughout: ", h("strong", { text: "expressed intellectual complexity" }), ", the operations a documented prompt or conversation expresses; and ", h("strong", { text: "demonstrated intellectual competence" }), ", what the student independently shows they can do, in a baseline, a claim defence and a transfer exercise.")),
        h("div", { class: "tm-col" }, h("h3", { text: "What it is not" }),
          h("ul", {}, h("li", { text: "Not an AI-detection, plagiarism-detection or authorship-verification system." }), h("li", { text: "It calculates no probability of AI authorship and never infers authorship from how sophisticated a prompt is." }),
            h("li", { text: "Not a measure of intelligence, and not a scientifically validated instrument: the five-dimensional framework is proposed and has not been empirically validated." }), h("li", { text: "It makes no determination about academic misconduct. Every judgement is the instructor's." })))),
      h("h3", { text: "Start here" }),
      h("div", { class: "tm-actions-grid" },
        actionCard("Create a teaching activity", "Design an activity, choose its elements and export a student package.", () => { go("activities"); setTimeout(newActivity, 0); }),
        actionCard("Use a teaching activity", "Add one of six ready activities to your workspace.", () => go("resources", "resources")),
        actionCard("Open the Teaching Demonstration", "Four fictional students; runs offline. Never touches genuine records.", () => switchKind("demo").then(() => go("resources", "demonstration"))),
        actionCard("Set up a class", "Add a course and a pseudonymous roster, and import submissions.", () => go("overview", "class"))),
      h("h3", { text: "This workspace" }),
      table(["Item", "Number"], [["Activities in use", String(active)], ["Courses", String(w.courses.length)], ["Students", String(w.students.length)], ["Student workbooks", String(w.workbooks.length)], ["Submissions waiting in the inbox", String(w.inbox.length)]], "Summary"),
      h("h3", { text: "The workflow" }),
      h("ol", { class: "tm-steps" },
        h("li", { text: "Design the activity (Activities), and export the student activity package." }),
        h("li", { text: "Students record an independent baseline, declare prompt authorship, and document a research conversation in Research Mode." }),
        h("li", { text: "Import submissions (Overview, Class overview). Follow claims through Claim History (Claim Analysis)." }),
        h("li", { text: "Select claims, generate defence questions, review and approve them, and release them (Independent Claim Defence)." }),
        h("li", { text: "Record responses, assess with the educational rubric, compare sources of evidence, and write feedback (Assessment and Feedback)." }),
        h("li", { text: "Export reports, gradebook records and, if configured, a pseudonymised research dataset (Reports; Data and backup)." })),
      notice("Research Mode is unchanged. Use the mode switch at the top to return to it at any time; teaching work is saved as you type."),
      glossary()
    ];
  };
  function actionCard(title, desc, fn) { return h("button", { type: "button", class: "action-card tm-card", on: { click: fn } }, h("span", { class: "ac-title", text: title }), h("span", { class: "ac-desc", text: desc })); }
  function glossary() {
    const terms = [
      ["Knowledge claim", "A proposition about the sources, developed in the conversation. It is the central unit of analysis in Teaching Mode."],
      ["Expressed complexity", "The intellectual operations expressed in documented prompts and conversation. It describes the record, which may include AI-written prompts."],
      ["Demonstrated competence", "What the student independently shows they can do: in the baseline, the claim defence and the transfer exercise."],
      ["Independent baseline", "The student's initial reasoning, recorded before the designated AI-assisted inquiry, under recorded conditions."],
      ["Claim History", "The Lab's record of how a claim was introduced, challenged, revised and decided in a research conversation."],
      ["Independent Claim Defence", "Instructor-approved questions about selected claims, answered without AI assistance."],
      ["Transfer", "Applying the reasoning used in the inquiry to unfamiliar material."],
      ["Provenance labels", "Student declaration; imported conversational evidence; instructor observation; system-recorded activity; unestablished information. They are never merged."],
      ["Insufficient evidence", "Level 0: the evidence does not allow a judgement. It is not a finding that the competence is absent."]
    ];
    return disclosure("Terms used in Teaching Mode", h("dl", { class: "tm-dl" }, terms.map((t) => [h("dt", { text: t[0] }), h("dd", { text: t[1] })])));
  }

  VIEWS.resources = function () {
    return [
      panelHead("Teaching activities", "Six complete activities. Each uses source excerpts already verified in the Lab's teaching cases and contains illustrative, constructed examples. Adding one makes a copy in your workspace; the original teaching cases SPL-UC-001, SPL-UC-002 and SPL-UC-003 in Research Mode are unchanged."),
      LIB.ACTIVITIES.map((a) => {
        const n = T.normaliseActivity(a);
        return h("article", { class: "card tm-resource", "aria-labelledby": "res-" + a.library },
          h("h3", { id: "res-" + a.library }, h("span", { class: "tm-code", text: a.library }), " ", a.title),
          h("p", { class: "hint", text: a.discipline + " · " + a.level + " · " + a.duration }),
          h("ul", {}, a.objectives.split("\n").map((o) => h("li", { text: o }))),
          h("div", { class: "actions" },
            instructor() ? btn("Add to my activities", () => { const x = T.addActivity(S.ws, Object.assign({}, a, { rubric: A.defaultRubric() })); S.activityId = x.id; touch(); announce("Added “" + a.title + "” to your activities."); go("activities"); }, "") : null,
            btn("Download student package", () => download(slug(a.title) + ".spl-activity.json", JSON.stringify(T.activityPackage(Object.assign(n, { rubric: n.rubric || T.normaliseRubric(A.defaultRubric()) }), VERSION), null, 2), "application/json")),
            instructor() ? btn("Download instructor file", () => download(slug(a.title) + ".spl-activity-instructor.json", JSON.stringify(T.activityFile(n, VERSION), null, 2), "application/json")) : null),
          disclosure("Preview the whole activity", resourcePreview(a)));
      }),
      notice(LIB.ILLUSTRATIVE)
    ];
  };
  function resourcePreview(a) {
    const rows = [["Description", a.description], ["Research question", a.question], ["Student instructions", a.studentInstructions], ["Suggested prompts", a.suggestedPrompts], ["Worked example (illustrative)", a.workedExample]];
    if (instructor()) rows.push(["Instructor instructions", a.instructorInstructions], ["Sample Claim History (illustrative)", a.sampleClaimHistory], ["Independent defence questions", a.sampleDefenceQuestions], ["Assessment guidance", a.assessmentGuidance]);
    rows.push(["Transfer exercise", a.transfer && a.transfer.title ? a.transfer.title + ". " + a.transfer.caseDescription : "None"], ["Limitations", a.limitations]);
    return [h("dl", { class: "tm-dl" }, rows.map((r) => [h("dt", { text: r[0] }), h("dd", {}, keep("span", r[1], "tm-pre-wrap"))])),
      h("h4", { text: "Source materials" }), hint(a.sources.description), keep("pre", a.sources.text, "tm-source"),
      a.caseRecord ? h("div", {}, btn("Show the Claim History of teaching specimen " + a.caseRecord, (e) => showCaseClaims(e.currentTarget, a.caseRecord))) : null];
  }
  function loadCase() {
    if (window.LAB_TEACHING_CASES && window.LAB_TEACHING_CASES["SPL-UC-003"]) return Promise.resolve(window.LAB_TEACHING_CASES["SPL-UC-003"]);
    return new Promise((resolve, reject) => { const s = h("script", { src: "teaching-uc003.js?v=" + VERSION }); s.onload = () => resolve(window.LAB_TEACHING_CASES["SPL-UC-003"]); s.onerror = reject; document.body.appendChild(s); });
  }
  function showCaseClaims(button, id) {
    loadCase().then((c) => {
      const r = c.record, cv = { turns: r.turns, claims: r.claims, decisions: r.decisions };
      const box = h("div", { class: "tm-case" }, h("p", { class: "hint", text: "Teaching specimen " + id + ": a constructed conversation; every AI response was written for instruction." }),
        r.claims.map((cl) => timelineTable(cv, cl)));
      button.replaceWith(box);
    }, () => announce("The teaching specimen could not be loaded."));
  }

  VIEWS.demonstration = function () {
    const inDemo = S.kind === "demo";
    return [
      panelHead("Teaching Demonstration", LIB.DEMONSTRATION_TITLE + ". A guided 45-minute demonstration of Teaching Mode, for a seminar with colleagues or a teaching development session."),
      h("p", { text: "Four fictional students answer the same research question with comparable prompts. Their authorship, baselines, claim defences and transfer answers differ. The demonstration shows that similar prompt sophistication can coexist with different levels of independently demonstrated competence, and why no single comparison establishes anything about an individual student." }),
      table(["Student", "Profile (fictional)"], LIB.STUDENTS.map((s) => ["Student " + s.key, s.summary]), "The four students"),
      h("div", { class: "actions" },
        inDemo ? null : btn("Open the demonstration", () => switchKind("demo").then(() => go("resources", "demonstration")), ""),
        btn("Present", () => (inDemo ? Promise.resolve() : switchKind("demo")).then(() => present(0)), inDemo ? "" : undefined),
        inDemo ? btn("Reset demonstration", resetDemo) : null,
        btn("Download the facilitator guide", () => download("teaching-demonstration-guide.md", LIB.DEMONSTRATION_GUIDE, "text/markdown;charset=utf-8"))),
      h("p", { class: "hint", text: "The demonstration is a separate workspace and runs without any network connection or AI service once the Lab is saved for offline use. Reset restores only the demonstration dataset; your genuine teaching and research records are never touched." }),
      disclosure("Facilitator guide", keep("pre", LIB.DEMONSTRATION_GUIDE, "tm-source"))
    ];
  };
  function resetDemo() {
    if (!confirm("Reset the Teaching Demonstration? Changes made in the demonstration workspace are discarded. Genuine teaching and research records are not affected.")) return;
    const fresh = LIB.buildDemonstration(T, A, P, VERSION);
    const doIt = () => store.put("demo", JSON.parse(JSON.stringify(fresh)), S.kind === "demo" ? S.rev : 0).catch((e) => {
      if (e && e.conflict) return store.get("demo").then((rec) => store.put("demo", JSON.parse(JSON.stringify(fresh)), rec ? rec.rev : 0));
      throw e;
    });
    clearTimeout(saveTimer);
    if (S.kind === "demo") S.dirty = false;
    doIt().then((rev) => { if (S.kind === "demo") { S.ws = fresh; S.rev = rev; S.conflict = false; } S.activityId = ""; pickDefaults(); renderAll(true); announce("The demonstration was reset."); },
      () => announce("The demonstration could not be reset."));
  }

  /* ---------- the presentation view ---------- */
  const STAGES = ["The problem", "Four prompts", "One claim, four conversations", "Independent claim defence", "The comparison", "Transfer", "Limits and discussion"];
  function present(n) {
    if (S.kind !== "demo") return;
    S.present = n;
    const old = document.getElementById("tmPresent");
    if (old) old.remove();
    const a = S.ws.activities.filter((x) => x.library === "DEMONSTRATION")[0] || S.ws.activities[0];
    const wbs = S.ws.students.map((s) => wbFor(a.id, s.id)).filter(Boolean);
    const stage = h("div", { class: "tm-stage" });
    const nameOf = (wb) => (studentOf(wb.studentId) || {}).pseudonym;
    if (n === 0) add(stage, [h("p", { class: "tm-kicker", text: "Scholarly Prompt Lab · Teaching Demonstration" }), h("h2", { text: LIB.DEMONSTRATION_TITLE }),
      h("p", { class: "tm-big", text: "A prompt can be written by an AI system. Its sophistication cannot establish what its apparent author understands." }),
      h("p", {}, h("strong", { text: "Research question. " }), keep("span", a.question)), h("p", { class: "hint", text: "All four students and every AI response are fictional, constructed for teaching." })]);
    if (n === 1) add(stage, [h("h2", { text: "Four comparable prompts" }), h("div", { class: "tm-four" }, wbs.map((wb) => h("div", { class: "tm-four-card" }, h("h3", { text: nameOf(wb) }),
      keep("p", wb.prompts[0].finalText, "tm-prompt"), h("p", { class: "tm-tag", text: "Declared: " + T.authorshipLabel(wb.prompts[0].authorship.category) }))))]);
    if (n === 2) add(stage, [h("h2", { text: "One claim, four conversations" }), h("p", { class: "hint", text: "CL-001: who made each change?" }),
      h("div", { class: "tm-four" }, wbs.map((wb) => h("div", { class: "tm-four-card" }, h("h3", { text: nameOf(wb) }),
        h("ol", { class: "tm-tl-mini" }, A.claimTimeline(wb.conversation.snapshot, wb.conversation.snapshot.claims[0], P ? P.CLAIM_EVENTS : {}).map((r) =>
          h("li", { class: r.aiInitiated ? "tm-flag" : "" }, h("strong", { text: r.turn + " " }), r.label + " · " + r.actor, r.aiInitiated ? h("span", { class: "tm-flag-note", text: " ⚑ AI revision with no student challenge before it" }) : null))))))]);
    if (n === 3) {
      const pick = [wbs[1], wbs[2]].filter(Boolean);
      add(stage, [h("h2", { text: "Independent claim defence" }), h("p", { class: "hint", text: "Questions are built only from the documented claim, turns and decisions, and are released only after the instructor approves them." }),
        h("div", { class: "tm-two" }, pick.map((wb) => h("div", { class: "tm-four-card" }, h("h3", { text: nameOf(wb) }),
          wb.defence.questions.filter((q) => q.status === "approved").slice(0, 3).map((q) => h("div", { class: "tm-qa" }, keep("p", q.text, "tm-q"), keep("p", (wb.defence.responses[q.id] || {}).text || "", "tm-a"))))))]);
    }
    if (n === 4) add(stage, [h("h2", { text: "Expressed complexity and demonstrated competence" }), h("p", { class: "hint", text: "Critical engagement, as judged by the facilitator (illustrative)." }),
      table(["Student"].concat(A.SOURCES.map((s) => s.short)), wbs.map((wb) => { const r = A.comparison(wb, rubricOf(a), false).find((x) => x.dimension === "critical_engagement"); return [nameOf(wb)].concat(A.SOURCES.map((s) => r.cells[s.id].label)); }), "Critical engagement", "tm-big-table"),
      h("p", { class: "tm-big", text: "Student B: advanced expressed complexity; developing independent defence. Student D: an instructor-provided prompt; advanced independent reasoning." })]);
    if (n === 5) add(stage, [h("h2", { text: "Transfer to unfamiliar material" }), keep("pre", a.transfer.material, "tm-source"), h("div", { class: "tm-four" }, wbs.map((wb) => h("div", { class: "tm-four-card" }, h("h3", { text: nameOf(wb) }), keep("p", wb.transfer.response, "tm-a"))))]);
    if (n === 6) add(stage, [h("h2", { text: "What the comparison cannot establish" }), h("ul", { class: "tm-big-list" }, A.ALTERNATIVES.map((t) => h("li", { text: t }))), h("p", { class: "tm-big", text: "Every judgement remains the instructor's, open to review and revision." })]);
    const box = h("div", { class: "tm-present", id: "tmPresent", role: "dialog", "aria-modal": "true", "aria-label": "Presentation view: " + STAGES[n] },
      h("div", { class: "tm-present-bar" }, h("span", { class: "tm-label", text: "Stage " + (n + 1) + " of " + STAGES.length + ": " + STAGES[n] }),
        h("span", {}, btn("Previous", () => present(Math.max(0, n - 1)), "ghost small-btn", { disabled: n === 0 || null, "aria-keyshortcuts": "ArrowLeft" }), " ",
          btn("Next", () => present(Math.min(STAGES.length - 1, n + 1)), "small-btn", { disabled: n === STAGES.length - 1 || null, "aria-keyshortcuts": "ArrowRight" }), " ",
          btn("Close presentation", closePresent, "ghost small-btn", { "aria-keyshortcuts": "Escape" }))), stage);
    box.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" && n < STAGES.length - 1) { e.preventDefault(); present(n + 1); }
      else if (e.key === "ArrowLeft" && n > 0) { e.preventDefault(); present(n - 1); }
      else if (e.key === "Escape") { e.preventDefault(); closePresent(); }
      else if (e.key === "Tab") { const f = [...box.querySelectorAll("button:not([disabled])")]; if (!f.length) return; const first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    });
    document.body.appendChild(box);
    document.body.classList.add("tm-presenting");
    const focusBtn = box.querySelector(n === STAGES.length - 1 ? 'button:not([disabled])' : ".tm-present-bar button.small-btn:not(.ghost)") || box.querySelector("button");
    focusBtn.focus();
  }
  function closePresent() { const b = document.getElementById("tmPresent"); if (b) b.remove(); document.body.classList.remove("tm-presenting"); S.present = null; const p = document.querySelector("#tmPanel h2"); if (p) p.focus(); }

  /* ========== ACTIVITIES ========== */
  function newActivity() {
    const a = T.addActivity(S.ws, { title: "Untitled activity", rubric: A.defaultRubric(), components: { baseline: true, conversation: true, claimHistory: true, defence: true } });
    S.activityId = a.id; S.editing = a.id; touch(); refresh();
    const t = document.querySelector('#tmPanel [data-f="act-title"]'); if (t) { t.focus(); t.select(); }
    announce("New activity created.");
    window.LAB_USAGE && window.LAB_USAGE("teaching-activity-created");
  }
  // A file made from the demonstration of version 1.11.0 is read under the demonstration's present names.
  function parseFile(t) {
    const p = T.parseJsonFile(t);
    if (p.ok && window.LAB_TEACHING_LEGACY) { const u = window.LAB_TEACHING_LEGACY.upgradeFile(p.value); if (u.upgraded) p.value = u.file; }
    // a record from the SPL Research Companion is read as the Research Session Record it carries
    if (p.ok && P && P.unwrapCompanion) { const cw = P.unwrapCompanion(p.value); if (cw && cw.error) return { ok: false, reason: "companion", message: cw.error };
      if (cw && cw.records.length > 1) return { ok: false, reason: "companion", message: "This file holds " + cw.records.length + " conversations. For a teaching activity, export one session from the Research Companion." };
      if (cw) p.value = cw.record; }
    return p;
  }
  VIEWS.designer = function () {
    if (!instructor()) return myActivities();
    const w = S.ws;
    const showArch = !!S.showArchived;
    const list = w.activities.filter((a) => showArch ? a.status === "archived" : a.status !== "archived");
    const out = [panelHead("Activity designer", "Create, edit, duplicate, archive, export and import teaching activities. Choose only the elements that fit your teaching objectives."),
      h("div", { class: "actions" }, btn("New activity", newActivity, ""), btn("Import an activity file", importActivityFile), btn(showArch ? "Show activities in use" : "Show archived activities", () => { S.showArchived = !showArch; refresh(); })),
      list.length ? table(["Activity", "Course", "Version", "Status", "Actions"], list.map((a) => [a.title || "Untitled activity", [a.courseCode, a.courseTitle].filter(Boolean).join(" · ") || "—", String(a.version) + (w.drafts[a.id] ? " (unsaved edits)" : ""), a.status + (a.illustrative ? " · illustrative" : ""),
        h("span", { class: "tm-row-actions" }, btn("Edit", () => { S.activityId = a.id; S.editing = a.id; refresh(); const t = document.querySelector('#tmPanel [data-f="act-title"]'); if (t) t.focus(); }, undefined, { "aria-label": "Edit " + a.title }),
          btn("Duplicate", () => { const d = T.duplicateActivity(w, a.id); touch(); S.activityId = d.id; refresh(); announce("Duplicated as “" + d.title + "”."); }, undefined, { "aria-label": "Duplicate " + a.title }),
          btn(a.status === "archived" ? "Restore" : "Archive", () => { T.setArchived(w, a.id, a.status !== "archived"); touch(); refresh(); announce(a.status === "archived" ? "Archived." : "Restored."); }, undefined, { "aria-label": (a.status === "archived" ? "Restore " : "Archive ") + a.title }),
          btn("Student package", () => exportPackage(a), undefined, { "aria-label": "Student package: download for " + a.title }),
          btn("Instructor file", () => download(slug(a.title) + ".spl-activity-instructor.json", JSON.stringify(T.activityFile(a, VERSION), null, 2), "application/json"), undefined, { "aria-label": "Instructor file: download for " + a.title }),
          btn("Delete", () => { const n = w.workbooks.filter((x) => x.activityId === a.id).length; if (!confirm("Delete the activity “" + a.title + "”" + (n ? " and " + plural(n, "student workbook") : "") + "? This cannot be undone. Download a backup first if you may need it.")) return; T.removeActivity(w, a.id); delete w.drafts[a.id]; if (S.editing === a.id) S.editing = ""; touch(); pickDefaults(); refresh(); announce("Deleted."); }, "ghost small-btn tm-danger", { "aria-label": "Delete " + a.title }))]), "Activities")
        : h("p", { class: "muted", text: showArch ? "No archived activities." : "No activities yet." })];
    const ed = T.findActivity(w, S.editing);
    if (ed) out.push(activityEditor(ed));
    return out;
  };
  function exportPackage(a) {
    try { download(slug(a.title) + ".spl-activity.json", JSON.stringify(T.activityPackage(a, VERSION), null, 2), "application/json"); announce("Student activity package downloaded. It contains no instructor notes, assessment guidance or answers."); }
    catch (e) { announce("The package was not created: " + e.message); }
  }
  function importActivityFile() {
    pickFiles(".json,application/json").then((fs) => { if (!fs.length) return; return readText(fs[0]).then((t) => {
      const p = parseFile(t); if (!p.ok) { announce(p.message || FAIL[p.reason]); return; }
      const r = T.importActivity(S.ws, p.value);
      if (!r.ok) { announce(FAIL[r.reason] || FAIL.format); return; }
      touch(); S.activityId = r.activity.id; refresh();
      announce(r.duplicate ? "That activity is already in your workspace." : r.keptBeside ? "Imported as a separate copy: an activity with the same identifier was kept unchanged." : "Activity imported.");
    }); }).catch((e) => announce(FAIL[e && e.message] || FAIL.unreadable));
  }
  function activityEditor(a0) {
    const w = S.ws;
    const d = w.drafts[a0.id] || (w.drafts[a0.id] = T.normaliseActivity(JSON.parse(JSON.stringify(a0))));
    if (!d.rubric) d.rubric = T.normaliseRubric(A.defaultRubric());
    const changed = T.canonical(Object.assign({}, d, { history: [], version: 0, updatedAt: "" })) !== T.canonical(Object.assign({}, a0, { history: [], version: 0, updatedAt: "" }));
    const tf = (label, k, o) => field(label, () => d[k], (v) => { d[k] = v; }, Object.assign({ f: "act-" + k }, o || {}));
    const courses = [["", "No course"]].concat(w.courses.map((c) => [c.id, [c.code, c.title, c.term].filter(Boolean).join(" · ")]));
    const comps = T.COMPONENTS.map((c) => check(c.label, () => d.components[c.id], (v) => { d.components[c.id] = v; }, { hint: c.help, rerender: true }));
    const box = h("section", { class: "card tm-editor", "aria-labelledby": "edTitle" },
      h("h3", { id: "edTitle", text: "Editing: " + (a0.title || "Untitled activity") }),
      h("p", { class: "hint", text: "Identifier " + a0.id + " · version " + a0.version + ". Edits are kept as you type; Save makes a new version, and earlier versions stay in the history." }),
      disclosure("1. Basics", [tf("Activity title", "title", { f: "act-title" }), choose("Course", courses, () => d.courseId, (v) => { d.courseId = v; const c = w.courses.filter((x) => x.id === v)[0]; if (c) { d.courseCode = c.code; d.courseTitle = c.title; } }, { rerender: true, hint: "Add courses in Class overview." }),
        h("div", { class: "tm-grid2" }, tf("Course code", "courseCode", { placeholder: "e.g. HIST 210" }), tf("Course title", "courseTitle"), tf("Instructor name", "instructor"), tf("Academic discipline", "discipline"), tf("Academic level", "level"), tf("Activity duration", "duration"), tf("Assessment weighting", "weighting"))], true),
      disclosure("2. Learning design", [tf("Learning objectives (one per line)", "objectives", { multiline: true, rows: 4 }), tf("Assignment description", "description", { multiline: true, rows: 4 }), tf("Research question", "question", { multiline: true, rows: 2 }),
        tf("Key concepts (separated by semicolons)", "keyConcepts", { hint: "Used to propose conceptual questions in the claim defence when a concept appears in a claim." }), tf("Student instructions", "studentInstructions", { multiline: true, rows: 4 }),
        tf("Suggested prompts", "suggestedPrompts", { multiline: true, rows: 3, mono: true }), tf("Worked example", "workedExample", { multiline: true, rows: 3, hint: "Shown to students. Label any constructed material as illustrative." }), tf("Submission instructions", "submission", { multiline: true, rows: 2 })]),
      disclosure("3. Source materials", [tf("Description of the sources", "sources_desc_dummy", { readonly: true, cls: "vh" }).querySelector("input") ? null : null,
        field("Description of the sources", () => d.sources.description, (v) => { d.sources.description = v; }, { multiline: true, rows: 2 }),
        field("Source text", () => d.sources.text, (v) => { d.sources.text = v; }, { multiline: true, rows: 8, mono: true, hint: "Label documents [DOC-01: title] and passages P1:, P2: … so that claims can be linked to passages. Unicode and diacritics are kept exactly." }),
        APP.readState ? btn("Copy the sources of the open research project", () => { const s = APP.readState(); if (!s.sourceText.trim()) { announce("The open research project has no source text."); return; } if (d.sources.text.trim() && !confirm("Replace this activity's source text with the open research project's sources? The research project is not changed.")) return; d.sources.text = s.sourceText; d.sources.description = s.sourceDesc || d.sources.description; touch(); refresh(); announce("Sources copied. The research project was not changed."); }) : null]),
      disclosure("4. AI assistance and accessibility", [tf("Permitted AI assistance", "aiPermitted", { multiline: true, rows: 2 }), tf("Prohibited AI assistance", "aiProhibited", { multiline: true, rows: 2 }), tf("Permitted accessibility support", "accessibility", { multiline: true, rows: 2 })]),
      disclosure("5. Elements of the activity", [hint("Select only the elements appropriate to your teaching objectives."), h("div", { class: "tm-checks" }, comps)], true),
      d.components.baseline ? disclosure("6. Independent baseline", baselineEditor(d)) : null,
      disclosure("7. Assessment", [tf("Assessment criteria", "criteria", { multiline: true, rows: 3 }), tf("Independent assessment requirements", "independentRequirements", { multiline: true, rows: 2 }), tf("Reflection requirements", "reflectionRequirements", { multiline: true, rows: 2 }), rubricEditor(d)]),
      d.components.defence ? disclosure("8. Independent claim defence", [h("fieldset", { class: "tm-radios" }, h("legend", { text: "Formats offered" }), Object.keys(T.DEFENCE_FORMATS).map((k) => check(T.DEFENCE_FORMATS[k], () => d.defence.formats.indexOf(k) !== -1, (v) => { d.defence.formats = d.defence.formats.filter((x) => x !== k).concat(v ? [k] : []); }))),
        field("Instructions to students", () => d.defence.instructions, (v) => { d.defence.instructions = v; }, { multiline: true, rows: 2 })]) : null,
      d.components.transfer ? disclosure("9. Transfer exercise", transferEditor(d)) : null,
      disclosure("10. Instructor material (never in student packages)", [tf("Instructor instructions", "instructorInstructions", { multiline: true, rows: 3 }), tf("Instructor notes", "instructorNotes", { multiline: true, rows: 3 }),
        tf("Sample Claim History", "sampleClaimHistory", { multiline: true, rows: 2 }), tf("Sample defence questions", "sampleDefenceQuestions", { multiline: true, rows: 3 }), tf("Assessment guidance", "assessmentGuidance", { multiline: true, rows: 3 }), tf("Limitations", "limitations", { multiline: true, rows: 2 })]),
      disclosure("Version history", a0.history.length ? table(["Version", "Saved", "Note"], a0.history.slice().reverse().map((x) => [String(x.version), when(x.at), x.note])) : hint("No earlier versions.")),
      h("div", { class: "actions tm-sticky-actions" },
        (function () { const id = uid("vn"); return h("span", { class: "tm-inline" }, h("label", { for: id, class: "vh", text: "Note for this version" }), h("input", { id: id, type: "text", placeholder: "Note for this version (optional)", class: "tm-version-note" })); })(),
        btn("Save as a new version", (e) => {
          const note = e.currentTarget.parentElement.querySelector(".tm-version-note").value;
          const r = T.updateActivity(w, a0.id, d, note);
          delete w.drafts[a0.id]; touch();
          announce(r.changed ? "Saved as version " + r.activity.version + "." : "No changes to save.");
          refresh();
        }, ""),
        btn("Discard unsaved edits", () => { if (!confirm("Discard the unsaved edits to this activity?")) return; delete w.drafts[a0.id]; touch(); refresh(); announce("Edits discarded."); }),
        btn("Close the editor", () => { S.editing = ""; refresh(); }),
        h("span", { class: "hint", role: "status", text: changed ? "Unsaved edits (kept in this browser)." : "No unsaved edits." })));
    return box;
  }
  function baselineEditor(d) {
    const b = d.baseline;
    return [field("Instructions", () => b.instructions, (v) => { b.instructions = v; }, { multiline: true, rows: 2 }),
      h("div", { class: "tm-grid2" }, field("Time limit (minutes, 0 for none)", () => b.timeLimitMinutes, (v) => { b.timeLimitMinutes = Math.max(0, Math.min(600, v)); }, { type: "number", min: "0" }),
        field("Word limit (0 for none)", () => b.wordLimit, (v) => { b.wordLimit = Math.max(0, Math.min(20000, v)); }, { type: "number", min: "0" })),
      h("h4", { text: "Questions" }),
      b.questions.length ? null : hint("No questions yet."),
      b.questions.map((q, i) => h("div", { class: "tm-qedit" },
        choose("Question " + (i + 1) + " type", T.BASELINE_TYPES.map((t) => [t.id, t.label]), () => q.type, (v) => { q.type = v; }),
        field("Question " + (i + 1) + " wording", () => q.text, (v) => { q.text = v; }, { multiline: true, rows: 2 }),
        h("div", { class: "tm-row-actions" }, i > 0 ? btn("Move up", () => { b.questions.splice(i - 1, 0, b.questions.splice(i, 1)[0]); touch(); refresh(); }) : null,
          btn("Remove", () => { b.questions.splice(i, 1); touch(); refresh(); }, "ghost small-btn tm-danger")))),
      btn("Add a question", () => { b.questions.push({ id: T.nextCode(b.questions, "BQ", 2), type: "short", text: "", wordLimit: 0 }); touch(); refresh(); })];
  }
  function transferEditor(d) {
    const t = d.transfer;
    return [field("Title", () => t.title, (v) => { t.title = v; }), field("Case description", () => t.caseDescription, (v) => { t.caseDescription = v; }, { multiline: true, rows: 3 }),
      field("Unfamiliar material", () => t.material, (v) => { t.material = v; }, { multiline: true, rows: 6, mono: true, hint: "Released to students only with the defence questions." }),
      field("Intellectual operation examined", () => t.operation, (v) => { t.operation = v; }, { multiline: true, rows: 2 }),
      h("h4", { text: "Evaluation criteria" }),
      t.criteria.map((c, i) => h("div", { class: "tm-inline-row" }, field("Criterion " + (i + 1), () => c.text, (v) => { c.text = v; }), btn("Remove", () => { t.criteria.splice(i, 1); touch(); refresh(); }, "ghost small-btn tm-danger"))),
      btn("Add a criterion", () => { t.criteria.push({ id: "TC-" + (t.criteria.length + 1) + "-" + Date.now().toString(36).slice(-3), text: "" }); touch(); refresh(); }),
      field("Instructor notes on the transfer exercise", () => t.instructorNotes, (v) => { t.instructorNotes = v; }, { multiline: true, rows: 2 })];
  }
  function rubricEditor(d) {
    const r = d.rubric;
    return disclosure("Educational rubric: " + r.name, [
      hint("The rubric evaluates evidence about student learning. It is separate from the six research evaluation criteria in Research Interaction, which evaluate research outputs, and the two are never combined."),
      check("Allow numerical levels (0–4) in reports", () => r.useScores, (v) => { r.useScores = v; }, { hint: "Off by default. Levels are ordinal: no averages or composites are calculated either way." }),
      r.dimensions.map((dm, i) => disclosure((dm.enabled ? "" : "(not used) ") + dm.name, [
        check("Use this dimension", () => dm.enabled, (v) => { dm.enabled = v; }),
        field("Name", () => dm.name, (v) => { dm.name = v; }), field("Definition", () => dm.definition, (v) => { dm.definition = v; }, { multiline: true, rows: 2 }),
        ["1", "2", "3", "4"].map((k) => field("Descriptor for " + A.levelLabel(parseInt(k, 10), true), () => dm.descriptors[k], (v) => { dm.descriptors[k] = v; }, { multiline: true, rows: 2 })),
        field("Weight (for your own records; no composite score is calculated)", () => dm.weight, (v) => { dm.weight = Math.max(0, Math.min(100, v)); }, { type: "number", min: "0" }),
        field("Evidence requirements", () => dm.evidenceRequirements, (v) => { dm.evidenceRequirements = v; }, { multiline: true, rows: 2 }),
        field("Instructor notes", () => dm.instructorNotes, (v) => { dm.instructorNotes = v; }, { multiline: true, rows: 2 }),
        disclosure("Guiding questions, indicators, examples and counterexamples", h("dl", { class: "tm-dl" }, [["Guiding questions", dm.questions], ["Observable indicators", dm.indicators], ["Examples", dm.examples], ["Counterexamples", dm.counterexamples]].map((x) => [h("dt", { text: x[0] }), h("dd", {}, h("ul", {}, x[1].map((y) => h("li", { text: y }))))]))),
        h("div", { class: "tm-row-actions" }, btn("Remove this dimension", () => { if (confirm("Remove the dimension “" + dm.name + "” from this activity's rubric?")) { r.dimensions.splice(i, 1); touch(); refresh(); } }, "ghost small-btn tm-danger"))])),
      h("div", { class: "actions" }, btn("Add a dimension", () => { r.dimensions.push(T.normaliseRubric({ dimensions: [{ id: "custom_" + (r.dimensions.length + 1), name: "New dimension" }] }).dimensions[0]); touch(); refresh(); }),
        btn("Restore the default five dimensions", () => { if (confirm("Replace this activity's rubric with the default five dimensions?")) { d.rubric = T.normaliseRubric(A.defaultRubric()); touch(); refresh(); } }))
    ]);
  }

  function myActivities() {
    const w = S.ws;
    return [panelHead("My activities", "Open the activity package your instructor gave you. It is kept in this browser, with your work."),
      h("div", { class: "actions" }, btn("Open an activity package", () => pickFiles(".json,application/json").then((fs) => { if (!fs.length) return; return readText(fs[0]).then((t) => {
        const p = parseFile(t); if (!p.ok) { announce(p.message || FAIL[p.reason]); return; }
        if (T.kindOf(p.value) === "activity") { if (!confirm("This is an instructor file, which may contain assessment guidance. Open it anyway? Ask your instructor for the student package if you are a student.")) return; }
        const r = T.openPackageAsStudent(w, p.value);
        if (!r.ok) { announce(FAIL[r.reason] || FAIL.format); return; }
        S.activityId = r.activity.id; S.studentId = "self"; touch(); refresh(); announce(r.duplicate ? "You already have this activity." : "Activity opened.");
      }); }).catch(() => announce(FAIL.unreadable)), "")),
      w.activities.length ? w.activities.map((a) => h("article", { class: "card" }, h("h3", { text: a.title || "Untitled activity" }),
        h("p", { class: "hint", text: [a.courseCode, a.courseTitle, a.instructor].filter(Boolean).join(" · ") }),
        h("dl", { class: "tm-dl" }, [["Learning objectives", a.objectives], ["Assignment", a.description], ["Research question", a.question], ["Instructions", a.studentInstructions], ["Permitted AI assistance", a.aiPermitted], ["Prohibited AI assistance", a.aiProhibited], ["Accessibility support", a.accessibility],
          ["Assessment criteria", a.criteria], ["Independent work", a.independentRequirements], ["Reflection", a.reflectionRequirements], ["Submission", a.submission], ["Worked example", a.workedExample]].filter((x) => str(x[1]).trim()).map((x) => [h("dt", { text: x[0] }), h("dd", {}, keep("span", x[1], "tm-pre-wrap"))])),
        a.sources.text ? disclosure("Source materials", [hint(a.sources.description), keep("pre", a.sources.text, "tm-source")]) : null,
        h("div", { class: "actions" }, btn("Work on this activity", () => { S.activityId = a.id; S.studentId = "self"; currentWb(true); rememberUi(); go("work", T.findActivity(w, a.id).components.baseline ? "baseline" : "authorship"); }, ""),
          btn("Export my submission", () => exportSubmission(a, "workbook"))))) : h("p", { class: "muted", text: "No activities yet." })];
  }
  function exportSubmission(a, part) {
    const wb = wbFor(a.id, "self");
    if (!wb) { announce("Start the activity first."); return; }
    const ident = prompt("Your student identifier, exactly as your instructor gave it (for example S-014). Your name is not needed.", S.ws.settings.studentIdentifier || "");
    if (ident === null) return;
    if (!ident.trim()) { announce("An identifier is needed so that your instructor can match the file."); return; }
    S.ws.settings.studentIdentifier = ident.trim(); touch();
    try {
      const f = T.submissionFile(wb, a, { pseudonym: ident.trim(), name: "" }, part, VERSION);
      download(slug(a.title) + "-" + slug(ident) + (part === "defence" ? "-defence" : "") + ".spl-submission.json", JSON.stringify(f, null, 2), "application/json");
      announce("Submission file downloaded. Give it to your instructor.");
    } catch (e) { announce("The submission was not created: " + e.message); }
  }

  /* ========== STUDENT WORK ========== */
  VIEWS.baseline = function () {
    return [panelHead("Independent baseline", "The student's initial reasoning before the designated AI-assisted inquiry. After submission the original is preserved as a separate snapshot; any amendment is a documented revision."),
      needWorkbook((wb, a) => {
        if (!a.components.baseline) return notice("This activity has no independent baseline. The instructor can add one in the activity designer.");
        const b = wb.baseline, qs = a.baseline.questions;
        const allowed = T.timeAllowed(a, wb);
        const orig = T.baselineOriginal(wb);
        const out = [];
        if (a.baseline.instructions) out.push(keep("p", a.baseline.instructions, "tm-instructions"));
        out.push(h("p", { class: "hint" }, (allowed ? "Time allowed: " + allowed + " minutes" + (b.accommodation.extraTimeMinutes ? " (including " + b.accommodation.extraTimeMinutes + " additional minutes)" : "") + ". The Lab shows the time; it does not stop anyone writing. " : "No time limit. ") +
          (a.baseline.wordLimit ? "Word limit: " + a.baseline.wordLimit + "." : "")));
        if (!qs.length) out.push(notice("The activity has no baseline questions yet.", "warn"));
        if (b.open && qs.length) {
          if (!b.startedAt && !instructor()) out.push(btn("Start the baseline", () => { b.startedAt = now(); touch(); refresh(); startTimer(); }, ""));
          if (b.startedAt && allowed) out.push(h("p", { class: "tm-timer", id: "tmTimer", role: "timer", "aria-live": "off" }));
          const draft = b.draft.answers;
          qs.forEach((q, i) => {
            const id = uid("bq");
            const ta = h("textarea", { id: id, rows: 6, "data-f": "bq-" + q.id, "aria-describedby": id + "-c", lang: "" });
            ta.value = draft[q.id] || "";
            const counter = h("p", { class: "hint", id: id + "-c", "aria-live": "polite" });
            const upd = () => { const n = T.words(ta.value); const lim = q.wordLimit || a.baseline.wordLimit; counter.textContent = n + " words" + (lim ? " of " + lim + (n > lim ? ": over the limit" : "") : ""); };
            upd();
            ta.addEventListener("input", () => { const ans = Object.assign({}, b.draft.answers); ans[q.id] = ta.value; T.saveBaselineDraft(wb, ans); touch(); upd(); });
            out.push(h("div", { class: "tm-field" }, h("label", { for: id }, (i + 1) + ". " + q.text, h("span", { class: "muted", text: " (" + ((T.BASELINE_TYPES.filter((t) => t.id === q.type)[0] || {}).label || "") + ")" })), ta, counter));
          });
          let reason = null;
          if (orig) { const rid = uid("rr"); reason = h("input", { id: rid, type: "text" }); out.push(h("div", { class: "tm-field" }, h("label", { for: rid, text: "Reason for this revision (required)" }), reason)); }
          out.push(h("div", { class: "actions" }, btn(orig ? "Submit the revision" : "Submit the baseline", () => {
            if (!confirm(orig ? "Submit this revision? The original submission stays unchanged, and the revision is recorded with its reason and time." : "Submit your baseline? The original is then kept as a snapshot that cannot be changed. Any later change needs the instructor to reopen the exercise and is recorded as a revision.")) return;
            const r = T.submitBaseline(wb, b.draft.answers, { reason: reason ? reason.value : "", by: instructor() ? "instructor" : "student" });
            if (!r.ok) { announce(r.reason === "empty" ? "Write at least one answer before submitting." : r.reason === "reason" ? "Give a reason for the revision." : "Not submitted."); return; }
            touch(); refresh(); announce("Submitted at " + when(r.submission.at) + ".");
          }, ""), h("span", { class: "hint", text: b.draft.savedAt ? "Draft saved " + when(b.draft.savedAt) + "." : "Your draft is saved as you type." })));
        }
        if (orig) {
          out.push(h("h3", { text: "Original submission" }), h("p", { class: "hint", text: "Submitted " + when(orig.at) + " · " + orig.words + " words · preserved unchanged." }),
            h("dl", { class: "tm-dl" }, qs.map((q) => [h("dt", { text: q.text }), h("dd", {}, keep("span", orig.answers[q.id] || "(no answer)", "tm-pre-wrap"))])));
          wb.baseline.submissions.filter((s) => s.kind === "revision").forEach((s) => {
            out.push(disclosure("Revision " + (s.n - 1) + " · " + when(s.at) + " · reason: " + (s.reason || "not given"), qs.map((q) => [h("h4", { text: q.text }), diffView(orig.answers[q.id] || "", s.answers[q.id] || "")])));
          });
          if (wb.baseline.reopened.length) out.push(hint("Reopened by the instructor: " + wb.baseline.reopened.map((r) => when(r.at) + " (" + r.reason + ")").join("; ") + "."));
        }
        if (!b.open && !instructor()) out.push(hint("Your baseline is submitted. If something went wrong, ask your instructor to reopen it."));
        out.push(h("h3", { text: "Conditions of completion" }));
        if (instructor()) {
          out.push(radios("Completion conditions (instructor declaration)", Object.keys(T.CONDITIONS).map((k) => [k, T.CONDITIONS[k]]), () => b.conditions.mode, (v) => { b.conditions.mode = v; b.conditions.declaredBy = "instructor"; b.conditions.at = now(); }),
            field("Note on the conditions", () => b.conditions.note, (v) => { b.conditions.note = v; b.conditions.declaredBy = "instructor"; }, { multiline: true, rows: 2 }),
            h("h3", { text: "Accommodations" }), h("div", { class: "tm-grid2" }, field("Additional time (minutes)", () => b.accommodation.extraTimeMinutes, (v) => { b.accommodation.extraTimeMinutes = Math.max(0, Math.min(600, v)); }, { type: "number", min: "0" }),
              field("Alternative response format", () => b.accommodation.format, (v) => { b.accommodation.format = v; }, { placeholder: "e.g. oral response, scribe, speech-to-text" })),
            field("Accommodation note", () => b.accommodation.note, (v) => { b.accommodation.note = v; }, { multiline: true, rows: 2 }),
            !b.open ? h("div", { class: "actions" }, btn("Reopen the exercise", () => { const why = prompt("Reason for reopening (recorded with the baseline):", ""); if (why === null) return; const r = T.reopenBaseline(wb, why); if (!r.ok) { announce("A reason is needed."); return; } touch(); refresh(); announce("Reopened. The original submission is kept unchanged."); })) : null);
        } else if (b.conditions.declaredBy !== "instructor") {
          out.push(field("Describe how you completed the baseline (self-reported)", () => b.conditions.note, (v) => { b.conditions.note = v; b.conditions.mode = "self_reported"; b.conditions.declaredBy = "student"; b.conditions.at = now(); }, { multiline: true, rows: 2, hint: "For example: on my own, without AI or notes, in about 15 minutes." }));
        } else out.push(hint("Conditions recorded by your instructor: " + T.CONDITIONS[b.conditions.mode] + "."));
        out.push(notice(R.LIMITS_BASELINE));
        return out;
      })];
  };
  let timerInt = null;
  function startTimer() {
    clearInterval(timerInt);
    timerInt = setInterval(() => {
      const el = document.getElementById("tmTimer"), a = act(), wb = currentWb(false);
      if (!el || !wb || !wb.baseline.startedAt || !wb.baseline.open) { clearInterval(timerInt); return; }
      const mins = Math.floor((Date.now() - new Date(wb.baseline.startedAt).getTime()) / 60000), allowed = T.timeAllowed(a, wb);
      el.textContent = "Started " + when(wb.baseline.startedAt) + " · " + plural(mins, "minute") + " elapsed of " + allowed + (mins > allowed ? ". The time allowed has passed; you may still submit." : ".");
    }, 15000);
    setTimeout(() => { const el = document.getElementById("tmTimer"); if (el && !el.textContent) el.textContent = "Timer started."; }, 50);
  }
  function diffView(a, b) {
    const d = A.diff(a, b);
    return h("p", { class: "tm-diff conv-keep" }, d.map((x) => x.op === "same" ? x.text : h(x.op === "del" ? "del" : "ins", { text: x.text })), h("span", { class: "vh", text: " (Struck-through words were removed; underlined words were added.)" }));
  }

  VIEWS.authorship = function () {
    return [panelHead("Prompt authorship and provenance", "Document how each prompt was produced, stage by stage. Declarations, imported evidence and instructor observations keep separate labels. The Lab never infers authorship from linguistic sophistication and calculates no authorship probability; incomplete provenance is not a finding about the student."),
      needWorkbook((wb) => {
        const out = [h("div", { class: "actions" }, btn("Add a prompt", () => { const p = T.addPrompt(wb, { authorship: { category: "unestablished" } }); touch(); refresh(); announce(p.id + " added."); }, ""),
          wb.conversation ? btn("Add the student's prompts from the conversation", () => {
            const turns = wb.conversation.snapshot.turns.filter((t) => t.role === "researcher" && t.kind !== "administrative");
            let n = 0;
            turns.forEach((t) => { if (!wb.prompts.some((p) => p.turnRef === t.turn_id)) { T.addPrompt(wb, { turnRef: t.turn_id, finalText: t.text, label: "Turn " + t.turn_id }); n++; } });
            touch(); refresh(); announce(n ? plural(n, "prompt") + " added from the conversation, each marked “authorship unestablished” until declared." : "Every prompt in the conversation is already listed.");
          }) : null)];
        if (!wb.prompts.length) out.push(h("p", { class: "muted", text: "No prompts documented yet." }));
        wb.prompts.forEach((p) => out.push(promptCard(wb, p)));
        return out;
      })];
  };
  function promptCard(wb, p) {
    const turns = wb.conversation ? wb.conversation.snapshot.turns.filter((t) => t.role === "researcher") : [];
    const lin = A.lineage(p);
    return h("section", { class: "card tm-prompt-card", "aria-labelledby": "pc-" + p.id },
      h("h3", { id: "pc-" + p.id }, p.id + (p.label ? ": " + p.label : ""), h("span", { class: "tm-tag", text: T.authorshipLabel(p.authorship.category) })),
      field("Label", () => p.label, (v) => { p.label = v; }),
      field("Final submitted prompt", () => p.finalText, (v) => { p.finalText = v; }, { multiline: true, rows: 3, mono: true }),
      turns.length ? choose("Turn in the conversation", [["", "Not linked"]].concat(turns.map((t) => [t.turn_id, t.turn_id + ": " + str(t.text).slice(0, 60)])), () => p.turnRef, (v) => { p.turnRef = v; }) : null,
      radios("Authorship" + (instructor() ? " (as declared)" : ""), T.AUTHORSHIP.map((x) => [x.id, x.label, x.help]), () => p.authorship.category, (v) => { p.authorship.category = v; p.authorship.declaredBy = instructor() ? "instructor" : "student"; p.authorship.declaredAt = now(); }, { rerender: true }),
      p.authorship.category === "other" ? field("Describe how it was produced", () => p.authorship.otherText, (v) => { p.authorship.otherText = v; }) : null,
      instructor() && p.authorship.declaredBy === "instructor" ? hint("This category was recorded in the instructor workspace and is labelled as an instructor observation, not a student declaration.") : null,
      disclosure("Documentation of the prompt", [
        field("Original intellectual intention", () => p.intention, (v) => { p.intention = v; }, { multiline: true, rows: 2 }),
        field("Initial wording, where available", () => p.initialWording, (v) => { p.initialWording = v; }, { multiline: true, rows: 2, mono: true }),
        field("AI-generated wording", () => p.aiWording, (v) => { p.aiWording = v; }, { multiline: true, rows: 2, mono: true }),
        field("Subsequent modifications", () => p.modifications, (v) => { p.modifications = v; }, { multiline: true, rows: 2 }),
        field("Reason for using AI assistance", () => p.reason, (v) => { p.reason = v; }, { multiline: true, rows: 2 }),
        field("Source of an adapted prompt", () => p.adaptedFrom, (v) => { p.adaptedFrom = v; }),
        field("AI system used, where known", () => p.aiSystem, (v) => { p.aiSystem = v; }),
        choose("Copied from another conversation?", [["unknown", "Not stated"], ["yes", "Yes"], ["no", "No"]], () => p.copied, (v) => { p.copied = v; }),
        choose("Agreement with the resulting prompt", Object.keys(T.AGREEMENT).map((k) => [k, T.AGREEMENT[k]]), () => p.agrees, (v) => { p.agrees = v; }),
        field("Elements retained", () => p.retained, (v) => { p.retained = v; }, { multiline: true, rows: 2 }),
        field("Elements rejected", () => p.rejected, (v) => { p.rejected = v; }, { multiline: true, rows: 2 })], !p.intention && !p.reason),
      disclosure("Stages of development (" + p.stages.length + ")", [
        hint("For example: student idea → AI-generated draft → student revision → final submitted prompt."),
        p.stages.map((s, i) => h("div", { class: "tm-stage-edit" },
          h("div", { class: "tm-grid2" }, choose("Stage " + (i + 1), Object.keys(T.STAGE_KINDS).map((k) => [k, T.STAGE_KINDS[k]]), () => s.kind, (v) => { s.kind = v; }),
            choose("Provenance", Object.keys(T.PROVENANCE).filter((k) => k !== "system_recorded").map((k) => [k, T.PROVENANCE[k]]), () => s.provenance, (v) => { s.provenance = v; })),
          field("Text of stage " + (i + 1), () => s.text, (v) => { s.text = v; }, { multiline: true, rows: 2, mono: true }),
          h("div", { class: "tm-row-actions" }, i > 0 ? btn("Move up", () => { p.stages.splice(i - 1, 0, p.stages.splice(i, 1)[0]); touch(); refresh(); }) : null, btn("Remove stage", () => { p.stages.splice(i, 1); touch(); refresh(); }, "ghost small-btn tm-danger")))),
        btn("Add a stage", () => { p.stages.push({ id: "ST-" + (p.stages.length + 1), kind: p.stages.length ? "student_revision" : "student_idea", text: "", at: now(), provenance: instructor() ? "instructor_observation" : "student_declaration", aiSystem: "", note: "" }); touch(); refresh(); })], p.stages.length > 0),
      disclosure("Prompt lineage", lin.length ? h("ol", { class: "tm-lineage" }, lin.map((x) => h("li", {}, h("p", { class: "tm-lin-head" }, h("strong", { text: T.STAGE_KINDS[x.stage.kind] }), " · " + (T.PROVENANCE[x.stage.provenance] || "")),
        x.diff ? h("p", { class: "tm-diff conv-keep" }, x.diff.map((d) => d.op === "same" ? d.text : h(d.op === "del" ? "del" : "ins", { text: d.text }))) : keep("p", x.stage.text, "tm-mono-text")))) : hint("Add stages or a final prompt to see the lineage."), lin.length > 1),
      table(["Provenance", "Statement"], T.provenanceOf(p, wb).map((x) => [x.label, x.what]), "Provenance of this prompt"),
      instructor() ? field("Instructor observation (instructor only)", () => p.instructorObservation, (v) => { p.instructorObservation = v; }, { multiline: true, rows: 2, hint: "Never included in student-facing exports." }) : null,
      h("div", { class: "tm-row-actions" }, btn("Remove this prompt", () => { if (confirm("Remove " + p.id + " and its documentation?")) { wb.prompts = wb.prompts.filter((x) => x !== p); touch(); refresh(); } }, "ghost small-btn tm-danger")));
  }

  VIEWS.interaction = function () {
    return [panelHead("Research interaction", "The research itself is done with the Lab's existing research functions: Research Design, the Sensitivity Study, research conversations, Claim History and source verification. Teaching Mode keeps a copy of the conversation with its identifiers and never changes a research project."),
      needWorkbook((wb, a) => {
        const out = [];
        out.push(h("h3", { text: "Research functions for this activity" }),
          h("ul", { class: "tm-checklist" }, ["sensitivity", "conversation", "claimHistory", "sourceEvaluation"].map((k) => h("li", {}, (a.components[k] ? "✓ " : "– ") + T.COMPONENTS.filter((c) => c.id === k)[0].label + (a.components[k] ? "" : " (not part of this activity)")))),
          h("div", { class: "actions" },
            window.LAB_PROJECTS && window.LAB_PROJECTS.startProject ? btn("Create a research project for this activity", () => createProjectForActivity(a), "") : null,
            instructor() && window.LAB_PROJECTS && window.LAB_PROJECTS.make ? btn("Make a teaching copy of an existing research project", (e) => projectCopyChooser(e.currentTarget, a)) : null,
            a.components.sensitivity ? btn("Open the Sensitivity study in Research Mode", () => openResearchTab("tab-study")) : null,
            btn("Open Build in Research Mode", () => openResearchTab("tab-build"))),
          hint("A research project created here opens in Research Mode with the activity's question and sources. Its name begins “Teaching copy:” so that it is never mistaken for an original research project."));
        out.push(h("h3", { text: "The research conversation" }));
        if (!wb.conversation) out.push(h("p", { class: "muted", text: "No conversation attached yet." }));
        out.push(h("div", { class: "actions" },
          btn("Copy a conversation from the open research project", (e) => convChooser(e.currentTarget, wb), wb.conversation ? undefined : ""),
          btn("Import a Research Session Record file", () => importRecordFile(wb)),
          btn("Paste a transcript", (e) => transcriptForm(e.currentTarget, wb)),
          btn("Use teaching specimen SPL-UC-003", () => loadCase().then((c) => attachRecord(wb, c.record, { kind: "library", note: "Teaching specimen SPL-UC-003: a constructed conversation; every AI response was written for instruction." }), () => announce("The teaching specimen could not be loaded.")))));
        if (wb.conversation) out.push(conversationView(wb, a));
        return out;
      })];
  };
  function openResearchTab(id) { window.LAB_TEACHING_MODE.setMode("research").then(() => { const t = document.getElementById(id); if (t) t.click(); }); }
  function createProjectForActivity(a) {
    if (!confirm("Create a new research project for “" + a.title + "” and open it in Research Mode? The project you have open now is kept exactly as it is. The page reloads; your teaching work is saved first.")) return;
    save().then(() => {
      const draft = Object.assign({}, APP.BLANK || {}, { question: a.question, discipline: a.discipline, sourceText: a.sources.text, sourceDesc: a.sources.description, planConv: !!a.components.conversation, planCross: !!a.components.sensitivity, planLog: true });
      S.ws.copies.push({ id: T.newId("CP"), originalProjectId: "", copyProjectId: "(new)", name: "Teaching copy: " + a.title, activityId: a.id, at: now() }); touch();
      return save().then(() => { try { localStorage.setItem("spl.ui.mode", "research"); } catch (e) { /* ignore */ } window.LAB_PROJECTS.startProject("Teaching copy: " + a.title, draft, null); });
    });
  }
  function projectCopyChooser(anchor, a) {
    const P2 = window.LAB_PROJECTS.make(window.LAB_STORE || window.localStorage);
    const list = P2.list();
    const id = uid("pc");
    const sel = h("select", { id: id }, list.map((p) => h("option", { value: p.id, text: p.name + (p.current ? " (open now)" : "") })));
    const box = h("div", { class: "card tm-inline-form" }, h("label", { for: id, text: "Research project to copy" }), sel,
      hint("A copy is made with its research conversations; the original project and its research metadata are not changed."),
      h("div", { class: "actions" }, btn("Make the teaching copy", () => {
        try { if (APP.flush) APP.flush(); } catch (e) { /* ignore */ }
        const src = list.filter((p) => p.id === sel.value)[0];
        const r = P2.duplicate(sel.value);
        if (!r.ok) { announce("The copy could not be made: the browser's storage may be full."); return; }
        P2.rename(r.id, "Teaching copy: " + src.name);
        const done = (withConv) => { S.ws.copies.push({ id: T.newId("CP"), originalProjectId: src.id, copyProjectId: r.id, name: "Teaching copy: " + src.name, activityId: a.id, at: now() }); touch(); box.remove(); announce("Teaching copy “Teaching copy: " + src.name + "” made" + (withConv ? ", with its research conversations." : ". Its research conversations could not be copied.") + " Open it from the Project menu in Research Mode."); };
        if (window.LAB_CONV && window.LAB_CONV.ready) window.LAB_CONV.copyProject(src.id, r.id).then(() => done(true), () => done(false)); else done(false);
      }, ""), btn("Cancel", () => box.remove())));
    anchor.parentElement.after(box); sel.focus();
  }
  function convChooser(anchor, wb) {
    const C = window.LAB_CONV;
    if (!C || !C.ready) { announce("Research conversations are not available in this browser."); return; }
    const list = C.all();
    if (!list.length) { announce("The open research project has no research conversations. Open the project that holds the conversation in Research Mode first."); return; }
    const id = uid("cv");
    const sel = h("select", { id: id }, list.map((c) => h("option", { value: c.id, text: c.title + " · " + c.turns.length + " turns" + (c.sessionId ? " · " + c.sessionId : "") })));
    const box = h("div", { class: "card tm-inline-form" }, h("label", { for: id, text: "Conversation in the open research project" }), sel,
      hint("A copy is kept in the workbook with the conversation's identifiers. The research conversation itself is not changed."),
      h("div", { class: "actions" }, btn("Copy into the workbook", () => {
        const c = list.filter((x) => x.id === sel.value)[0];
        let pid = ""; try { pid = window.LAB_PROJECTS.currentId(); } catch (e) { /* ignore */ }
        attachConv(wb, c, { kind: "project", projectId: pid, conversationId: c.id, sessionId: c.sessionId });
        box.remove();
      }, ""), btn("Cancel", () => box.remove())));
    anchor.parentElement.after(box); sel.focus();
  }
  function snapshotOf(c) {
    const pick = (t) => ({ turn_id: t.turn_id, position: t.position, role: t.role, kind: t.kind || "substantive", text: str(t.text), parent_id: t.parent_id || null, on_active_path: t.on_active_path !== false,
      classification: Array.isArray(t.classification) ? t.classification.map((x) => ({ category: str(x.category), status: str(x.status) })) : [], text_status: str(t.text_status),
      // where material in the message came from, as declared by the researcher or student (never inferred)
      contentOrigins: window.LAB_PROTOCOL && window.LAB_PROTOCOL.cleanOrigins ? window.LAB_PROTOCOL.cleanOrigins(t.contentOrigins || t.content_origins) : [] });
    return { id: str(c.id), sessionId: str(c.sessionId || c.session_id), title: str(c.title), question: str(c.question || c.research_question), turns: (c.turns || []).map(pick),
      claims: JSON.parse(JSON.stringify(c.claims || [])), decisions: JSON.parse(JSON.stringify(c.decisions || [])), observations: JSON.parse(JSON.stringify(c.observations || [])), notes: str(c.notes), illustrative: !!c.illustrative };
  }
  function attachConv(wb, c, source) {
    if (wb.conversation && !confirm("Replace the conversation copied into this workbook? Claim analysis notes for claims with the same identifiers are kept.")) return;
    const snap = snapshotOf(c);
    wb.conversation = { snapshot: snap, source: Object.assign({ copiedAt: now(), turns: snap.turns.length }, source) };
    touch(); refresh(); announce("Conversation copied: " + plural(snap.turns.length, "turn") + ", " + plural(snap.claims.length, "claim") + ".");
  }
  function attachRecord(wb, r, source) {
    if (!P) { announce("The research session functions are not available."); return; }
    const errs = P.validateRecord(r);
    if (errs.length) { announce("This Research Session Record has problems: " + errs.slice(0, 3).join("; ")); return; }
    const c = { id: r.conversation_id, sessionId: r.session_id, title: r.title, question: r.research_question, turns: r.turns, claims: r.claims, decisions: r.decisions, observations: r.observations, notes: source.note || r.notes };
    attachConv(wb, c, Object.assign({ conversationId: r.conversation_id, sessionId: r.session_id }, source));
  }
  function importRecordFile(wb) {
    pickFiles(".json,application/json").then((fs) => { if (!fs.length) return; return readText(fs[0]).then((t) => {
      const p = parseFile(t); if (!p.ok) { announce(p.message || FAIL[p.reason]); return; }
      if (T.kindOf(p.value) !== "researchRecord") { announce("This is not a Research Session Record. Export one from Research Interaction → Research conversation → Export."); return; }
      attachRecord(wb, p.value, { kind: "record_file", fileName: fs[0].name });
    }); }).catch(() => announce(FAIL.unreadable));
  }
  function transcriptForm(anchor, wb) {
    const id = uid("tr");
    const ta = h("textarea", { id: id, rows: 8, class: "tm-mono" });
    const box = h("div", { class: "card tm-inline-form" }, h("label", { for: id, text: "Paste the conversation, with speaker labels (for example “You said:” and “ChatGPT said:”)" }), ta,
      h("div", { class: "actions" }, btn("Read the transcript", () => {
        if (!P) return;
        const r = P.parseTranscript(ta.value);
        if (!r || !r.turns || !r.turns.length) { announce("No turns were recognised. Check that each message starts with a speaker label."); return; }
        const turns = r.turns.map((t, i) => ({ turn_id: "T" + String(i + 1).padStart(3, "0"), position: i, role: t.role, kind: "substantive", text: t.text, classification: [] }));
        attachConv(wb, { id: "", sessionId: "", title: "Pasted transcript", turns: turns, claims: [], decisions: [] }, { kind: "transcript", note: "Pasted transcript: no Claim History; record claims in Claim analysis." });
        box.remove();
      }, ""), btn("Cancel", () => box.remove())));
    anchor.parentElement.after(box); ta.focus();
  }
  function conversationView(wb, a) {
    const c = wb.conversation.snapshot, src = wb.conversation.source;
    const out = [h("p", { class: "hint", text: [c.title, c.sessionId, "copied " + when(src.copiedAt), src.kind === "project" ? "from the research project" : src.kind === "record_file" ? "from " + (src.fileName || "a record file") : src.kind].filter(Boolean).join(" · ") }),
      c.illustrative || src.note ? notice(src.note || LIB.ILLUSTRATIVE) : null];
    const branches = P && c.turns.some((t) => t.parent_id) ? P.branchCount({ turns: c.turns }) : 0;
    if (branches > 1) out.push(hint("This conversation has " + branches + " branches (regenerated responses or edited prompts). All are kept in the copy; the timeline follows the record's order."));
    const canCheck = CK && a.components.sourceEvaluation && a.sources.text.trim();
    out.push(h("ol", { class: "tm-turns" }, c.turns.map((t) => h("li", { class: "tm-turn tm-" + t.role },
      h("p", { class: "tm-turn-head" }, h("strong", { text: t.turn_id }), " · " + (t.role === "researcher" ? "Student (researcher)" : t.role === "ai" ? "AI system" : t.role) + (t.kind === "administrative" ? " · protocol" : ""),
        (t.classification || []).map((x) => h("span", { class: "tm-tag", text: P ? P.labelOf(x.category) : x.category }))),
      disclosure(short(t.text, 110), keep("p", t.text, "tm-pre-wrap"), false, "tm-turn-text"),
      canCheck && t.role === "ai" && t.kind !== "administrative" ? btn("Check quotations against the activity's sources", (e) => {
        const r = CK.analyse(t.text, a.sources.text, a.question);
        e.currentTarget.replaceWith(h("p", { class: "hint", text: "Quotation check (a suggestion, not a score): " + r.quotations.length + " quotations; " + r.exact + " exact, " + r.near + " with different wording, " + (r.missing + r.termsMissing.length) + " not found" + (r.outsideFacts.length ? "; " + r.outsideFacts.length + " names or figures not in the sources" : "") + "." }));
      }) : null))));
    return out;
  }
  function short(t, n) { t = str(t).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; }

  VIEWS.claims = function () {
    return [panelHead("Claim analysis", "The knowledge claim is the central unit of analysis. The original Claim History is shown as recorded; the educational overlay records the student's reasoning about each claim beside it, without changing the record."),
      needWorkbook((wb, a) => {
        const c = wb.conversation ? wb.conversation.snapshot : null;
        const claims = (c ? c.claims : []).concat(wb.extraClaims.map((x) => ({ id: x.id, text: x.text, turn_id: x.turn_id, sources: x.sources, events: [], recordedBy: x.recordedBy })));
        const out = [];
        if (!claims.length) out.push(h("p", { class: "muted", text: c ? "The conversation has no Claim History. Record a claim below." : "Attach a research conversation in Research interaction, or record a claim below." }));
        else {
          if (!claims.some((x) => x.id === S.claimId)) S.claimId = claims[0].id;
          out.push(choose("Claim", claims.map((x) => [x.id, x.id + ": " + short(x.text, 80)]), () => S.claimId, (v) => { S.claimId = v; rememberUi(); }, { rerender: true }));
        }
        out.push(disclosure("Record a claim", claimForm(wb, c), !claims.length));
        const cl = claims.filter((x) => x.id === S.claimId)[0];
        if (cl) out.push(claimDetail(wb, a, c, cl));
        return out;
      })];
  };
  function claimForm(wb, c) {
    const tid = uid("ct"), sid = uid("cs"), xid = uid("cx");
    const text = h("textarea", { id: xid, rows: 2 }), src = h("input", { id: sid, type: "text", placeholder: "e.g. DOC-01 P1; DOC-02 P1" });
    const turns = c ? c.turns.filter((t) => t.role === "ai") : [];
    const turn = h("select", { id: tid }, h("option", { value: "", text: "Not linked to a turn" }), turns.map((t) => h("option", { value: t.turn_id, text: t.turn_id + ": " + short(t.text, 60) })));
    return [h("div", { class: "tm-field" }, h("label", { for: xid, text: "Wording of the claim" }), text), h("div", { class: "tm-field" }, h("label", { for: tid, text: "Response in which it first appears" }), turn),
      h("div", { class: "tm-field" }, h("label", { for: sid, text: "Sources cited" }), src),
      btn("Record the claim", () => { if (!text.value.trim()) { announce("Write the claim's wording first."); return; } const id = T.nextCode(wb.extraClaims, "EC"); wb.extraClaims.push({ id: id, text: text.value.trim(), turn_id: turn.value || null, sources: src.value.trim(), at: now(), recordedBy: instructor() ? "instructor" : "student" }); S.claimId = id; touch(); refresh(); announce(id + " recorded."); }, "")];
  }
  function timelineTable(conv, cl) {
    const tl = A.claimTimeline(conv, cl, P ? P.CLAIM_EVENTS : {});
    return table(["Turn", "Development", "Made by", "Note", "Attribution"], tl.map((r) => [r.turn, r.label, r.actor, h("span", { class: "conv-keep", text: r.note }), h("span", { class: r.aiInitiated ? "tm-flag" : "" }, r.aiInitiated ? "⚑ " : "", r.attribution)]), "Claim History of " + cl.id + " (as recorded)");
  }
  function claimDetail(wb, a, c, cl) {
    const ov = T.overlayFor(wb, cl.id);
    const out = [h("h3", { text: cl.id }), keep("p", cl.text, "tm-claim")];
    if (c && cl.events && cl.events.length) out.push(timelineTable(c, cl));
    else out.push(hint(cl.recordedBy ? "Claim recorded in Teaching Mode by the " + cl.recordedBy + "; it has no Claim History in the conversation record." : "No developments are recorded for this claim."));
    const final = A.finalWording(cl, ov);
    out.push(h("h4", { text: "Initial claim and final position" }), diffView(cl.text, final));
    if (instructor()) out.push(check("Select this claim for independent assessment", () => wb.selectedClaims.indexOf(cl.id) !== -1, (v) => { wb.selectedClaims = wb.selectedClaims.filter((x) => x !== cl.id).concat(v ? [cl.id] : []); }, { hint: "Selected claims are used to propose Independent Claim Defence questions." }));
    const em = A.evidenceMap(cl, ov, c, a.sources.text, c ? c.decisions : []);
    out.push(h("h4", { text: "Evidence map" }), em.rows.length ? table(["Passage", "Wording in the activity's sources", "Role", "Where"], em.rows.map((r) => [r.ref, r.inSources ? keep("span", r.text || "(whole document)") : h("em", { text: "Not in the activity's sources" }), r.roles.join("; "), r.where.join(", ")]), "Passages connected to " + cl.id) : hint("No passages are referred to yet. Name passages (for example DOC-01 P1) in the supporting or contradictory evidence below."),
      em.decisions.length ? table(["Decision", "Turn", "Status", "Wording"], em.decisions.map((d) => [d.id, d.turn_id, P ? P.DECISION_STATUSES[d.status] || d.status : d.status, keep("span", d.text)]), "Documented decisions") : null);
    const L = { originalWording: "Original wording", originalTurn: "Original conversational turn", originatingSource: "Originating source", supporting: "Supporting evidence", contradictory: "Contradictory evidence", challenges: "Challenges introduced", assumptions: "Assumptions identified",
      wordingChanges: "Changes in wording", scopeChanges: "Changes in scope", qualifications: "Qualifications", retractions: "Retractions", unresolved: "Unresolved questions", studentDecisions: "Student decisions", finalPosition: "Final position" };
    if (!ov.originalWording) ov.originalWording = cl.text;
    if (!ov.originalTurn && cl.turn_id) ov.originalTurn = cl.turn_id;
    out.push(h("h4", { text: "Educational overlay" }), hint("The student's account of the claim. It sits beside the Claim History and never changes it. Remember: an AI-generated correction is not evidence that the student independently identified the original problem."),
      h("div", { class: "tm-grid2" }, T.OVERLAY_FIELDS.map((k) => field(L[k], () => ov[k], (v) => { ov[k] = v; ov.updatedAt = now(); }, { multiline: k !== "originalTurn", rows: 2 }))),
      radios("Student decision on the claim", [["", "Not decided"], ["accepted", "Accepted"], ["rejected", "Rejected"], ["qualified", "Qualified"], ["insufficient", "Evidence insufficient"]], () => ov.decision, (v) => { ov.decision = v; }),
      Object.keys(T.JUSTIFY).map((k) => field(T.JUSTIFY[k], () => ov.justification[k], (v) => { ov.justification[k] = v; }, { multiline: true, rows: 2 })),
      instructor() ? field("Instructor observations (instructor only)", () => ov.instructorObservations, (v) => { ov.instructorObservations = v; }, { multiline: true, rows: 2, hint: "Never included in student-facing exports." }) : null);
    return h("section", { class: "card tm-claim-card", "aria-label": "Claim " + cl.id }, out);
  }

  VIEWS.language = function () {
    return [panelHead("Linguistic annotation", "Optional, transparent annotation of the student's prompts. Local rules can propose candidate spans; a person accepts, rejects or edits each one, and only those count."),
      needWorkbook((wb) => {
        const c = wb.conversation ? wb.conversation.snapshot : null;
        const texts = (c ? c.turns.filter((t) => t.role === "researcher" && t.kind !== "administrative").map((t) => ({ key: t.turn_id, turn_id: t.turn_id, promptId: "", text: t.text })) : [])
          .concat(wb.prompts.filter((p) => !p.turnRef && p.finalText).map((p) => ({ key: p.id, turn_id: "", promptId: p.id, text: p.finalText })));
        const items = wb.annotations.items;
        const textOf = (x) => { const t = texts.filter((y) => (x.turn_id && y.turn_id === x.turn_id) || (x.promptId && y.promptId === x.promptId))[0]; return t ? t.text : ""; };
        const out = [notice(A.RULE_LIMITS),
          check("Offer automated suggestions", () => S.ws.settings.linguisticSuggestions, (v) => { S.ws.settings.linguisticSuggestions = v; }, { rerender: true, hint: "When off, only manual annotation is available." })];
        if (!texts.length) { out.push(h("p", { class: "muted", text: "No prompts to annotate. Attach a conversation or document prompts first." })); return out; }
        if (S.ws.settings.linguisticSuggestions) out.push(h("div", { class: "actions" }, btn("Propose candidates from the local rules", () => {
          let n = 0;
          texts.forEach((t) => A.candidates(t.text, "AN-" + t.key + "-" + Date.now().toString(36)).forEach((x) => {
            if (items.some((y) => y.category === x.category && (y.turn_id || y.promptId) === t.key && y.start === x.start && y.end === x.end)) return;
            x.turn_id = t.turn_id; x.promptId = t.promptId; items.push(x); n++;
          }));
          wb.annotations.suggested = true; touch(); refresh(); announce(n ? plural(n, "candidate") + " proposed. None counts until accepted." : "No new candidates.");
        }, "")));
        // manual annotation: select text in a read-only copy of the prompt
        const mid = uid("ma"), tsel = uid("mt"), csel = uid("mc");
        const which = h("select", { id: tsel }, texts.map((t) => h("option", { value: t.key, text: t.key + ": " + short(t.text, 60) })));
        const view = h("textarea", { id: mid, rows: 4, readonly: true, class: "tm-mono conv-keep" });
        view.value = texts[0].text;
        which.addEventListener("change", () => { view.value = texts.filter((t) => t.key === which.value)[0].text; });
        const cat = h("select", { id: csel }, A.LING.map((l) => h("option", { value: l.id, text: l.label })));
        out.push(disclosure("Add an annotation by hand", [h("div", { class: "tm-field" }, h("label", { for: tsel, text: "Prompt" }), which), h("div", { class: "tm-field" }, h("label", { for: mid, text: "Select the words to annotate" }), view),
          h("div", { class: "tm-field" }, h("label", { for: csel, text: "Category" }), cat),
          btn("Annotate the selected words", () => {
            const s = view.selectionStart, e = view.selectionEnd;
            if (!(e > s)) { announce("Select some words in the prompt first."); return; }
            const t = texts.filter((x) => x.key === which.value)[0];
            items.push({ id: "AN-M-" + Date.now().toString(36), turn_id: t.turn_id, promptId: t.promptId, start: s, end: e, text: t.text.slice(s, e), category: cat.value, origin: "manual", rule: "", status: "manual", confirmed: instructor(), note: "" });
            touch(); refresh(); announce("Annotation added.");
          })]));
        if (items.length) {
          out.push(h("h3", { text: "Annotations (concordance)" }), table(["Where", "Context", "Category", "Origin", "Status", "Actions"], items.map((x, i) => {
            const k = A.concordance(textOf(x), x, 40);
            const cs = h("select", { "aria-label": "Category for annotation " + (i + 1) }, A.LING.map((l) => h("option", { value: l.id, text: l.label, selected: l.id === x.category })));
            cs.addEventListener("change", () => { x.category = cs.value; if (x.origin === "rule") x.status = "edited"; touch(); refresh(); });
            return [x.turn_id || x.promptId, h("span", { class: "tm-kwic conv-keep" }, h("span", { class: "tm-kl", text: k.left }), h("mark", { text: k.match }), h("span", { class: "tm-kr", text: k.right })), cs,
              x.origin === "rule" ? "Rule: " + x.rule : "Manual", x.status + (x.confirmed ? " · confirmed by instructor" : ""),
              h("span", { class: "tm-row-actions" }, x.status !== "accepted" && x.status !== "manual" && x.status !== "edited" ? btn("Accept", () => { x.status = "accepted"; touch(); refresh(); }, undefined, { "aria-label": "Accept annotation " + (i + 1) }) : null,
                x.status !== "rejected" ? btn("Reject", () => { x.status = "rejected"; touch(); refresh(); }, undefined, { "aria-label": "Reject annotation " + (i + 1) }) : null,
                instructor() && !x.confirmed && x.status !== "rejected" && x.status !== "candidate" ? btn("Confirm", () => { x.confirmed = true; touch(); refresh(); }, undefined, { "aria-label": "Confirm annotation " + (i + 1) }) : null,
                btn("Delete", () => { wb.annotations.items.splice(i, 1); touch(); refresh(); }, "ghost small-btn tm-danger", { "aria-label": "Delete annotation " + (i + 1) }))];
          }), "Annotations: candidates count only once accepted, edited or added by hand"));
          const totalWords = texts.reduce((n, t) => n + A.wordCount(t.text), 0);
          const fr = A.frequencies(items, totalWords).filter((x) => x.count);
          out.push(h("h3", { text: "Frequencies" }), fr.length ? table(["Category", "Count", "Per 1,000 words"], fr.map((x) => [x.label, String(x.count), x.per1000 == null ? "—" : String(x.per1000)]), "Counted annotations in " + totalWords + " words of prompts") : hint("No counted annotations yet."));
          if (c) {
            const st = A.stageComparison(c.turns, items);
            out.push(table(["Category"].concat(st.map((s) => s.label + " (" + s.words + " words)")), A.LING.map((l) => [l.label].concat(st.map((s) => { const f = s.freq.find((x) => x.id === l.id); return f.count ? f.count + " (" + f.per1000 + ")" : "0"; }))).filter((r) => r.slice(1).some((v) => v !== "0")), "By conversational stage: count (per 1,000 words)"));
          }
          out.push(h("div", { class: "actions" }, btn("Export annotations (CSV)", () => download("annotations-" + wb.id + ".csv", R.annotationsCsv(S.ws, wb), "text/csv;charset=utf-8"))));
        }
        out.push(hint("Frequencies describe the language of the prompts, which may have been written with AI assistance. They are evidence pointers, never judgements of the student."));
        return out;
      })];
  };

  /* ========== ASSESSMENT ========== */
  VIEWS.defence = function () {
    return [panelHead("Independent Claim Defence", instructor() ? "Select claims from the student's documented conversation, generate editable questions from the record, and review them. Nothing is released until you approve and release it. The questions are produced offline from deterministic templates." : "Answer the questions your instructor released, in your own words and without AI assistance."),
      needWorkbook((wb, a) => instructor() ? defenceInstructor(wb, a) : defenceStudent(wb, a))];
  };
  function claimsOf(wb) { const c = wb.conversation ? wb.conversation.snapshot : null; return (c ? c.claims : []).concat(wb.extraClaims.map((x) => ({ id: x.id, text: x.text, turn_id: x.turn_id, sources: x.sources, events: [] }))); }
  function defenceInstructor(wb, a) {
    const claims = claimsOf(wb), c = wb.conversation ? wb.conversation.snapshot : { turns: [] }, rub = rubricOf(a);
    const out = [h("h3", { text: "1. Selected claims" })];
    if (!claims.length) out.push(hint("No claims yet: attach a conversation or record claims in Claim analysis."));
    else out.push(h("div", { class: "tm-checks" }, claims.map((cl) => check(cl.id + ": " + short(cl.text, 90), () => wb.selectedClaims.indexOf(cl.id) !== -1, (v) => { wb.selectedClaims = wb.selectedClaims.filter((x) => x !== cl.id).concat(v ? [cl.id] : []); }))));
    out.push(h("div", { class: "actions" }, btn("Propose questions for the selected claims", () => {
      const sel = claims.filter((cl) => wb.selectedClaims.indexOf(cl.id) !== -1);
      if (!sel.length) { announce("Select at least one claim."); return; }
      let n = 0;
      sel.forEach((cl) => A.proposeQuestions({ claim: cl, overlay: wb.claims[cl.id] || {}, conversation: c, activity: a, decisions: c.decisions || [], labels: P ? P.CLAIM_EVENTS : {} }).forEach((q) => {
        if (wb.defence.questions.some((x) => x.claimId === q.claimId && x.template === q.template && x.status !== "rejected")) return;
        const id = T.nextCode(wb.defence.questions, "DQ", 2);
        wb.defence.questions.push(T.normaliseQuestion(Object.assign({ id: id, order: wb.defence.questions.length }, q), wb.defence.questions.length)); n++;
      }));
      wb.defence.history.push({ at: now(), event: "proposed", detail: plural(n, "question") + " proposed from templates" });
      touch(); refresh(); announce(n ? plural(n, "question") + " proposed. Review each one: none is released until you approve and release it." : "No new questions: every applicable template has already been proposed.");
    }, ""), btn("Write a question yourself", () => { wb.defence.questions.push(T.normaliseQuestion({ id: T.nextCode(wb.defence.questions, "DQ", 2), text: "", claimId: wb.selectedClaims[0] || "", origin: "instructor", status: "proposed", order: wb.defence.questions.length, category: "C" }, wb.defence.questions.length)); touch(); refresh(); })));
    out.push(aiHelp(wb, a, claims, c));
    const qs = wb.defence.questions.slice().sort((x, y) => x.order - y.order);
    out.push(h("h3", { text: "2. Review the questions (" + qs.filter((q) => q.status === "approved").length + " approved, " + qs.filter((q) => q.status === "proposed").length + " to review)" }));
    if (!qs.length) out.push(hint("No questions yet."));
    const tmap = A.turnMap(c);
    qs.forEach((q, i) => {
      const cat = A.DEFENCE_CATEGORIES[q.category];
      out.push(h("section", { class: "card tm-q tm-q-" + q.status, "aria-label": "Question " + q.id + ", " + q.status },
        h("p", { class: "tm-q-head" }, h("strong", { text: q.id }), " · " + q.category + ". " + cat.label + " · ", h("span", { class: "tm-tag tm-status-" + q.status, text: q.status === "proposed" ? "Proposed: not released" : q.status === "approved" ? "Approved" : "Rejected" }),
          q.origin === "ai_assisted" ? h("span", { class: "tm-tag", text: "AI-assisted draft" }) : q.origin === "instructor" ? h("span", { class: "tm-tag", text: "Written by the instructor" }) : h("span", { class: "tm-tag", text: q.edited ? "Template, edited" : "Template" })),
        field("Question", () => q.text, (v) => { q.text = v; if (q.origin === "template") q.edited = v !== q.proposedText; }, { multiline: true, rows: 2, f: "q-" + q.id }),
        h("div", { class: "tm-grid2" },
          choose("Category", Object.keys(A.DEFENCE_CATEGORIES).map((k) => [k, k + ". " + A.DEFENCE_CATEGORIES[k].label]), () => q.category, (v) => { q.category = v; q.operation = A.DEFENCE_CATEGORIES[v].operation; }, { rerender: true }),
          choose("Rubric dimension", rub.dimensions.map((d) => [d.id, d.name]), () => q.dimension, (v) => { q.dimension = v; }),
          choose("Claim", [["", "No claim"]].concat(claims.map((cl) => [cl.id, cl.id])), () => q.claimId, (v) => { q.claimId = v; })),
        h("dl", { class: "tm-dl tm-q-meta" },
          h("dt", { text: "Intellectual operation" }), h("dd", { text: q.operation || cat.operation }),
          h("dt", { text: "Relevant turns" }), h("dd", {}, q.turns.length ? q.turns.map((t) => h("span", { class: "tm-turnref" }, h("strong", { text: t + " " }), tmap[t] ? keep("span", "(" + (tmap[t].role === "ai" ? "AI" : "Student") + ") " + short(tmap[t].text, 120)) : h("em", { text: "not in the conversation" }))) : "None"),
          h("dt", { text: "Why it was proposed" }), h("dd", { text: q.proposalReason || "—" })),
        field("Expected evidence of understanding (instructor only)", () => q.expected, (v) => { q.expected = v; }, { multiline: true, rows: 2 }),
        field("Assessment guidance (instructor only)", () => q.guidance, (v) => { q.guidance = v; }, { multiline: true, rows: 2 }),
        h("div", { class: "tm-row-actions" },
          q.status !== "approved" ? btn("Approve", () => { if (!q.text.trim()) { announce("Write the question first."); return; } q.status = "approved"; wb.defence.history.push({ at: now(), event: "approved", detail: q.id }); touch(); refresh(); announce(q.id + " approved."); }, "small-btn") : null,
          q.status !== "rejected" ? btn("Reject", () => { q.status = "rejected"; wb.defence.history.push({ at: now(), event: "rejected", detail: q.id }); touch(); refresh(); announce(q.id + " rejected."); }) : btn("Restore for review", () => { q.status = "proposed"; touch(); refresh(); }),
          i > 0 ? btn("Move up", () => { const p = qs[i - 1]; const o = p.order; p.order = q.order; q.order = o; if (p.order === q.order) q.order -= 1; touch(); refresh(); }, undefined, { "aria-label": "Move up: " + q.id }) : null,
          i < qs.length - 1 ? btn("Move down", () => { const n2 = qs[i + 1]; const o = n2.order; n2.order = q.order; q.order = o; if (n2.order === q.order) q.order += 1; touch(); refresh(); }, undefined, { "aria-label": "Move down: " + q.id }) : null,
          btn("Replace with a fresh template", () => { const cl = claims.filter((x) => x.id === q.claimId)[0]; if (!cl) { announce("This question has no claim."); return; } const alt = A.proposeQuestions({ claim: cl, overlay: wb.claims[cl.id] || {}, conversation: c, activity: a, decisions: c.decisions || [], labels: P ? P.CLAIM_EVENTS : {} }).filter((x) => x.category === q.category)[0]; if (!alt) { announce("No template for this category fits the record."); return; } Object.assign(q, { text: alt.text, proposedText: alt.text, turns: alt.turns, proposalReason: alt.proposalReason, expected: alt.expected, guidance: alt.guidance, template: alt.template, edited: false, origin: "template", status: "proposed" }); touch(); refresh(); }),
          btn("Delete", () => { wb.defence.questions = wb.defence.questions.filter((x) => x !== q); touch(); refresh(); }, "ghost small-btn tm-danger", { "aria-label": "Delete " + q.id }))));
    });
    const approved = qs.filter((q) => q.status === "approved");
    out.push(h("h3", { text: "3. Release and conduct the defence" }),
      choose("Format", Object.keys(T.DEFENCE_FORMATS).filter((k) => a.defence.formats.indexOf(k) !== -1 || k === wb.defence.format).map((k) => [k, T.DEFENCE_FORMATS[k]]), () => wb.defence.format, (v) => { wb.defence.format = v; }, { rerender: true }),
      wb.defence.format === "alternative" ? field("Alternative arrangement", () => wb.defence.alternativeNote, (v) => { wb.defence.alternativeNote = v; }, { multiline: true, rows: 2 }) : null,
      h("div", { class: "actions" },
        !wb.defence.released ? btn("Release the approved questions", () => { if (!approved.length) { announce("Approve at least one question first."); return; } if (!confirm("Release " + plural(approved.length, "approved question") + " to the student? Proposed and rejected questions are not released, and no guidance is included.")) return; wb.defence.released = true; wb.defence.releasedAt = now(); wb.defence.history.push({ at: now(), event: "released", detail: approved.map((q) => q.id).join(", ") }); touch(); refresh(); announce("Released."); window.LAB_USAGE && window.LAB_USAGE("claim-defence-released"); }, "")
          : btn("Withdraw the release", () => { wb.defence.released = false; wb.defence.history.push({ at: now(), event: "withdrawn", detail: "" }); touch(); refresh(); }),
        wb.defence.released ? btn("Download the student's defence package", () => { const r = T.defencePackage(S.ws, wb, VERSION); if (!r.ok) { announce(r.reason === "none_approved" ? "Approve at least one question first." : "Release the questions first."); return; } const st = studentOf(wb.studentId); download(slug(a.title) + "-" + slug(st ? st.pseudonym : "student") + ".spl-defence.json", JSON.stringify(r.file, null, 2), "application/json"); announce("Defence package downloaded. It contains only the approved questions and the claims they refer to."); }) : null),
      wb.defence.released ? hint("Released " + when(wb.defence.releasedAt) + ". For an oral or in-class defence, record the responses below.") : hint("Not released. The student sees nothing until you release."));
    if (approved.length) {
      out.push(h("h3", { text: "4. Responses" }));
      approved.forEach((q, i) => {
        const r = wb.defence.responses[q.id] || (wb.defence.responses[q.id] = { text: "", at: "", mode: wb.defence.format, recordedBy: "instructor", followUps: [] });
        out.push(h("div", { class: "tm-response" }, keep("p", (i + 1) + ". " + q.text, "tm-q"),
          field("Response" + (r.recordedBy === "student" && r.text ? " (from the student's submission)" : " (recorded by the instructor)"), () => r.text, (v) => { r.text = v; r.at = now(); if (!r.recordedBy || r.recordedBy === "instructor") r.recordedBy = "instructor"; r.mode = wb.defence.format; }, { multiline: true, rows: 3 }),
          r.followUps.map((f, j) => h("div", { class: "tm-grid2" }, field("Follow-up question " + (j + 1), () => f.q, (v) => { f.q = v; }), field("Answer " + (j + 1), () => f.a, (v) => { f.a = v; f.at = now(); }, { multiline: true, rows: 2 }))),
          btn("Add a follow-up question", () => { r.followUps.push({ q: "", a: "", at: now() }); touch(); refresh(); })));
      });
      out.push(h("h3", { text: "Instructor observations (instructor only)" }),
        wb.defence.instructorRecords.map((o, i) => field("Observation " + (i + 1) + " · " + when(o.at), () => o.text, (v) => { o.text = v; }, { multiline: true, rows: 2 })),
        btn("Add an observation", () => { wb.defence.instructorRecords.push({ at: now(), text: "", questionId: "" }); touch(); refresh(); }));
    }
    if (wb.defence.history.length) out.push(disclosure("Defence history", table(["Time", "Event", "Detail"], wb.defence.history.slice().reverse().map((x) => [when(x.at), x.event, x.detail]))));
    return out;
  }
  // Optional: a prompt the instructor can take to an AI system of their choice. Nothing is sent by the Lab.
  function aiHelp(wb, a, claims, c) {
    const s = S.ws.settings;
    return disclosure("Optional: draft questions with an AI system yourself", [
      hint("The Lab never contacts an AI service. If you choose, you can copy a prompt containing the selected claim and its record to an AI system you are permitted to use, then paste its questions back here for review. Sharing student work with an AI provider may require the student's consent and your institution's approval."),
      check("I have the consent and approval needed to share this student's record with an AI provider", () => s.aiQuestionHelp, (v) => { s.aiQuestionHelp = v; }, { rerender: true }),
      s.aiQuestionHelp ? (function () {
        const sel = claims.filter((cl) => wb.selectedClaims.indexOf(cl.id) !== -1);
        const tmap = A.turnMap(c);
        const text = "Propose up to six questions for an independent oral or written defence of the knowledge claim below. Use only the claim, the turns and the decisions given; do not assume any event not shown. One question per line, starting with a category letter A–J (A conceptual understanding, B assumptions, C evidential justification, D counter-evidence, E alternative interpretation, F decision justification, G revision reasoning, H transfer, I limitations, J reconstruction).\n\n" +
          sel.map((cl) => "CLAIM " + cl.id + ": " + cl.text + "\nFINAL POSITION: " + A.finalWording(cl, wb.claims[cl.id]) + "\nDEVELOPMENTS:\n" + (cl.events || []).map((e) => "- " + e.turn_id + " " + e.type + (tmap[e.turn_id] ? " [" + tmap[e.turn_id].role + "] " + short(tmap[e.turn_id].text, 300) : "")).join("\n")).join("\n\n");
        const pid = uid("ap"), rid = uid("ar");
        const pasted = h("textarea", { id: rid, rows: 5, class: "tm-mono" });
        return [sel.length ? null : hint("Select a claim above first."), h("div", { class: "tm-field" }, h("label", { for: pid, text: "Prompt to copy" }), h("textarea", { id: pid, rows: 6, readonly: true, class: "tm-mono conv-keep", value: text })),
          btn("Copy the prompt", () => { if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => announce("Copied."), () => announce("Copy the prompt from the box.")); }),
          h("div", { class: "tm-field" }, h("label", { for: rid, text: "Paste the AI system's questions here" }), pasted),
          btn("Add them for review", () => {
            const lines = pasted.value.split(/\n+/).map((l) => l.trim()).filter(Boolean);
            let n = 0;
            lines.forEach((l) => { const m = /^\W*([A-J])[\s.):\-–]+(.+)$/.exec(l); const cat = m ? m[1] : "C"; const q = m ? m[2] : l.replace(/^\W*\d+[.)]\s*/, "");
              wb.defence.questions.push(T.normaliseQuestion({ id: T.nextCode(wb.defence.questions, "DQ", 2), text: q, proposedText: q, category: cat, claimId: sel[0] ? sel[0].id : "", origin: "ai_assisted", status: "proposed", operation: A.DEFENCE_CATEGORIES[cat].operation, dimension: A.DEFENCE_CATEGORIES[cat].dimension, guidance: A.DEFENCE_CATEGORIES[cat].guidance, proposalReason: "Drafted by an AI system at the instructor's request; check it against the record before approving.", order: wb.defence.questions.length }, wb.defence.questions.length)); n++; });
            touch(); refresh(); announce(plural(n, "AI-assisted question") + " added for review. None is approved.");
          })];
      })() : null]);
  }
  function defenceStudent(wb, a) {
    const out = [h("div", { class: "actions" }, btn("Open a defence package", () => pickFiles(".json,application/json").then((fs) => { if (!fs.length) return; return readText(fs[0]).then((t) => {
      const p = parseFile(t); if (!p.ok) { announce(p.message || FAIL[p.reason]); return; }
      const r = T.openDefencePackage(S.ws, p.value);
      if (!r.ok) { announce(r.reason === "unknown_activity" ? "Open the activity package for this activity first." : FAIL[r.reason] || FAIL.format); return; }
      S.activityId = r.activity.id; touch(); refresh(); announce("Defence questions opened.");
    }); }).catch(() => announce(FAIL.unreadable)), ""))];
    const qs = wb.defence.questions.filter((q) => q.status === "approved").sort((x, y) => x.order - y.order);
    if (!wb.defence.released || !qs.length) { out.push(h("p", { class: "muted", text: "No defence questions have been released to you yet." })); return out; }
    out.push(notice("Answer in your own words, without AI assistance. You may consult the source excerpts. " + (a.defence.instructions || "")));
    if (wb.defence.format === "alternative" && wb.defence.alternativeNote) out.push(hint("Arrangement: " + wb.defence.alternativeNote));
    (wb.defenceClaims || []).forEach((cl) => out.push(h("p", {}, h("strong", { text: cl.id + ": " }), keep("span", cl.text))));
    qs.forEach((q, i) => {
      const r = wb.defence.responses[q.id] || (wb.defence.responses[q.id] = { text: "", at: "", mode: wb.defence.format, recordedBy: "student", followUps: [] });
      out.push(h("div", { class: "tm-response" }, field((i + 1) + ". " + q.text, () => r.text, (v) => { r.text = v; r.at = now(); r.recordedBy = "student"; }, { multiline: true, rows: 5, f: "dr-" + q.id })));
    });
    out.push(h("div", { class: "actions" }, btn("Export my defence responses", () => exportSubmission(a, "defence"), "")));
    return out;
  }

  VIEWS.transfer = function () {
    return [panelHead("Independent transfer", "The student applies the reasoning from the inquiry to unfamiliar material. Explaining a familiar claim and applying reasoning to new material are different achievements and are recorded separately."),
      needWorkbook((wb, a) => {
        if (!a.components.transfer) return notice("This activity has no transfer exercise. The instructor can add one in the activity designer.");
        const t = a.transfer, out = [];
        if (!instructor() && !wb.defence.released) { out.push(h("p", { class: "muted", text: "The transfer material is released with your defence questions." })); return out; }
        out.push(h("h3", { text: t.title || "Unfamiliar material" }), t.caseDescription ? keep("p", t.caseDescription, "tm-instructions") : null, t.material ? keep("pre", t.material, "tm-source") : notice("No material has been supplied yet.", "warn"),
          t.operation ? hint("Intellectual operation: " + t.operation) : null,
          field(instructor() ? "Student's written response" : "Your response", () => wb.transfer.response, (v) => { wb.transfer.response = v; wb.transfer.submittedAt = now(); }, { multiline: true, rows: 6 }));
        if (instructor()) {
          const numeric = !!(rubricOf(a).useScores && S.ws.settings.numericScores);
          out.push(field("Oral assessment record", () => wb.transfer.oralRecord, (v) => { wb.transfer.oralRecord = v; }, { multiline: true, rows: 3 }),
            h("h3", { text: "Evaluation against the criteria" }),
            t.criteria.length ? t.criteria.map((k) => { const asm = wb.transfer.assessment.criteria[k.id] || (wb.transfer.assessment.criteria[k.id] = { level: "", note: "" });
              return h("div", { class: "tm-grid2 tm-crit" }, choose(k.text, levelOptions(numeric), () => asm.level === "" ? "" : String(asm.level), (v) => { asm.level = T.levelOf(v === "na" ? "na" : v === "" ? "" : parseInt(v, 10)); }), field("Note", () => asm.note, (v) => { asm.note = v; }, { multiline: true, rows: 2 })); }) : hint("No criteria are defined for this transfer exercise."),
            field("Comparison with the original reasoning", () => wb.transfer.assessment.comparison, (v) => { wb.transfer.assessment.comparison = v; }, { multiline: true, rows: 3, hint: "How does this answer compare with the reasoning recorded in the conversation and the defence?" }),
            field("Structured feedback on the transfer", () => wb.transfer.assessment.feedback, (v) => { wb.transfer.assessment.feedback = v; }, { multiline: true, rows: 3 }),
            t.instructorNotes ? disclosure("Instructor notes on this exercise", keep("p", t.instructorNotes)) : null);
        } else out.push(h("div", { class: "actions" }, btn("Export my defence and transfer responses", () => exportSubmission(a, "defence"), "")));
        return out;
      })];
  };

  VIEWS.feedback = function () {
    return [panelHead("Assessment and feedback", instructor() ? "Record judgements with the educational rubric for each source of evidence, then compare them. Only your explicit choices become judgements; automated pointers never do." : "Feedback your instructor has released."),
      needWorkbook((wb, a) => instructor() ? feedbackInstructor(wb, a) : feedbackStudent(wb))];
  };
  function feedbackStudent(wb) {
    if (!wb.feedback.released) return h("p", { class: "muted", text: "No feedback has been released to you yet. When your instructor releases it, they will give you a feedback report." });
    return [keep("p", wb.feedback.text, "tm-pre-wrap")];
  }
  function feedbackInstructor(wb, a) {
    const rub = rubricOf(a), numeric = !!(rub.useScores && S.ws.settings.numericScores);
    const ptr = A.pointers(wb);
    const out = [];
    if (rub.useScores) out.push(check("Show numerical levels (0–4)", () => S.ws.settings.numericScores, (v) => { S.ws.settings.numericScores = v; }, { rerender: true, hint: "Levels are ordinal categories. Numbers label the categories; no average, total or composite is calculated." }));
    out.push(h("h3", { text: "Judgements by source of evidence" }));
    A.SOURCES.forEach((src) => {
      const have = A.hasEvidence(wb, a, src.id);
      out.push(disclosure(src.label + (have ? "" : " · no evidence recorded"), [hint(src.help),
        rub.dimensions.filter((d) => d.enabled !== false).map((d) => {
          const j = wb.judgements[src.id][d.id];
          const sid = uid("lv");
          const sel = h("select", { id: sid }, levelOptions(numeric).map((o) => h("option", { value: o[0], text: o[1], selected: (j ? String(j.level) : "") === o[0] })));
          const rat = h("textarea", { rows: 2, id: sid + "-r" }); rat.value = j ? j.rationale : "";
          const ev = h("textarea", { rows: 2, id: sid + "-e" }); ev.value = j ? j.evidence : "";
          const commit = () => { const v = sel.value; T.setJudgement(wb, src.id, d.id, v === "" ? "" : v === "na" ? "na" : parseInt(v, 10), rat.value, ev.value); touch(); };
          sel.addEventListener("change", () => { commit(); refresh(); announce(d.name + ", " + src.short + ": " + (sel.value === "" ? "judgement cleared" : sel.options[sel.selectedIndex].text)); });
          rat.addEventListener("change", () => { if (wb.judgements[src.id][d.id]) commit(); });
          ev.addEventListener("change", () => { if (wb.judgements[src.id][d.id]) commit(); });
          return h("div", { class: "tm-judge" }, h("h4", { text: d.name }),
            disclosure("Descriptors", h("dl", { class: "tm-dl" }, ["1", "2", "3", "4"].map((k) => [h("dt", { text: A.levelLabel(parseInt(k, 10), numeric) }), h("dd", { text: d.descriptors[k] })]).concat([h("dt", { text: "Evidence requirements" }), h("dd", { text: d.evidenceRequirements })]))),
            src.id === "expressed" && ptr[d.id] ? h("p", { class: "tm-pointer" }, h("strong", { text: "Automated evidence pointer (not a judgement): " }), ptr[d.id].join("; ")) : null,
            h("div", { class: "tm-field" }, h("label", { for: sid, text: "Level" }), sel),
            h("div", { class: "tm-field" }, h("label", { for: sid + "-r", text: "Reason (shown in the student's feedback report)" }), rat),
            h("div", { class: "tm-field" }, h("label", { for: sid + "-e", text: "Evidence examined (instructor reports only)" }), ev),
            j && j.history.length ? hint("Earlier judgements: " + j.history.map((x) => A.levelLabel(x.level, numeric) + " (" + when(x.at) + ")").join("; ")) : null);
        })], src.id === "defence"));
    });
    out.push(h("h3", { text: "Comparison" }), dashboard(wb, a, numeric));
    out.push(h("h3", { text: "Feedback" }),
      field("Feedback to the student", () => wb.feedback.text, (v) => { wb.feedback.text = v; }, { multiline: true, rows: 5 }),
      check("Release this feedback to the student", () => wb.feedback.released, (v) => { wb.feedback.released = v; wb.feedback.at = v ? now() : ""; }, { hint: "Released feedback appears in the student learning report. Give the report to the student from Teaching reports." }),
      field("Grade or mark (optional, entered by you)", () => wb.grade, (v) => { wb.grade = v; }, { hint: "Never calculated by the Lab." }),
      field("Instructor notes (instructor only)", () => wb.instructorNotes, (v) => { wb.instructorNotes = v; }, { multiline: true, rows: 3, hint: "Never included in student-facing exports." }));
    return out;
  }
  function dashboard(wb, a, numeric) {
    const rows = A.comparison(wb, rubricOf(a), numeric);
    const MARK = { baseline: "■ B", expressed: "● E", defence: "◆ D", transfer: "▲ T" };
    const tbl = table(["Dimension"].concat(A.SOURCES.map((s) => s.short)).concat(["Description"]), rows.map((r) => [r.name].concat(A.SOURCES.map((s) => {
      const c = r.cells[s.id];
      return c.level === "" ? h("span", { class: "muted", text: "No judgement" }) : disclosure(c.label, [c.rationale ? h("p", {}, h("strong", { text: "Reason: " }), c.rationale) : hint("No reason recorded."), c.evidence ? h("p", {}, h("strong", { text: "Evidence: " }), c.evidence) : null, hint("Recorded " + when(c.at) + ".")], false, "tm-cell");
    })).concat([h("ul", { class: "tm-notes" }, r.notes.map((n) => h("li", { text: n })))])), "Instructor judgements by source of evidence. Open a level to see its evidence.", "tm-dash");
    // a dot plot: one row per dimension, five ordered positions; marks differ by shape and letter, not only colour
    const plot = h("div", { class: "tm-plot", role: "img", "aria-label": "Dot plot of the same judgements. " + rows.map((r) => r.name + ": " + A.SOURCES.map((s) => s.short + " " + r.cells[s.id].label).join(", ")).join(". ") },
      h("div", { class: "tm-plot-row tm-plot-head", "aria-hidden": "true" }, h("span", {}), A.LEVELS.map((l) => h("span", { text: numeric ? l.id + " " + l.label : l.label }))),
      rows.map((r) => h("div", { class: "tm-plot-row", "aria-hidden": "true" }, h("span", { class: "tm-plot-dim", text: r.name }), A.LEVELS.map((l) => h("span", { class: "tm-plot-cell" }, A.SOURCES.filter((s) => r.cells[s.id].level === l.id).map((s) => h("span", { class: "tm-mk tm-mk-" + s.id, text: MARK[s.id] })))))),
      h("p", { class: "hint", "aria-hidden": "true", text: "■ B baseline · ● E expressed complexity · ◆ D independent defence · ▲ T transfer. Not assessed and missing judgements are not plotted." }));
    return [tbl, h("div", { class: "tm-plot-wrap", tabindex: "0", role: "region", "aria-label": "Dot plot: scroll sideways if needed" }, plot), notice(A.ALTERNATIVES.join(" "), "warn"), numeric ? hint("Numbers shown are category labels on an ordinal scale (0 insufficient evidence to 4 advanced). Differences are reported in steps; steps are not equal intervals.") : null];
  }

  /* ========== CLASS ========== */
  VIEWS.class = function () {
    const w = S.ws;
    const out = [panelHead("Class overview", "Local-first class management. Students are identified by pseudonyms; names are optional and hidden by default. No online accounts are needed: activity packages and submission files are exchanged as files.")];
    out.push(h("h3", { text: "Courses" }), w.courses.length ? table(["Course", "Term", "Students", "Activities", "Actions"], w.courses.map((c) => [[c.code, c.title].filter(Boolean).join(" · ") || "Untitled course", c.term || "—",
      String(w.students.filter((s) => s.courseId === c.id).length), String(w.activities.filter((a) => a.courseId === c.id).length),
      h("span", { class: "tm-row-actions" }, btn(c.archived ? "Restore" : "Archive", () => { c.archived = !c.archived; touch(); refresh(); }, undefined, { "aria-label": (c.archived ? "Restore " : "Archive ") + c.code }))]), "Courses") : hint("No courses yet."));
    const cc = uid("cc"), ct = uid("ct"), cterm = uid("cm");
    out.push(disclosure("Add a course", [h("div", { class: "tm-grid2" }, h("div", { class: "tm-field" }, h("label", { for: cc, text: "Course code" }), h("input", { id: cc, type: "text", placeholder: "HIST 210" })),
      h("div", { class: "tm-field" }, h("label", { for: ct, text: "Course title" }), h("input", { id: ct, type: "text" })), h("div", { class: "tm-field" }, h("label", { for: cterm, text: "Academic term" }), h("input", { id: cterm, type: "text", placeholder: "Spring 2027" }))),
      btn("Add the course", () => { const code = document.getElementById(cc).value.trim(), title = document.getElementById(ct).value.trim(); if (!code && !title) { announce("Give a course code or title."); return; } const c = T.addCourse(w, { code: code, title: title, term: document.getElementById(cterm).value.trim() }); S.courseId = c.id; touch(); refresh(); announce("Course added."); }, "")], !w.courses.length));
    const a = act();
    const courseId = S.courseId && w.courses.some((c) => c.id === S.courseId) ? S.courseId : (a && a.courseId) || (w.courses[0] ? w.courses[0].id : "");
    S.courseId = courseId;
    out.push(h("h3", { text: "Roster" }), w.courses.length ? choose("Course", w.courses.map((c) => [c.id, [c.code, c.title, c.term].filter(Boolean).join(" · ")]), () => courseId, (v) => { S.courseId = v; }, { rerender: true }) : null);
    if (courseId) {
      out.push(h("div", { class: "actions" },
        btn("Import a roster (CSV)", () => pickFiles(".csv,text/csv").then((fs) => { if (!fs.length) return; return readText(fs[0]).then((t) => {
          const r = T.importRoster(w, t, courseId);
          touch(); refresh();
          announce((r.errors.length ? r.errors.join(" ") + " " : "") + plural(r.added.length, "student") + " added" + (r.duplicates.length ? "; " + plural(r.duplicates.length, "duplicate") + " not added" : "") + (r.ignoredColumns.length ? "; ignored and not stored: " + r.ignoredColumns.join(", ") : "") + ".");
        }); }).catch(() => announce(FAIL.unreadable)), ""),
        btn("Add a student", () => { const nm = prompt("Name (optional; leave empty to use a pseudonym only):", ""); if (nm === null) return; const r = T.addStudent(w, { name: nm.trim(), courseId: courseId }); if (!r.ok) { announce("That identifier is already on the roster."); return; } touch(); refresh(); announce(r.student.pseudonym + " added."); }),
        btn("Add 30 pseudonymous students", () => { if (!confirm("Add 30 students identified only by pseudonyms (S-001 …) to this course?")) return; for (let i = 0; i < 30; i++) T.addStudent(w, { courseId: courseId }); touch(); refresh(); announce("30 students added."); })),
        hint("CSV: a header row naming an identifier column (identifier, pseudonym or id), and optionally name and group. Any other column, such as an e-mail address, is ignored and never stored."),
        check("Show names where they were recorded", () => w.settings.showNames, (v) => { w.settings.showNames = v; }, { rerender: true, hint: "Off: only pseudonyms are shown. Exports use pseudonyms unless you choose otherwise." }));
      const studs = w.students.filter((s) => s.courseId === courseId);
      const acts = w.activities.filter((x) => x.courseId === courseId || (!x.courseId && x.status !== "archived"));
      const aSel = acts.some((x) => x.id === S.activityId) ? S.activityId : (acts[0] ? acts[0].id : "");
      if (acts.length) out.push(choose("Activity for progress", acts.map((x) => [x.id, x.title]), () => aSel, (v) => { S.activityId = v; rememberUi(); }, { rerender: true }));
      const ca = T.findActivity(w, aSel);
      const filt = S.classFilter || "", sortBy = S.classSort || "pseudonym";
      out.push(h("div", { class: "tm-grid2" }, choose("Show", [["", "All students"], ["none", "No submission"], ["missing", "Missing evidence"], ["review", "Defence to review"], ["assessed", "Assessment in progress"]], () => filt, (v) => { S.classFilter = v; }, { rerender: true }),
        choose("Sort by", [["pseudonym", "Pseudonym"], ["status", "Status"], ["missing", "Missing evidence"]], () => sortBy, (v) => { S.classSort = v; }, { rerender: true })));
      let rows = studs.map((s) => { const wb = ca ? wbFor(ca.id, s.id) : null; return { s, wb, st: A.status(wb, ca), miss: ca ? A.missingEvidence(wb, ca) : [] }; });
      if (filt === "none") rows = rows.filter((r) => !r.wb);
      if (filt === "missing") rows = rows.filter((r) => r.miss.length);
      if (filt === "review") rows = rows.filter((r) => r.wb && r.wb.defence.questions.some((q) => q.status === "proposed"));
      if (filt === "assessed") rows = rows.filter((r) => r.st.id === "assessed" || r.st.id === "feedback");
      rows.sort((x, y) => sortBy === "status" ? x.st.label.localeCompare(y.st.label) : sortBy === "missing" ? y.miss.length - x.miss.length : x.s.pseudonym.localeCompare(y.s.pseudonym, undefined, { numeric: true }));
      out.push(rows.length ? table(["Student", "Group", "Status", "Missing evidence", "Actions"], rows.map((r) => [T.displayName(w, r.s) + (r.s.illustrative ? " (fictional)" : ""), r.s.group || "—", r.st.label,
        r.miss.length ? r.miss.map((m) => A.SOURCES.filter((x) => x.id === m)[0].short).join(", ") : "None",
        h("span", { class: "tm-row-actions" }, ca ? btn("Open work", () => { S.activityId = ca.id; S.studentId = r.s.id; rememberUi(); go("work", "baseline"); }, undefined, { "aria-label": "Open work: " + r.s.pseudonym }) : null,
          btn("Remove", () => { const n = w.workbooks.filter((x) => x.studentId === r.s.id).length; if (!confirm("Remove " + r.s.pseudonym + " from the roster" + (n ? " with " + plural(n, "workbook") : "") + "? This cannot be undone. Download a backup first if you may need it.")) return; w.students = w.students.filter((x) => x !== r.s); w.workbooks = w.workbooks.filter((x) => x.studentId !== r.s.id); delete w.research.participants[r.s.id]; touch(); refresh(); }, "ghost small-btn tm-danger", { "aria-label": "Remove " + r.s.pseudonym }))]), plural(rows.length, "student") + (ca ? " · " + ca.title : "")) : hint(studs.length ? "No students match." : "No students on this roster yet."));
      if (ca) {
        const wbs = studs.map((s) => wbFor(ca.id, s.id)).filter(Boolean);
        out.push(disclosure("Cohort summary for “" + ca.title + "”", [hint("Students are not ranked. Counts include only instructor judgements; students without a judgement are counted as such."),
          A.SOURCES.filter((s) => A.expectedSources(ca).indexOf(s.id) !== -1).map((src) => table(["Dimension", "0 Insufficient", "1 Emerging", "2 Developing", "3 Proficient", "4 Advanced", "Not assessed", "No judgement"],
            A.distribution(wbs, rubricOf(ca), src.id).map((d) => [d.name, d.counts[0], d.counts[1], d.counts[2], d.counts[3], d.counts[4], d.counts.na, d.counts.none + (studs.length - wbs.length)].map(String)), src.label))]),
          h("div", { class: "actions" }, btn("Export gradebook records (CSV, pseudonyms)", () => download(slug(ca.title) + "-gradebook.csv", R.gradebook(w, ca.id), "text/csv;charset=utf-8")),
            btn("Export gradebook records with names", () => { if (confirm("Include students' names in the gradebook file? Keep the file secure.")) download(slug(ca.title) + "-gradebook-with-names.csv", R.gradebook(w, ca.id, { includeNames: true }), "text/csv;charset=utf-8"); })));
      }
    }
    out.push(h("h3", { text: "Submissions" }), h("div", { class: "actions" }, btn("Import submission files", importSubmissions, "")),
      hint("Identical files are recognised and not added twice. A different file from the same student is kept as a revision: the earlier state stays in the record. Files that do not match one roster entry wait in the inbox. Nothing is overwritten silently."));
    if (w.inbox.length) out.push(h("h4", { text: "Inbox (" + w.inbox.length + ")" }), w.inbox.map((item) => inboxItem(item)));
    return out;
  };
  function importSubmissions() {
    pickFiles(".json,application/json", true).then((fs) => Promise.all(fs.map((f) => readText(f).then((t) => ({ f, t }), () => ({ f, t: null })))).then((list) => {
      const res = { new: 0, revision: 0, added: 0, duplicate: 0, inbox: 0, failed: [] };
      list.forEach(({ f, t }) => {
        if (t === null) { res.failed.push(f.name); return; }
        const p = parseFile(t);
        if (!p.ok) { res.failed.push(f.name); return; }
        const r = T.importSubmission(S.ws, p.value, f.name);
        if (!r.ok) { res.failed.push(f.name); return; }
        if (r.status === "duplicate" || r.status === "duplicate_inbox") res.duplicate++; else if (r.status === "inbox") res.inbox++; else res[r.status]++;
      });
      touch(); refresh();
      announce([res.new && plural(res.new, "new submission"), res.revision && plural(res.revision, "revised submission") + " (earlier versions kept)", res.added && plural(res.added, "submission") + " added", res.duplicate && plural(res.duplicate, "identical file") + " ignored", res.inbox && plural(res.inbox, "file") + " placed in the inbox", res.failed.length && "not read: " + res.failed.join(", ")].filter(Boolean).join("; ") + ".");
    }));
  }
  function inboxItem(item) {
    const w = S.ws, sid = uid("ib"), aid = uid("ia");
    const studs = h("select", { id: sid }, w.students.map((s) => h("option", { value: s.id, text: T.displayName(w, s) })));
    const acts = h("select", { id: aid }, w.activities.map((a) => h("option", { value: a.id, text: a.title, selected: item.payload && item.payload.activityId === a.id })));
    const who = item.payload && item.payload.student ? str(item.payload.student.identifier) : "";
    return h("div", { class: "card tm-inbox" }, h("p", {}, h("strong", { text: item.fileName || "Submission" }), " · received " + when(item.receivedAt) + " · identifier in the file: ", keep("span", who || "(none)")),
      h("p", { class: "hint", text: item.detail }),
      w.students.length && w.activities.length ? h("div", { class: "tm-grid2" }, h("div", { class: "tm-field" }, h("label", { for: sid, text: "Belongs to" }), studs), h("div", { class: "tm-field" }, h("label", { for: aid, text: "Activity" }), acts)) : hint("Add the student and the activity first."),
      h("div", { class: "tm-row-actions" }, w.students.length && w.activities.length ? btn("Assign", () => { const r = T.resolveInbox(w, item.id, studs.value, acts.value); if (!r.ok) { announce("Not assigned."); return; } touch(); refresh(); announce("Assigned: " + r.status + "."); }, "small-btn") : null,
        btn("Discard", () => { if (!confirm("Discard this file from the inbox? It is not kept anywhere else in Teaching Mode.")) return; w.inbox = w.inbox.filter((x) => x !== item); touch(); refresh(); }, "ghost small-btn tm-danger")));
  }

  VIEWS.reports = function () {
    const w = S.ws;
    const reps = R.REPORTS.filter((r) => r.id !== "dataset");
    const sel = S.report || "student-learning";
    const def = reps.filter((r) => r.id === sel)[0] || reps[0];
    // One reporting centre: every teaching report is listed here, grouped by whom it is for; each is still exported on its own.
    const WHAT = { "student-learning": "For the student: their work, the released feedback and their next steps. Never contains instructor notes or unreleased judgements.",
      "instructor-assessment": "For the instructor: the evidence by source, the judgements and their rationales, for one student.",
      provenance: "How each prompt was produced, as the student declared it, beside the documented conversation.",
      "claim-defence": "The approved defence questions, the student's answers and the instructor's records.",
      transfer: "The transfer exercise and the student's independent answer.",
      cohort: "The class for one activity, without ranking students; with the gradebook export.",
      activity: "The activity's design: elements, rubric, sources and instructions." };
    const pick = (id) => { S.report = id; refresh(); const h2 = document.querySelector("#tmPanel h3.tm-report-title"); if (h2) { h2.setAttribute("tabindex", "-1"); h2.focus(); } };
    const group = (title, list) => list.length ? [h("h3", { class: "tm-report-group", text: title }), h("ul", { class: "tm-report-list" }, list.map((r) => h("li", { class: r.id === def.id ? "is-current" : "" },
      r.id === def.id ? h("strong", { text: r.label + " (shown below)" }) : btn(r.label, () => pick(r.id), "ghost small-btn"), " ", h("span", { class: "hint", text: WHAT[r.id] || "" }))))] : null;
    const out = [panelHead("Reports", "Every teaching report in one place, kept separate from the Methods Report. Choose a report, check the preview, then export it on its own. Student declarations, documented evidence, automated suggestions and instructor judgements are labelled as such."),
      group("For one student", reps.filter((r) => r.per === "student")), group("For an activity or a class", reps.filter((r) => r.per !== "student")),
      h("p", { class: "hint" }, "The pseudonymised research dataset is exported from ", btn("Data and backup → Research configuration", () => go("data", "research"), "ghost small-btn"), ", only when a research configuration has been set up."),
      h("h3", { class: "tm-report-title", text: def.label + (def.audience === "student" ? " (student-facing)" : "") })];
    out.push(contextBar(def.per === "student"));
    const a = act();
    if (!a) return out;
    let rep = null;
    if (def.per === "student") {
      const wb = currentWb(false);
      if (!wb) { out.push(hint("No work is recorded for this student in this activity.")); return out; }
      rep = R[{ "student-learning": "studentLearning", "instructor-assessment": "instructorAssessment", provenance: "provenance", "claim-defence": "claimDefence", transfer: "transfer" }[def.id]](w, wb);
      if (def.audience === "student") { const probs = R.checkStudentReport(w, wb, rep); if (probs.length) { out.push(notice("This student-facing report was blocked: " + probs.join(" "), "warn")); return out; } }
    } else if (def.id === "cohort") rep = R.cohort(w, a.id);
    else rep = R.activityReport(w, a.id, false);
    const tid = uid("rt");
    const terms = h("textarea", { id: tid, rows: 2, placeholder: "One term per line" });
    terms.value = S.redactTerms || "";
    terms.addEventListener("input", () => { S.redactTerms = terms.value; });
    const names = h("input", { type: "checkbox", id: tid + "-n", checked: S.redactNames !== false });
    names.addEventListener("change", () => { S.redactNames = names.checked; });
    const opts = () => ({ terms: (S.redactTerms || "").split(/\n+/).map((x) => x.trim()).filter(Boolean), names: S.redactNames !== false ? w.students.filter((s) => s.name) : [], generated: new Date().toISOString().slice(0, 10) });
    out.push(disclosure("Redaction before export", [h("div", { class: "tm-check" }, names, h("label", { for: tid + "-n", text: "Remove students' names wherever they appear" })),
      h("div", { class: "tm-field" }, h("label", { for: tid, text: "Other identifiable or sensitive terms to redact" }), terms), btn("Apply to the preview", () => refresh())], false));
    const base = slug(rep.title + " " + rep.subtitle);
    out.push(h("div", { class: "actions", on: { click: (e) => { if (e.target.closest("button")) window.LAB_USAGE && window.LAB_USAGE("teaching-report-exported"); } } },
      btn("Download for Word", () => download(base + ".doc", R.wordDoc(rep, opts()), "application/msword"), ""),
      btn("Print or save as PDF", () => printHtml(R.printDoc(rep, opts()))),
      btn("Download Markdown", () => download(base + ".md", R.toMarkdown(rep, opts()), "text/markdown;charset=utf-8")),
      btn("Download JSON", () => download(base + ".json", JSON.stringify({ format: "spl-teaching-report", schemaVersion: T.SCHEMA_VERSION, labVersion: VERSION, generated: new Date().toISOString(), report: JSON.parse(T.redact(JSON.stringify(rep), opts())) }, null, 2), "application/json")),
      def.id === "cohort" ? btn("Download gradebook (CSV)", () => download(slug(a.title) + "-gradebook.csv", R.gradebook(w, a.id), "text/csv;charset=utf-8")) : null));
    const prev = h("div", { class: "report tm-report conv-keep", tabindex: "0", role: "region", "aria-label": "Report preview" });
    prev.innerHTML = R.toHtml(rep, opts());   // built only from escaped text by teaching-reports.js
    out.push(prev);
    return out;
  };

  VIEWS.research = function () {
    const w = S.ws, r = w.research;
    const out = [panelHead("Research configuration (scholarship of teaching)", "Optional, and switched off by default. For educators studying AI-assisted learning. Research records are kept apart from educational assessment records, and research participation never affects grades.")];
    out.push(notice("Research involving student data may require institutional ethics review and consent arrangements. Classroom use of Teaching Mode does not by itself constitute approved research. The five-dimensional framework has not been empirically validated. Student information is never used for model training: the Lab trains nothing and sends nothing anywhere.", "warn"));
    if (!r.enabled) {
      out.push(check("I understand that research with student data may require ethics review and consent, and that I am responsible for obtaining them", () => r.ethicsAcknowledged, (v) => { r.ethicsAcknowledged = v; }, { rerender: true }),
        btn("Enable the research configuration", () => { if (!r.ethicsAcknowledged) { announce("Confirm the statement about ethics review first."); return; } r.enabled = true; touch(); refresh(); announce("Research configuration enabled."); }, r.ethicsAcknowledged ? "" : undefined, { disabled: !r.ethicsAcknowledged || null }));
      return out;
    }
    out.push(field("Study title", () => r.studyTitle, (v) => { r.studyTitle = v; }), field("Ethics reference (if approved)", () => r.ethicsReference, (v) => { r.ethicsReference = v; }), field("Research notes", () => r.notes, (v) => { r.notes = v; }, { multiline: true, rows: 3 }));
    const listEd = (title, key, prefix) => disclosure(title, [r[key].map((c, i) => h("div", { class: "tm-inline-row" }, field(title.replace(/s$/, "") + " " + (i + 1) + " code", () => c.id, (v) => { c.id = v.slice(0, 12); }), field("Label", () => c.label, (v) => { c.label = v; }),
      btn("Remove", () => { r[key].splice(i, 1); touch(); refresh(); }, "ghost small-btn tm-danger"))), btn("Add", () => { r[key].push({ id: prefix + (r[key].length + 1), label: "" }); touch(); refresh(); })]);
    out.push(listEd("Research conditions", "conditions", "X"), listEd("Assessment occasions", "occasions", "O"), listEd("Assessors", "assessors", "R"));
    out.push(h("h3", { text: "Participants" }), hint("Participants get research pseudonyms (P-001 …) separate from teaching identifiers. Only consented, non-excluded participants are exported."),
      w.students.length ? table(["Student", "Research code", "Condition", "Participation", "Excluded", "Exclusion reason"], w.students.map((s) => {
        const p = r.participants[s.id];
        if (!p) return [T.displayName(w, s), btn("Add as a participant", () => { T.participant(w, s.id); touch(); refresh(); }, undefined, { "aria-label": "Add as a participant: " + s.pseudonym }), "", "", "", ""];
        const mk = (opts, k, label) => { const sel = h("select", { "aria-label": label + " for " + s.pseudonym }, opts.map((o) => h("option", { value: o[0], text: o[1], selected: p[k] === o[0] }))); sel.addEventListener("change", () => { p[k] = sel.value; touch(); }); return sel; };
        const ex = h("input", { type: "checkbox", checked: p.excluded, "aria-label": "Exclude " + p.code }); ex.addEventListener("change", () => { p.excluded = ex.checked; touch(); refresh(); });
        const why = h("input", { type: "text", value: p.exclusionReason, "aria-label": "Exclusion reason for " + p.code }); why.addEventListener("input", () => { p.exclusionReason = why.value; touch(); });
        return [T.displayName(w, s), p.code, mk([["", "No condition"]].concat(r.conditions.map((c) => [c.id, c.id + " · " + c.label])), "condition", "Condition"), mk(Object.keys(T.CONSENT).map((k) => [k, T.CONSENT[k]]), "consent", "Participation"), ex, why];
      }), "Participants") : hint("Add students in Class overview first."));
    out.push(h("h3", { text: "Intervention records" }), r.interventions.map((iv, i) => h("div", { class: "tm-inline-row" }, choose("Occasion", r.occasions.map((o) => [o.id, o.id + " " + o.label]), () => iv.occasion, (v) => { iv.occasion = v; }),
      choose("Condition", r.conditions.map((c) => [c.id, c.id]), () => iv.condition, (v) => { iv.condition = v; }), field("What was done", () => iv.text, (v) => { iv.text = v; }, { multiline: true, rows: 2 }), btn("Remove", () => { r.interventions.splice(i, 1); touch(); refresh(); }, "ghost small-btn tm-danger"))),
      btn("Add an intervention record", () => { r.interventions.push({ id: T.newId("IV"), occasion: r.occasions[0] ? r.occasions[0].id : "", condition: "", text: "", at: now() }); touch(); refresh(); }));
    // independent coding
    const parts = w.students.filter((s) => r.participants[s.id]);
    out.push(h("h3", { text: "Independent coding" }), hint("Each assessor codes independently. Codings are research records, separate from the teaching judgements."));
    if (parts.length && w.activities.length) {
      const f = S.coding || (S.coding = { student: parts[0].id, activity: w.activities[0].id, occasion: r.occasions[0] ? r.occasions[0].id : "", source: "defence", dimension: "critical_engagement", assessor: r.assessors[0] ? r.assessors[0].id : "", level: "2" });
      const dims = rubricOf(T.findActivity(w, f.activity)).dimensions;
      out.push(h("div", { class: "tm-grid3" },
        choose("Participant", parts.map((s) => [s.id, r.participants[s.id].code]), () => f.student, (v) => { f.student = v; }), choose("Activity", w.activities.map((x) => [x.id, x.title]), () => f.activity, (v) => { f.activity = v; }, { rerender: true }),
        choose("Occasion", r.occasions.map((o) => [o.id, o.id + " " + o.label]), () => f.occasion, (v) => { f.occasion = v; }), choose("Source", A.SOURCES.map((s) => [s.id, s.short]), () => f.source, (v) => { f.source = v; }),
        choose("Dimension", dims.map((d) => [d.id, d.name]), () => f.dimension, (v) => { f.dimension = v; }), choose("Assessor", r.assessors.map((x) => [x.id, x.id + " " + x.label]), () => f.assessor, (v) => { f.assessor = v; }),
        choose("Level", levelOptions(true).slice(1), () => f.level, (v) => { f.level = v; })),
        btn("Record the coding", () => { const c = T.addCoding(w, { studentId: f.student, activityId: f.activity, occasion: f.occasion, source: f.source, dimension: f.dimension, assessor: f.assessor, level: f.level === "na" ? "na" : parseInt(f.level, 10), rubricVersion: rubricOf(T.findActivity(w, f.activity)).version }); if (!c) { announce("Not recorded."); return; } touch(); refresh(); announce("Coding recorded."); }, ""));
    }
    if (r.codings.length) out.push(disclosure("Codings (" + r.codings.length + ")", table(["Participant", "Occasion", "Source", "Dimension", "Assessor", "Level", "Actions"], r.codings.map((c) => [(r.participants[c.studentId] || {}).code || "?", c.occasion, c.source, c.dimension, c.assessor, A.levelLabel(c.level, true),
      btn("Delete", () => { r.codings = r.codings.filter((x) => x !== c); touch(); refresh(); }, "ghost small-btn tm-danger")]))));
    const dis = T.disagreements(w);
    if (dis.length) out.push(h("h3", { text: "Reviewer agreement" }), dis.map((g) => {
      const lid = uid("aj");
      const lv = h("select", { id: lid }, levelOptions(true).slice(1).map((o) => h("option", { value: o[0], text: o[1] })));
      const why = h("input", { type: "text", id: lid + "-r" });
      const k = g.key.split("|");
      return h("div", { class: "card tm-agree" }, h("p", {}, h("strong", { text: ((r.participants[k[0]] || {}).code || "?") + " · " + k[2] + " · " + k[3] + " · " + k[4] + ": " }), g.agree ? "assessors agree" : "assessors disagree", " (" + g.codings.map((c) => c.assessor + " " + A.levelLabel(c.level, true)).join("; ") + ")"),
        g.adjudication ? hint("Adjudicated: " + A.levelLabel(g.adjudication.level, true) + " · " + g.adjudication.rationale) : null,
        !g.agree ? h("div", { class: "tm-grid3" }, h("div", { class: "tm-field" }, h("label", { for: lid, text: "Adjudicated level" }), lv), h("div", { class: "tm-field" }, h("label", { for: lid + "-r", text: "Reason" }), why),
          btn("Record the adjudication", () => { const res = T.adjudicate(w, g.key, lv.value === "na" ? "na" : parseInt(lv.value, 10), why.value); if (!res.ok) { announce("Give a level and a reason."); return; } touch(); refresh(); })) : null);
    }));
    out.push(h("h3", { text: "Export the research dataset" }),
      check("Also include teaching judgements (as assessor TEACHING)", () => S.inclTeaching, (v) => { S.inclTeaching = v; }, { hint: "Off by default: educational assessment records stay separate from research data unless you choose otherwise." }),
      h("div", { class: "actions" }, btn("Download the dataset files", () => {
        const d = R.dataset(w, { includeTeachingJudgements: !!S.inclTeaching }), b = slug(r.studyTitle || "teaching-research");
        download(b + "-codings.csv", d.codingsCsv, "text/csv;charset=utf-8");
        setTimeout(() => download(b + "-participants.csv", d.participantsCsv, "text/csv;charset=utf-8"), 300);
        setTimeout(() => download(b + "-descriptives.csv", d.descriptivesCsv, "text/csv;charset=utf-8"), 600);
        setTimeout(() => download(b + "-data-dictionary.csv", d.dictionaryCsv, "text/csv;charset=utf-8"), 900);
        setTimeout(() => download(b + "-README.md", d.readme, "text/markdown;charset=utf-8"), 1200);
        announce("Five files downloaded: " + plural(d.rows.length, "coding row") + ", " + plural(d.participants.length, "participant") + "; " + d.excludedCount + " not exported (no consent or excluded).");
      }, ""), btn("Download as one JSON file", () => { const d = R.dataset(w, { includeTeachingJudgements: !!S.inclTeaching }); download(slug(r.studyTitle || "teaching-research") + "-dataset.json", JSON.stringify({ format: T.FORMATS.dataset, schemaVersion: T.SCHEMA_VERSION, labVersion: VERSION, exported: now(), study: r.studyTitle, ethicsReference: r.ethicsReference, conditions: r.conditions, occasions: r.occasions, dictionary: R.DICTIONARY, columns: d.head, rows: d.rows, participants: d.participants, readme: d.readme }, null, 2), "application/json"); })),
      h("div", { class: "actions" }, btn("Switch the research configuration off", () => { if (!confirm("Switch the research configuration off? The research records are kept, hidden, until you switch it on again.")) return; r.enabled = false; touch(); refresh(); })));
    return out;
  };

  VIEWS.data = function () {
    const w = S.ws;
    const out = [panelHead("Data and backup", "Teaching records are kept only in this browser, in a store separate from research projects. The Lab does not encrypt browser storage: on a shared device, back up your work and clear the site's data when you finish.")];
    const est = h("p", { class: "hint", role: "status", text: "Checking storage…" });
    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then((e) => { est.textContent = "Browser storage used by this site: about " + Math.round((e.usage || 0) / 1048576 * 10) / 10 + " MB of an estimated " + Math.round((e.quota || 0) / 1048576) + " MB."; }, () => { est.textContent = "Storage use could not be estimated."; });
    else est.textContent = "Storage use cannot be estimated in this browser.";
    out.push(h("ul", {}, h("li", { text: "Workspace: " + (S.kind === "demo" ? "Teaching Demonstration (fictional data)" : "my teaching workspace") + "." }), h("li", { text: "Stored in: " + (store.local() ? "ordinary browser storage (fallback)" : "the browser database “spl-teaching”") + "." }),
      h("li", { text: "Last saved: " + when(w.updatedAt) + "." }), h("li", { text: "Nothing is sent to any server. Clearing this site's browser data deletes these records." })), est);
    out.push(h("h3", { text: "Backup and restoration" }), h("div", { class: "actions" },
      btn("Download a backup of this workspace", () => { save().then(() => { download("teaching-workspace-" + (S.kind === "demo" ? "demo-" : "") + now().slice(0, 10) + ".spl-teaching.json", JSON.stringify(T.backupFile(w, VERSION), null, 2), "application/json"); announce("Backup downloaded. It may contain student information: store it securely."); }); }, ""),
      S.kind === "genuine" ? btn("Restore from a backup file", () => pickFiles(".json,application/json").then((fs) => { if (!fs.length) return; return readText(fs[0]).then((t) => {
        const p = parseFile(t); if (!p.ok) { announce(p.message || FAIL[p.reason]); return; }
        const r = T.restoreWorkspace(p.value);
        if (!r.ok) { announce(FAIL[r.reason] || FAIL.format); return; }
        const n = r.workspace;
        if (!confirm("Replace this teaching workspace (" + plural(w.activities.length, "activity", "activities") + ", " + plural(w.students.length, "student") + ") with the backup (" + plural(n.activities.length, "activity", "activities") + ", " + plural(n.students.length, "student") + ")? Download a backup of the current workspace first if you may need it. Research projects are not affected.")) return;
        n.kind = "genuine"; S.ws = n; touch(); pickDefaults(); renderAll(true); announce("Workspace restored from the backup.");
      }); }).catch(() => announce(FAIL.unreadable))) : null));
    out.push(h("h3", { text: "Retention" }), field("Keep student records for (months)", () => w.settings.retentionMonths, (v) => { w.settings.retentionMonths = Math.max(1, Math.min(240, v || 24)); }, { type: "number", min: "1", hint: "The Lab lists records older than this; it never deletes anything by itself." }));
    const old = T.pastRetention(w);
    out.push(old.length ? h("div", {}, hint(plural(old.length, "workbook") + " last changed before the retention period:"), table(["Student", "Activity", "Last changed", "Action"], old.map((wb) => [T.displayName(w, studentOf(wb.studentId)), (T.findActivity(w, wb.activityId) || {}).title || wb.activityId, when(wb.updatedAt),
      btn("Delete", () => { if (!confirm("Delete this workbook? This cannot be undone.")) return; w.workbooks = w.workbooks.filter((x) => x !== wb); touch(); refresh(); }, "ghost small-btn tm-danger")]))) : hint("No records are past the retention period."));
    out.push(h("h3", { text: S.kind === "demo" ? "Demonstration" : "Delete all teaching records" }),
      S.kind === "demo" ? btn("Reset the demonstration", resetDemo) : btn("Delete every record in this teaching workspace", () => {
        const typed = prompt("This deletes every activity, student and workbook in your teaching workspace. Research projects are not affected. Type DELETE to confirm.", "");
        if (typed !== "DELETE") { announce("Nothing was deleted."); return; }
        const fresh = T.emptyWorkspace("genuine"); fresh.settings.perspective = w.settings.perspective; S.ws = fresh; touch(); pickDefaults(); renderAll(true); announce("Teaching records deleted.");
      }, "ghost tm-danger"));
    out.push(h("h3", { text: "System-recorded activity" }), w.log.length ? disclosure("Log (" + w.log.length + " entries; no student content)", table(["Time", "Event", "Detail"], w.log.slice(-60).reverse().map((x) => [when(x.at), x.type, x.detail]))) : hint("No entries."));
    return out;
  };

  /* ---------- opening and closing ---------- */
  let starting = null;
  function open(o) {
    o = o || {};
    if (!starting) {
      const ui = recallUi();
      starting = loadKind(ui.kind === "demo" ? "demo" : "genuine").then(() => {
        S.ready = true;
        if (ui.group) { S.group = ui.group; S.sub = ui.sub || ""; }
        if (ui.activityId) S.activityId = ui.activityId;
        if (ui.studentId) S.studentId = ui.studentId;
        if (ui.claimId) S.claimId = ui.claimId;
        pickDefaults();
        quotaCheck();
      }, () => { S.ws = T.emptyWorkspace("genuine"); S.ready = true; });
    }
    return starting.then(() => {
      if (o.route) route(o.route); else go(S.group, S.sub, { keepFocus: !o.focus });
      if (o.focus) { const t = document.getElementById("ttab-" + S.group); if (t) t.focus({ preventScroll: true }); }
    });
  }
  function close() { closePresent(); keepForRecovery(); return save(); }

  window.LAB_TEACHING_UI = { open, close, route, save, state: () => S };
})();
