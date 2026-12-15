/* Scholarly Prompt Lab — Research Companion: where sessions are kept.
   IndexedDB in the extension's own storage, which belongs to this browser profile and is separate from the storage of
   any website, including Scholarly Prompt Lab's. It is not encrypted: anyone with access to this browser profile can
   read it. Only the service worker writes to it. */
(function (root) {
  "use strict";
  var NAME = "spl-companion", VERSION = 1, STORE = "sessions";
  var dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (resolve, reject) {
      var r = indexedDB.open(NAME, VERSION);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: "id" }); };
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { dbp = null; reject(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, mode), out;
        t.oncomplete = function () { resolve(out); };
        t.onabort = t.onerror = function () { reject(t.error || new Error("transaction failed")); };
        fn(t.objectStore(STORE), function (v) { out = v; });
      });
    });
  }
  root.SPLC = root.SPLC || {};
  root.SPLC.db = {
    all: function () { return tx("readonly", function (s, set) { var q = s.getAll(); q.onsuccess = function () { set(q.result || []); }; }); },
    get: function (id) { return tx("readonly", function (s, set) { var q = s.get(id); q.onsuccess = function () { set(q.result || null); }; }); },
    put: function (session) { return tx("readwrite", function (s) { s.put(session); }); },
    remove: function (id) { return tx("readwrite", function (s) { s.delete(id); }); },
    clear: function () { return tx("readwrite", function (s) { s.clear(); }); }
  };
})(typeof self !== "undefined" ? self : globalThis);
