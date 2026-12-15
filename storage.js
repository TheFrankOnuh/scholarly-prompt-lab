/* Scholarly Prompt Lab: research storage.
   Research Mode keeps every project in this browser. Up to version 1.11.0 that meant localStorage, which most browsers
   limit to about 5 MB per site, shared by every project, its source texts and, on a shared web address such as
   github.io, by other sites at the same address. When it filled up, work stopped being saved.

   From version 1.12.0 research projects live in IndexedDB (database "spl-research"), whose allowance is far larger.
   The rest of the Lab still reads and writes through a simple, synchronous interface (getItem, setItem, removeItem):
   this file keeps the projects in memory and writes every change to IndexedDB at once.

   Moving existing work is copy, check, then switch:
     1. every research key in localStorage is copied to IndexedDB in one transaction;
     2. the copy is read back and compared with the original, key by key;
     3. only then is a marker written that makes IndexedDB the store in use.
   The originals in localStorage are never changed or removed by the move. They stay as a fallback until the
   researcher chooses "Free the old storage" under Manage projects, which is offered only after a backup.
   If the browser closes during the move, the marker is missing and the move simply runs again next time.
   If IndexedDB is unavailable (some private windows) or the check fails, the Lab keeps using localStorage as before.

   Nothing here contacts any other site. */
