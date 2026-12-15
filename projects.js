/* Scholarly Prompt Lab: research projects.
   A researcher can keep several studies apart. Each project has its own questions, theories, sources,
   prompt, log, scores and report details. The project that is open lives in the Lab's ordinary storage
   keys, so the rest of the Lab works exactly as before. The other projects are parked, one record each.
   Theories and disciplines a researcher has added are shared by all projects. */
(function (root) {
  "use strict";
  var INDEX = "spl.projects.v1";
  var PREFIX = "spl.project.";
  var KEYS = ["spl.draft.v1", "spl.log.v1", "spl.sources.v1", "spl.logform.v1", "spl.report.v1"];
  var FORMAT = "scholarly-prompt-lab-project";

  function cleanName(n) {
    n = String(n == null ? "" : n).replace(/\s+/g, " ").trim().slice(0, 80);
    return n || "Untitled project";
  }

  function make(storage, clock) {
    var now = clock || function () { return new Date().toISOString(); };
    var counter = 0;
    function newId() { counter += 1; return "p" + Date.now().toString(36) + counter.toString(36) + Math.random().toString(36).slice(2, 6); }

    function readIndex() {
      try {
        var o = JSON.parse(storage.getItem(INDEX) || "null");
        if (o && Array.isArray(o.list) && o.list.length && o.list.some(function (p) { return p && p.id === o.current; })) return o;
      } catch (e) { /* fall through */ }
      return null;
    }
    function writeIndex(ix) { storage.setItem(INDEX, JSON.stringify(ix)); }
    // The first time the Lab runs with projects, whatever is already saved becomes the first project.
    function ensure() {
      var ix = readIndex();
      if (ix) return ix;
      var id = newId();
      ix = { current: id, list: [{ id: id, name: "My first project", created: now() }] };
      try { writeIndex(ix); } catch (e) { /* storage full: the Lab still works with one project */ }
      return ix;
    }
    function snapshot() {
      var d = {};
      KEYS.forEach(function (k) { var v = storage.getItem(k); if (v !== null && v !== undefined) d[k] = v; });
      return d;
    }
    function clearOpen() { KEYS.forEach(function (k) { storage.removeItem(k); }); }
    function open(d) {
      clearOpen();
      Object.keys(d).forEach(function (k) { if (KEYS.indexOf(k) !== -1 && typeof d[k] === "string") storage.setItem(k, d[k]); });
    }
    function parked(id) {
      try { var o = JSON.parse(storage.getItem(PREFIX + id) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; }
    }
    function dataOf(id) { return id === ensure().current ? snapshot() : parked(id); }
    function find(ix, id) { return ix.list.filter(function (p) { return p.id === id; })[0] || null; }

    function summary(d) {
      var out = { sources: 0, runs: 0, question: "" };
      try {
        var draft = JSON.parse(d["spl.draft.v1"] || "{}") || {};
        out.question = String(draft.question || "").split("\n")[0].trim().slice(0, 120);
        var tags = String(draft.sourceText || "").match(/\[DOC-\d+/g);
        out.sources = tags ? tags.length : (String(draft.sourceText || "").trim() ? 1 : 0);
      } catch (e) { /* unreadable draft counts as empty */ }
      try { var log = JSON.parse(d["spl.log.v1"] || "[]"); out.runs = Array.isArray(log) ? log.length : 0; } catch (e) { /* ignore */ }
      return out;
    }

    function list() {
      var ix = ensure();
      return ix.list.map(function (p) {
        var s = summary(dataOf(p.id));
        return { id: p.id, name: p.name, created: p.created, current: p.id === ix.current, sources: s.sources, runs: s.runs, question: s.question };
      });
    }

    // Switching never loses work: the open project is parked first, and if the browser's storage is too full
    // to finish, everything is put back as it was.
    function switchTo(id) {
      var ix = ensure();
      if (id === ix.current) return { ok: true };
      if (!find(ix, id)) return { ok: false, reason: "missing" };
      var cur = snapshot(), target = parked(id), curId = ix.current;
      try { storage.setItem(PREFIX + curId, JSON.stringify(cur)); } catch (e) { try { storage.removeItem(PREFIX + curId); } catch (e2) { /* ignore */ } return { ok: false, reason: "full" }; }
      try {
        open(target);
        ix.current = id;
        writeIndex(ix);
      } catch (e) {
        try { clearOpen(); storage.removeItem(PREFIX + curId); open(cur); ix.current = curId; writeIndex(ix); } catch (e2) { /* nothing more can be done */ }
        return { ok: false, reason: "full" };
      }
      storage.removeItem(PREFIX + id);
      return { ok: true };
    }

    function create(name, data) {
      var ix = ensure(), id = newId();
      var d = {};
      Object.keys(data || {}).forEach(function (k) { if (KEYS.indexOf(k) !== -1 && typeof data[k] === "string") d[k] = data[k]; });
      try {
        storage.setItem(PREFIX + id, JSON.stringify(d));
        ix.list.push({ id: id, name: cleanName(name), created: now() });
        writeIndex(ix);
      } catch (e) {
        try { storage.removeItem(PREFIX + id); } catch (e2) { /* ignore */ }
        return { ok: false, reason: "full" };
      }
      return { ok: true, id: id };
    }

    function rename(id, name) {
      var ix = ensure(), p = find(ix, id);
      if (!p) return { ok: false, reason: "missing" };
      p.name = cleanName(name);
      try { writeIndex(ix); } catch (e) { return { ok: false, reason: "full" }; }
      return { ok: true };
    }

    function duplicate(id) {
      var ix = ensure(), p = find(ix, id);
      if (!p) return { ok: false, reason: "missing" };
      return create(cleanName(p.name + " (copy)"), dataOf(id));
    }

    function remove(id) {
      var ix = ensure();
      if (!find(ix, id)) return { ok: false, reason: "missing" };
      if (ix.list.length < 2) return { ok: false, reason: "last" };
      if (id === ix.current) {
        var other = ix.list.filter(function (p) { return p.id !== id; })[0];
        open(parked(other.id));              // the deleted project's data goes, so this always fits
        storage.removeItem(PREFIX + other.id);
        ix.current = other.id;
      } else {
        storage.removeItem(PREFIX + id);
      }
      ix.list = ix.list.filter(function (p) { return p.id !== id; });
      writeIndex(ix);
      return { ok: true };
    }

    // Format version 2 adds the project's research conversations, which are kept apart in IndexedDB (conversations.js).
    function exportProject(id, labVersion, conversations) {
      var ix = ensure(), p = find(ix, id);
      if (!p) return null;
      var o = { format: FORMAT, formatVersion: 1, labVersion: labVersion || "", name: p.name, exported: now(), data: dataOf(id) };
      if (conversations && conversations.conversations && conversations.conversations.length) { o.formatVersion = 2; o.conversations = conversations; }
      return o;
    }

    // A backup file comes from outside, so it is checked before anything is stored.
    function importProject(o) {
      if (!o || typeof o !== "object" || o.format !== FORMAT) return { ok: false, reason: "format" };
      if (!o.data || typeof o.data !== "object" || Array.isArray(o.data)) return { ok: false, reason: "format" };
      var d = {}, bad = false;
      Object.keys(o.data).forEach(function (k) {
        if (KEYS.indexOf(k) === -1) return;                       // unknown keys are ignored
        if (typeof o.data[k] !== "string") { bad = true; return; }
        try { JSON.parse(o.data[k]); } catch (e) { bad = true; return; }
        d[k] = o.data[k];
      });
      if (bad) return { ok: false, reason: "format" };
      return create(cleanName(o.name), d);
    }

    return { ensure: ensure, list: list, switchTo: switchTo, create: create, rename: rename, duplicate: duplicate, remove: remove,
      exportProject: exportProject, importProject: importProject, current: function () { return ensure().current; } };
  }

  // A whole-browser copy of research storage (storage.js) holds the open project in the ordinary keys and the others
  // parked. This turns it back into separate projects, so that it can be restored beside the projects already here.
  function projectsFromRaw(data) {
    var out = [];
    if (!data || typeof data !== "object") return out;
    var ix = null;
    try { ix = JSON.parse(data[INDEX] || "null"); } catch (e) { ix = null; }
    var names = {}; (ix && Array.isArray(ix.list) ? ix.list : []).forEach(function (p) { if (p && p.id) names[p.id] = p.name; });
    var open = {}; KEYS.forEach(function (k) { if (typeof data[k] === "string") open[k] = data[k]; });
    if (Object.keys(open).length) out.push({ id: ix && ix.current || "", name: (ix && names[ix.current]) || "Restored project", data: open });
    Object.keys(data).forEach(function (k) {
      if (k.indexOf(PREFIX) !== 0) return;
      var id = k.slice(PREFIX.length), d = {};
      try { var o = JSON.parse(data[k]); Object.keys(o || {}).forEach(function (kk) { if (KEYS.indexOf(kk) !== -1 && typeof o[kk] === "string") d[kk] = o[kk]; }); } catch (e) { return; }
      out.push({ id: id, name: names[id] || "Restored project", data: d });
    });
    return out;
  }
  var BUNDLE = "scholarly-prompt-lab-project-bundle";

  root.LAB_PROJECTS = { make: make, KEYS: KEYS, FORMAT: FORMAT, BUNDLE: BUNDLE, cleanName: cleanName, projectsFromRaw: projectsFromRaw };

  /* ---------- the page ---------- */
  if (typeof document === "undefined" || !document.getElementById("projSelect")) return;
  var P;
  var DB = window.LAB_STORE;
  try { P = make(DB); P.ensure(); } catch (e) { return; }
  var A = window.LAB_APP || {};
  var $ = function (id) { return document.getElementById(id); };
  var FULL = "This browser's storage is too full to do that. Back up a project to a file, delete it here, then try again.";

  function say(msg) { $("projMsg").textContent = msg; }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { n.append(c); });
    return n;
  }
  function count(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  function demoRunning() { try { return !!DB.getItem("spl.tourBackup"); } catch (e) { return false; } }
  // typed work is saved a moment after typing stops, so it is saved now before a project is parked
  function saveNow() { if (A.flush) { try { A.flush(); } catch (e) { /* ignore */ } } }
  function reload() { if (DB.reload) DB.reload("#build"); else { location.hash = "#build"; location.reload(); } }
  function failed(r) { say(r.reason === "full" ? FULL : r.reason === "last" ? "A project cannot be deleted while it is the only one." : "That did not work. Nothing was changed."); }

  // research conversations live in IndexedDB, keyed by project: they follow their project when it is copied, backed up or deleted
  var C = function () { return window.LAB_CONV && window.LAB_CONV.ready ? window.LAB_CONV : null; };
  root.LAB_PROJECTS.currentId = function () { return P.current(); };

  function go(id) {
    if (demoRunning()) { say("End the demo before changing project."); render(); return; }
    saveNow();
    var r = P.switchTo(id);
    if (r.ok) reload(); else { failed(r); render(); }
  }

  // a backup file holds the whole project, with its research conversations; the message says what it holds
  function backup(p) {
    saveNow();
    var name = p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";
    var write = function (convs, failed) {
      var file = P.exportProject(p.id, A.VERSION, convs);
      if (A.download) A.download(name + ".spl-project.json", JSON.stringify(file, null, 2), "application/json");
      var msg = failed ? "Backup file saved for “" + p.name + "”, but WITHOUT its research conversations, which could not be read."
        : "Backup file saved for “" + p.name + "”" + (convs && convs.conversations && convs.conversations.length ? ", with its research conversations." : ".");
      say(msg);
      return msg;
    };
    return C() ? C().exportProject(p.id).then(function (d) { return write(d, false); }, function () { return write(null, true); }) : Promise.resolve(write(null, false));
  }
  root.LAB_PROJECTS.backupCurrent = function () { var cur = P.list().filter(function (x) { return x.current; })[0]; return cur ? backup(cur) : Promise.reject(new Error("no project")); };

  function render() {
    var items = P.list(), sel = $("projSelect"), body = $("projList");
    sel.textContent = "";
    items.forEach(function (p) { var o = el("option", { value: p.id, text: p.name }); if (p.current) o.selected = true; sel.append(o); });
    body.textContent = "";
    items.forEach(function (p) {
      var actions = el("td", { class: "proj-actions" });
      function btn(label, fn) { var b = el("button", { type: "button", class: "ghost small", text: label, "aria-label": label + ": " + p.name }); b.addEventListener("click", fn); actions.append(b); }
      if (!p.current) btn("Open", function () { go(p.id); });
      btn("Rename", function () {
        var n = prompt("New name for this project", p.name);
        if (n === null) return;
        var r = P.rename(p.id, n); if (r.ok) { say("Renamed."); render(); } else failed(r);
      });
      btn("Duplicate", function () {
        saveNow();
        var r = P.duplicate(p.id);
        if (!r.ok) { failed(r); return; }
        var done = function () { say("A copy of “" + p.name + "” was made."); render(); };
        if (C()) C().copyProject(p.id, r.id).then(done, function () { say("A copy of “" + p.name + "” was made, but its research conversations could not be copied."); render(); }); else done();
      });
      btn("Back up", function () { backup(p); });
      if (items.length > 1) btn("Delete", function () {
        if (demoRunning()) { say("End the demo before deleting a project."); return; }
        if (!confirm("Delete the project “" + p.name + "” with its " + count(p.sources, "source") + " and " + count(p.runs, "logged run") + "? This cannot be undone. Back it up first if you may need it.")) return;
        var wasCurrent = p.current, r = P.remove(p.id);
        if (!r.ok) { failed(r); return; }
        var after = function () { if (wasCurrent) reload(); else { say("Deleted."); render(); } };
        if (C()) C().deleteProject(p.id).then(after, after); else after();
      });
      body.append(el("tr", {}, [
        el("th", { scope: "row" }, [p.name, p.current ? el("span", { class: "proj-open", text: " Open now" }) : ""]),
        el("td", { text: p.question || "No research question yet" }),
        el("td", { text: count(p.sources, "source") }),
        el("td", { text: count(p.runs, "logged run") }),
        actions
      ]));
    });
    $("projCount").textContent = "(" + items.length + ")";
  }

  // a teaching case opens as a project of its own, so the open project is kept exactly as it is
  // after: an optional step, returning a promise, that adds material (such as a teaching conversation) to the new project first
  root.LAB_PROJECTS.startProject = function (name, draft, report, after) {
    if (demoRunning()) { say("End the demo before opening a teaching case."); return false; }
    saveNow();
    var data = { "spl.draft.v1": JSON.stringify(draft) };
    if (report) data["spl.report.v1"] = JSON.stringify(report);
    var r = P.create(name, data);
    if (!r.ok) { failed(r); return false; }
    var open = function () { var s = P.switchTo(r.id); if (s.ok) { if (after) { try { localStorage.setItem("spl.ui.logmode", "conv"); } catch (e) { /* ignore */ } } reload(); } else { failed(s); render(); } };
    if (after) after(r.id).then(open, function () { say("The project was created, but its teaching conversation could not be stored in this browser."); open(); });
    else open();
    return true;
  };

  $("projSelect").addEventListener("change", function () { go($("projSelect").value); });
  $("projNew").addEventListener("click", function () {
    if (demoRunning()) { say("End the demo before starting a new project."); return; }
    var n = prompt("Name of the new project", "");
    if (n === null) return;
    saveNow();
    // a new project starts with an empty form, not with the worked example shown to first-time visitors
    var r = P.create(n, A.BLANK ? { "spl.draft.v1": JSON.stringify(A.BLANK) } : {});
    if (!r.ok) { failed(r); return; }
    window.LAB_USAGE && window.LAB_USAGE("research-project-created"); 
    var s = P.switchTo(r.id);
    if (s.ok) reload(); else { failed(s); render(); }
  });
  // every project in one file, each in the ordinary project-file format, with its research conversations
  function backupAll() {
    saveNow();
    var items = P.list();
    var one = function (p) {
      var conv = C() ? C().exportProject(p.id).then(function (d) { return { d: d, ok: true }; }, function () { return { d: null, ok: false }; }) : Promise.resolve({ d: null, ok: true });
      return conv.then(function (r) { return { file: P.exportProject(p.id, A.VERSION, r.d), ok: r.ok }; });
    };
    return Promise.all(items.map(one)).then(function (rs) {
      var bundle = { format: BUNDLE, formatVersion: 1, labVersion: A.VERSION || "", exported: new Date().toISOString(), projects: rs.map(function (r) { return r.file; }) };
      if (A.download) A.download("scholarly-prompt-lab-all-projects-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(bundle, null, 2), "application/json");
      var missed = rs.filter(function (r) { return !r.ok; }).length;
      say("Backup file saved with " + count(items.length, "project") + (missed ? ". The research conversations of " + count(missed, "project") + " could not be read and are NOT in it." : ", with their research conversations."));
    });
  }
  root.LAB_PROJECTS.backupAll = backupAll;
  $("projBackupAll").addEventListener("click", function () { backupAll(); });

  function storageLine() {
    var st = DB.status ? DB.status() : { mode: "localstorage" };
    var mb = function (n) { return (n * 2 / 1048576).toFixed(n * 2 < 1048576 ? 2 : 1) + " MB"; };
    var used = DB.usage ? DB.usage() : 0;
    var text = st.mode === "indexeddb"
      ? "Your projects are kept in this browser's database (IndexedDB), about " + mb(used) + " in all. Research conversations are kept in the same way. Nothing is sent anywhere."
      : st.mode === "localstorage"
        ? "Your projects are kept in this browser's local storage, which most browsers limit to about 5 MB for this site, shared by every project" + (st.fallbackReason === "no-indexeddb" ? " (this browser, or this private window, does not offer IndexedDB)" : st.fallbackReason ? " (the browser's database could not be used: " + st.fallbackReason + ")" : "") + ". About " + mb(used) + " is in use. Back up your projects regularly."
        : "This browser does not let the Lab keep anything. Work is lost when the page closes: back up each project to a file.";
    if (st.migration && st.migration.status === "migrated") text += " Your existing projects (" + count(st.migration.keys, "record") + ") were moved here from the older storage and checked against the originals.";
    $("projStorage").textContent = text;
    var orig = DB.originals ? Object.keys(DB.originals()).length : 0;
    $("projStorageOld").hidden = !orig;
  }
  $("projFreeOld").addEventListener("click", function () {
    var orig = DB.originals();
    var n = Object.keys(orig).length;
    if (!n) { storageLine(); return; }
    if (!confirm("Save a backup file of the " + count(n, "original record") + " in the older storage, then remove them from it? Your projects themselves are not affected: they are kept in the browser's database.")) return;
    var raw = { format: window.LAB_STORAGE.FORMAT, formatVersion: 1, labVersion: A.VERSION || "", storage: "localstorage-originals", exported: new Date().toISOString(), fingerprint: window.LAB_STORAGE.fingerprint(orig), data: orig };
    if (A.download) A.download("scholarly-prompt-lab-original-storage-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(raw, null, 2), "application/json");
    var r = DB.freeOriginals();
    say(r.ok ? "Backup file saved, and " + count(r.removed, "original record") + " removed from the older storage." : "Nothing was removed.");
    storageLine();
  });
  $("projManage").addEventListener("toggle", function () { if ($("projManage").open) storageLine(); });

  function restoreOne(o) {
    var r = P.importProject(o);
    if (!r.ok) return Promise.resolve({ ok: false, reason: r.reason });
    if (o.conversations && C()) return C().importProject(r.id, o.conversations).then(function (n) { return { ok: true, convs: n }; }, function () { return { ok: true, convFailed: true }; });
    return Promise.resolve({ ok: true, convFailed: !!o.conversations });
  }
  function restoreMany(files) {
    var done = [], i = 0;
    var next = function () {
      if (i >= files.length) return Promise.resolve(done);
      return restoreOne(files[i++]).then(function (r) { done.push(r); return next(); });
    };
    return next().then(function (rs) {
      var ok = rs.filter(function (r) { return r.ok; }).length, full = rs.some(function (r) { return r.reason === "full"; });
      var convFailed = rs.filter(function (r) { return r.convFailed; }).length;
      say(ok ? "Restored " + count(ok, "project") + (ok < rs.length ? " of " + rs.length + (full ? " (storage is full)" : " (the others could not be read)") : "") + "." + (convFailed ? " The research conversations of " + count(convFailed, "project") + " could not be stored in this browser." : "") + " Choose Open to work on one."
        : full ? FULL : "No project in that file could be restored. Nothing was changed.");
      render();
    });
  }
  $("projRestore").addEventListener("click", function () { $("projFile").click(); });
  $("projFile").addEventListener("change", function () {
    var f = $("projFile").files[0];
    if (!f) return;
    if (f.size > 64 * 1024 * 1024) { say("That file is too large to be a project backup."); $("projFile").value = ""; return; }
    var reader = new FileReader();
    reader.onload = function () {
      var o = null;
      try { o = JSON.parse(String(reader.result)); } catch (e) { /* handled below */ }
      if (o && o.format === BUNDLE && Array.isArray(o.projects)) { restoreMany(o.projects); $("projFile").value = ""; return; }
      if (o && window.LAB_STORAGE && o.format === window.LAB_STORAGE.FORMAT) {
        var rb = window.LAB_STORAGE.readBackup(o);
        if (!rb.ok) { say(rb.reason === "damaged" ? "That backup file has been changed or damaged since it was saved. Nothing was restored." : "That file is not a Scholarly Prompt Lab backup."); $("projFile").value = ""; return; }
        restoreMany(projectsFromRaw(rb.data).map(function (p) { return { format: FORMAT, formatVersion: 1, name: p.name, data: p.data }; }));
        $("projFile").value = ""; return;
      }
      var r = P.importProject(o);
      if (r.ok && o.conversations && C()) {
        C().importProject(r.id, o.conversations).then(function (n) { say("Project restored with " + n + " research conversation" + (n === 1 ? "" : "s") + ". Choose Open to work on it."); render(); },
          function () { say("Project restored, but its research conversations could not be stored in this browser."); render(); });
      } else if (r.ok) { say("Project restored. Choose Open to work on it." + (o.conversations ? " Its research conversations could not be stored in this browser." : "")); render(); }
      else say(r.reason === "full" ? FULL : "That file is not a Scholarly Prompt Lab project backup.");
      $("projFile").value = "";
    };
    reader.onerror = function () { say("The file could not be read."); };
    reader.readAsText(f);
  });
  render();
})(typeof self !== "undefined" ? self : globalThis);