(function (root) {
  "use strict";
  var DB_NAME = "spl-research";
  var DB_VERSION = 1;
  var STORE = "kv";
  var META = "__spl_meta__";
  var FORMAT = "scholarly-prompt-lab-browser-backup";
  // research data only; interface preferences (spl.ui.*, language, mode) stay in localStorage
  var RESEARCH = /^spl\.(draft|log|sources|logform|report|projects|mydisciplines|mytheories)\.v1$|^spl\.project\.[A-Za-z0-9]+$|^spl\.tourBackup$/;
  function isResearchKey(k) { return typeof k === "string" && RESEARCH.test(k); }

  function lsKeys(ls) {
    var out = [];
    try { for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (isResearchKey(k)) out.push(k); } } catch (e) { /* storage blocked */ }
    return out.sort();
  }
  function snapshotLocal(ls) {
    var o = {};
    lsKeys(ls).forEach(function (k) { var v = ls.getItem(k); if (typeof v === "string") o[k] = v; });
    return o;
  }

  // a short, stable fingerprint of a set of records, used to check a copy against its original
  function fingerprint(obj) {
    var h1 = 0x811c9dc5, h2 = 0x01000193, n = 0;
    Object.keys(obj).sort().forEach(function (k) {
      var s = k + "\u0000" + obj[k] + "\u0001";
      for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 + c, 2246822519) >>> 0; }
      n++;
    });
    return n + ":" + h1.toString(16) + h2.toString(16);
  }

  /* ---------- the move from localStorage (backend: readAll, replaceAll, put) ---------- */
  // Returns a promise of { status: "already" | "migrated" | "empty", keys, fingerprint } or rejects with a reason.
  function migrate(ls, backend, clock) {
    var now = clock || function () { return new Date().toISOString(); };
    return backend.readAll().then(function (existing) {
      var meta = existing[META];
      if (meta && meta.migrated) return { status: "already", keys: meta.keys || 0, fingerprint: meta.fingerprint || "" };
      var orig = snapshotLocal(ls), fp = fingerprint(orig), keys = Object.keys(orig).length;
      var record = { migrated: false, started: now(), keys: keys, fingerprint: fp, source: "localStorage", schema: 1 };
      // step 1: copy (replacing anything a previous, interrupted attempt left behind)
      var data = {}; Object.keys(orig).forEach(function (k) { data[k] = orig[k]; });
      data[META] = record;
      return backend.replaceAll(data).then(function () { return backend.readAll(); }).then(function (copy) {
        // step 2: check every key
        var back = {}; Object.keys(copy).forEach(function (k) { if (k !== META) back[k] = copy[k]; });
        var bad = Object.keys(orig).filter(function (k) { return back[k] !== orig[k]; });
        var extra = Object.keys(back).filter(function (k) { return !(k in orig); });
        if (bad.length || extra.length || fingerprint(back) !== fp) {
          var err = new Error("The copy did not match the original (" + (bad.length + extra.length) + " records differ).");
          err.code = "verify"; throw err;
        }
        // step 3: switch
        record = Object.assign({}, record, { migrated: true, completed: now() });
        return backend.put(META, record).then(function () { return { status: keys ? "migrated" : "empty", keys: keys, fingerprint: fp }; });
      });
    });
  }

  /* ---------- an in-memory copy that writes through to a backend ---------- */
  // handlers: { saved(), failed(err), changed(key, value) }
  function makeCache(initial, backend, handlers) {
    var m = new Map(), pending = new Map(), failedKeys = new Map(), scheduled = false, inflight = 0, listeners = [];
    handlers = handlers || {};
    Object.keys(initial || {}).forEach(function (k) { if (k !== META && typeof initial[k] === "string") m.set(k, initial[k]); });
    function emit(k, v, remote) { listeners.forEach(function (fn) { try { fn({ key: k, newValue: v, remote: !!remote }); } catch (e) { /* a listener's error is its own */ } }); }
    var running = Promise.resolve();
    function flush() {
      scheduled = false;
      if (!pending.size) return running;
      var batch = {}; pending.forEach(function (v, k) { batch[k] = v; }); pending.clear();
      inflight++;
      // writes are made one after another, so a later change can never be overtaken by an earlier one
      running = running.then(function () { return write(batch); });
      return running;
    }
    function write(batch) {
      return backend.write(batch).then(function () {
        inflight--;
        Object.keys(batch).forEach(function (k) { failedKeys.delete(k); });
        if (!failedKeys.size && handlers.saved) handlers.saved();
        if (handlers.committed) handlers.committed(batch);
      }, function (err) {
        inflight--;
        // keep what failed, so that the next change (or "try again") writes it once more
        Object.keys(batch).forEach(function (k) { if (!pending.has(k)) failedKeys.set(k, batch[k]); });
        if (handlers.failed) handlers.failed(err);
      });
    }
    function schedule() { if (!scheduled) { scheduled = true; Promise.resolve().then(flush); } }
    var api = {
      get length() { return m.size; },
      key: function (i) { return Array.from(m.keys())[i] == null ? null : Array.from(m.keys())[i]; },
      getItem: function (k) { return m.has(k) ? m.get(k) : null; },
      setItem: function (k, v) {
        v = String(v);
        if (k === META) throw new Error("reserved key");
        m.set(k, v); pending.set(k, v); schedule();
      },
      removeItem: function (k) { if (!m.has(k) && !pending.has(k)) return; m.delete(k); pending.set(k, null); schedule(); },
      keys: function () { return Array.from(m.keys()); },
      // write everything not yet saved, including earlier failures
      flush: function () { failedKeys.forEach(function (v, k) { if (!pending.has(k)) pending.set(k, v); }); failedKeys.clear(); return flush(); },
      unsaved: function () { return pending.size + failedKeys.size + inflight; },
      hasFailures: function () { return failedKeys.size > 0; },
      onChange: function (fn) { listeners.push(fn); },
      // another tab saved a change: take it without writing it back
      applyRemote: function (k, v) { if (pending.has(k) || failedKeys.has(k)) return; if (v === null) m.delete(k); else m.set(k, String(v)); emit(k, v, true); },
      dump: function () { var o = {}; m.forEach(function (v, k) { o[k] = v; }); return o; }
    };
    return api;
  }

  /* ---------- IndexedDB ---------- */
  function idbBackend(idb) {
    var dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (resolve, reject) {
        var req;
        try { req = idb.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
        req.onupgradeneeded = function () { var db = req.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE); };
        req.onsuccess = function () { var db = req.result; db.onversionchange = function () { db.close(); }; resolve(db); };
        req.onerror = function () { reject(req.error); };
        req.onblocked = function () { reject(new Error("blocked")); };
      });
      return dbp;
    }
    function tx(mode, fn) {
      return open().then(function (db) {
        return new Promise(function (resolve, reject) {
          var t, out;
          try { t = db.transaction(STORE, mode); } catch (e) { reject(e); return; }
          t.oncomplete = function () { resolve(out); };
          t.onabort = t.onerror = function () { reject(t.error || new Error("transaction failed")); };
          fn(t.objectStore(STORE), function (v) { out = v; });
        });
      });
    }
    return {
      readAll: function () {
        return tx("readonly", function (s, set) {
          var o = {}; set(o);
          var cur = s.openCursor();
          cur.onsuccess = function () { var c = cur.result; if (c) { o[c.key] = c.value; c.continue(); } };
        });
      },
      replaceAll: function (data) { return tx("readwrite", function (s) { s.clear(); Object.keys(data).forEach(function (k) { s.put(data[k], k); }); }); },
      put: function (k, v) { return tx("readwrite", function (s) { s.put(v, k); }); },
      write: function (batch) { return tx("readwrite", function (s) { Object.keys(batch).forEach(function (k) { if (batch[k] === null) s.delete(k); else s.put(batch[k], k); }); }); }
    };
  }

  /* ---------- a whole-browser backup of every research project ---------- */
  function backupFile(source, labVersion, mode) {
    var data = {};
    (source.keys ? source.keys() : lsKeys(source)).forEach(function (k) { if (isResearchKey(k)) { var v = source.getItem(k); if (typeof v === "string") data[k] = v; } });
    return { format: FORMAT, formatVersion: 1, labVersion: labVersion || "", storage: mode || "", exported: new Date().toISOString(), fingerprint: fingerprint(data), data: data };
  }
  // checks a backup file before anything is stored; returns { ok, data } or { ok:false, reason }
  function readBackup(o) {
    if (!o || typeof o !== "object" || o.format !== FORMAT || !o.data || typeof o.data !== "object" || Array.isArray(o.data)) return { ok: false, reason: "format" };
    var d = {};
    var keys = Object.keys(o.data);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!isResearchKey(k)) continue;
      if (typeof o.data[k] !== "string") return { ok: false, reason: "format" };
      try { JSON.parse(o.data[k]); } catch (e) { return { ok: false, reason: "format" }; }
      d[k] = o.data[k];
    }
    if (o.fingerprint && fingerprint(d) !== o.fingerprint) return { ok: false, reason: "damaged" };
    return { ok: true, data: d };
  }

  root.LAB_STORAGE = { migrate: migrate, makeCache: makeCache, fingerprint: fingerprint, isResearchKey: isResearchKey, snapshotLocal: snapshotLocal,
    backupFile: backupFile, readBackup: readBackup, idbBackend: idbBackend, DB_NAME: DB_NAME, META: META, FORMAT: FORMAT };

  /* ---------- the page ---------- */
  if (typeof document === "undefined" || typeof window === "undefined") return;

  var ls = null;
  try { ls = window.localStorage; ls.getItem("spl.probe"); } catch (e) { ls = null; }
  var status = { mode: "starting", migration: null, error: null, lastSaved: null };
  var listeners = { failed: [], saved: [], change: [] };
  function fire(kind, a) { listeners[kind].forEach(function (fn) { try { fn(a); } catch (e) { /* ignore */ } }); }

  // a thin wrapper so that localStorage, when it has to be used, behaves like the IndexedDB store
  function localStore() {
    return {
      get length() { return ls ? ls.length : 0; },
      key: function (i) { return ls ? ls.key(i) : null; },
      getItem: function (k) { return ls ? ls.getItem(k) : null; },
      setItem: function (k, v) {
        if (!ls) throw new Error("storage unavailable");
        try { ls.setItem(k, v); status.lastSaved = new Date().toISOString(); fire("saved"); }
        catch (e) { fire("failed", e); throw e; }
      },
      removeItem: function (k) { if (ls) ls.removeItem(k); },
      keys: function () { return lsKeys(ls || { length: 0 }); },
      flush: function () { return Promise.resolve(); },
      unsaved: function () { return 0; },
      hasFailures: function () { return false; },
      onChange: function (fn) { window.addEventListener("storage", function (ev) { if (isResearchKey(ev.key)) fn({ key: ev.key, newValue: ev.newValue, remote: true }); }); },
      dump: function () { return snapshotLocal(ls || { length: 0 }); }
    };
  }

  var api = null;
  var channel = null;
  try { channel = new BroadcastChannel("spl-research-store"); } catch (e) { channel = null; }

  function start() {
    var idb = null;
    try { idb = window.indexedDB || null; } catch (e) { idb = null; }
    if (!idb || !ls) {
      if (!ls && !idb) { status.mode = "none"; }
      return Promise.resolve(fallback(idb ? "no-localstorage" : "no-indexeddb"));
    }
    var backend = idbBackend(idb);
    // never wait for ever: if the database does not answer, the Lab opens on localStorage as before
    var timeout = new Promise(function (resolve, reject) { setTimeout(function () { var e = new Error("IndexedDB did not answer in time"); e.code = "timeout"; reject(e); }, 8000); });
    return Promise.race([migrate(ls, backend), timeout]).then(function (r) {
      status.migration = r;
      return backend.readAll();
    }).then(function (all) {
      var cache = makeCache(all, backend, {
        saved: function () { status.lastSaved = new Date().toISOString(); status.error = null; fire("saved"); },
        failed: function (err) { status.error = err; fire("failed", err); },
        committed: function (batch) { if (channel) try { channel.postMessage(batch); } catch (e) { /* ignore */ } }
      });
      if (channel) channel.onmessage = function (ev) { var b = ev.data || {}; Object.keys(b).forEach(function (k) { if (isResearchKey(k)) cache.applyRemote(k, b[k]); }); };
      cache.onChange(function (e) { fire("change", e); });
      status.mode = "indexeddb";
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(function (p) { if (!p) return navigator.storage.persist(); }).catch(function () { /* optional */ }); } catch (e) { /* optional */ }
      return cache;
    }).catch(function (err) { return fallback(err && typeof err.code === "string" ? err.code : (err && err.name) || "indexeddb-error", err); });
  }
  function fallback(reason, err) {
    status.mode = ls ? "localstorage" : "none";
    status.error = err || null;
    status.fallbackReason = reason;
    var s = localStore();
    s.onChange(function (e) { fire("change", e); });
    return s;
  }

  // leaving the page while a change is still being written, or could not be saved: the browser asks first.
  // (Writing normally takes a few milliseconds; a very large source text on a slow device can take longer.)
  window.addEventListener("beforeunload", function (e) {
    if (api && api.unsaved && api.unsaved() > 0) { e.preventDefault(); e.returnValue = ""; }
  });

  var ready = start().then(function (s) {
    api = s;
    // the interface the rest of the Lab uses
    var store = root.LAB_STORE;
    // saves everything first, then reloads: a reload must never cut off a change that is still being written
    store.reload = function (hash) {
      var go = function () { if (hash != null) location.hash = hash; location.reload(); };
      api.flush().then(function () {
        if (api.hasFailures()) { fire("failed", status.error || new Error("not saved")); return; }
        go();
      }, function () { fire("failed", status.error || new Error("not saved")); });
    };
    ["getItem", "setItem", "removeItem", "key", "keys", "flush", "unsaved", "hasFailures", "dump"].forEach(function (f) { store[f] = function () { return api[f].apply(api, arguments); }; });
    Object.defineProperty(store, "length", { get: function () { return api.length; }, configurable: true });
    return store;
  });

  root.LAB_STORE = {
    ready: ready,
    status: function () { return Object.assign({}, status); },
    onFailed: function (fn) { listeners.failed.push(fn); },
    onSaved: function (fn) { listeners.saved.push(fn); },
    onChange: function (fn) { listeners.change.push(fn); },
    // the localStorage originals that the move to IndexedDB copied and kept
    originals: function () { return ls && status.mode === "indexeddb" ? snapshotLocal(ls) : {}; },
    // frees localStorage only for records whose IndexedDB copy is present and identical, or newer
    freeOriginals: function () {
      if (!ls || status.mode !== "indexeddb" || !api) return { ok: false, removed: 0 };
      var removed = 0, kept = 0;
      lsKeys(ls).forEach(function (k) { if (api.getItem(k) !== null || !RESEARCH.test(k)) { ls.removeItem(k); removed++; } else kept++; });
      return { ok: true, removed: removed, kept: kept };
    },
    backupFile: function (labVersion) { return api ? backupFile(api, labVersion, status.mode) : null; },
    // a whole-browser backup replaces nothing: each project in it is added beside the projects already here
    readBackup: readBackup,
    usage: function () {
      var n = 0; if (api) api.keys().forEach(function (k) { var v = api.getItem(k); n += k.length + (v ? v.length : 0); });
      return n;
    }
  };

  // Load the rest of the Lab once its storage is ready. The page lists those scripts with type "spl-after-storage",
  // so that a browser fetches them only now, in order.
  function loadRest() {
    var tags = Array.prototype.slice.call(document.querySelectorAll('script[type="spl-after-storage"]'));
    tags.forEach(function (t) {
      var s = document.createElement("script");
      s.src = t.getAttribute("src");
      s.async = false;
      document.body.appendChild(s);
    });
  }
  // the tags come after this file in the page, so they can be read only once the page has been parsed
  ready.then(function () {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadRest); else loadRest();
  });
})(typeof self !== "undefined" ? self : globalThis);
