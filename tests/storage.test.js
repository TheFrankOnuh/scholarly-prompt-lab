// Checks that research storage moves to IndexedDB without losing anything, and never fails silently.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

global.self = global.self || {};
require(path.join("..", "storage.js"));
require(path.join("..", "projects.js"));
const S = global.self.LAB_STORAGE;
const P = global.self.LAB_PROJECTS;

function fakeLocal(init) {
  const m = new Map(Object.entries(init || {}));
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    dump: () => Object.fromEntries(m)
  };
}
// a stand-in for IndexedDB; "fail" lets a test make a step fail the way a full or broken database would
function memBackend(opts) {
  const o = opts || {};
  const m = new Map();
  const later = (fn) => new Promise((res, rej) => setTimeout(() => { try { res(fn()); } catch (e) { rej(e); } }, 1));
  return {
    m,
    readAll: () => later(() => { if (o.failRead) throw new Error("read"); return Object.fromEntries(m); }),
    replaceAll: (d) => later(() => {
      if (o.crashDuringCopy) { m.set(Object.keys(d)[0], d[Object.keys(d)[0]]); throw new Error("browser closed"); }
      m.clear(); for (const [k, v] of Object.entries(d)) m.set(k, o.corrupt && k !== S.META ? v + "x" : v);
    }),
    put: (k, v) => later(() => { if (o.failMarker) throw new Error("closed"); m.set(k, v); }),
    write: (b) => later(() => {
      if (o.quota && o.quota()) { const e = new Error("QuotaExceededError"); e.name = "QuotaExceededError"; throw e; }
      for (const [k, v] of Object.entries(b)) { if (v === null) m.delete(k); else m.set(k, v); }
    })
  };
}
const research = () => ({
  "spl.projects.v1": JSON.stringify({ current: "pA", list: [{ id: "pA", name: "Aba study" }, { id: "pB", name: "Second study" }] }),
  "spl.draft.v1": JSON.stringify({ question: "How is the 1929 Women's War recorded?", sourceText: "[DOC-01: a.txt]\n" + "Ọ̀rọ̀ ".repeat(2000) }),
  "spl.log.v1": JSON.stringify([{ id: "e1" }]),
  "spl.project.pB": JSON.stringify({ "spl.draft.v1": JSON.stringify({ question: "Second question" }) }),
  "spl.mytheories.v1": "[]",
  "spl.ui.lang": "fr",            // an interface preference: stays in localStorage, not moved
  "other-site-key": "not ours"    // another site at the same address: never touched
});

test("only research records are moved; preferences and other sites' keys are left alone", () => {
  assert.equal(S.isResearchKey("spl.draft.v1"), true);
  assert.equal(S.isResearchKey("spl.project.p1abc"), true);
  assert.equal(S.isResearchKey("spl.tourBackup"), true);
  assert.equal(S.isResearchKey("spl.ui.lang"), false);
  assert.equal(S.isResearchKey("spl.teaching.ws.genuine"), false);
  assert.equal(S.isResearchKey("other-site-key"), false);
});

test("the move copies every research record, checks it, and keeps the originals untouched", async () => {
  const ls = fakeLocal(research()), before = ls.dump(), b = memBackend();
  const r = await S.migrate(ls, b);
  assert.equal(r.status, "migrated");
  assert.equal(r.keys, 5);
  for (const k of ["spl.projects.v1", "spl.draft.v1", "spl.log.v1", "spl.project.pB", "spl.mytheories.v1"]) assert.equal(b.m.get(k), before[k], k + " copied exactly");
  assert.equal(b.m.has("spl.ui.lang"), false);
  assert.equal(b.m.has("other-site-key"), false);
  assert.deepEqual(ls.dump(), before, "localStorage is not changed by the move");
  assert.equal(b.m.get(S.META).migrated, true);
  assert.equal(b.m.get(S.META).fingerprint, r.fingerprint);
});

test("a second start does not move anything again, and does not overwrite newer work", async () => {
  const ls = fakeLocal(research()), b = memBackend();
  await S.migrate(ls, b);
  b.m.set("spl.draft.v1", JSON.stringify({ question: "Edited after the move" }));
  const r = await S.migrate(ls, b);
  assert.equal(r.status, "already");
  assert.match(b.m.get("spl.draft.v1"), /Edited after the move/);
});

test("an interrupted move (browser closed while copying) leaves no marker, and the next start completes it", async () => {
  const ls = fakeLocal(research());
  const b = memBackend({ crashDuringCopy: true });
  await assert.rejects(S.migrate(ls, b));
  assert.equal(b.m.has(S.META) && b.m.get(S.META).migrated, false, "not marked as moved");
  const b2 = memBackend(); for (const [k, v] of b.m) b2.m.set(k, v);   // the same database, next visit
  const r = await S.migrate(ls, b2);
  assert.equal(r.status, "migrated");
  assert.equal(b2.m.get("spl.draft.v1"), ls.getItem("spl.draft.v1"));
});

test("an interruption just before the marker is written: the next start copies again from the untouched originals", async () => {
  const ls = fakeLocal(research());
  const b = memBackend({ failMarker: true });
  await assert.rejects(S.migrate(ls, b));
  const b2 = memBackend(); for (const [k, v] of b.m) b2.m.set(k, v);
  b2.m.set("spl.stale-junk", "left by the first attempt");
  const r = await S.migrate(ls, b2);
  assert.equal(r.status, "migrated");
  assert.equal(b2.m.has("spl.stale-junk"), false, "whatever an interrupted attempt left behind is replaced");
});

test("a copy that does not match its original is refused, so the Lab keeps using localStorage", async () => {
  const ls = fakeLocal(research()), b = memBackend({ corrupt: true });
  await assert.rejects(S.migrate(ls, b), (e) => e.code === "verify");
  assert.notEqual(b.m.get(S.META) && b.m.get(S.META).migrated, true);
});

test("a browser with no research records yet is marked as moved and starts in IndexedDB", async () => {
  const r = await S.migrate(fakeLocal({ "spl.ui.lang": "es" }), memBackend());
  assert.equal(r.status, "empty");
});

test("every change is written at once; a failed write is reported, kept, and written by Try again", async () => {
  let full = false;
  const b = memBackend({ quota: () => full });
  const events = [];
  const c = S.makeCache({ "spl.draft.v1": "{}" }, b, { saved: () => events.push("saved"), failed: (e) => events.push("failed:" + e.name) });
  c.setItem("spl.draft.v1", JSON.stringify({ question: "one" }));
  await c.flush();
  assert.equal(b.m.get("spl.draft.v1"), JSON.stringify({ question: "one" }));
  assert.deepEqual(events, ["saved"]);
  full = true;
  c.setItem("spl.log.v1", "[1]");
  await c.flush();
  assert.deepEqual(events, ["saved", "failed:QuotaExceededError"], "the failure is reported at once");
  assert.equal(c.hasFailures(), true);
  assert.equal(c.getItem("spl.log.v1"), "[1]", "the work is still in the page");
  full = false;
  await c.flush();                                    // Try again
  assert.equal(b.m.get("spl.log.v1"), "[1]");
  assert.equal(c.hasFailures(), false);
  assert.equal(events.at(-1), "saved", "the warning can go once the work is saved");
});

test("writes keep their order: a later change is never overtaken by an earlier one", async () => {
  const b = memBackend(), c = S.makeCache({}, b, {});
  for (let i = 0; i < 20; i++) { c.setItem("spl.draft.v1", String(i)); if (i % 3 === 0) await Promise.resolve(); }
  c.removeItem("spl.log.v1");
  await c.flush();
  assert.equal(b.m.get("spl.draft.v1"), "19");
});

test("a change saved in another tab is taken up, but never overwrites work not yet saved here", () => {
  const c = S.makeCache({ "spl.log.v1": "[]" }, memBackend(), {});
  const seen = [];
  c.onChange((e) => seen.push(e.key));
  c.applyRemote("spl.log.v1", "[\"other tab\"]");
  assert.equal(c.getItem("spl.log.v1"), "[\"other tab\"]");
  c.setItem("spl.draft.v1", "mine");
  c.applyRemote("spl.draft.v1", "theirs");
  assert.equal(c.getItem("spl.draft.v1"), "mine");
  assert.deepEqual(seen, ["spl.log.v1"]);
});

test("projects work on the new store exactly as on localStorage", async () => {
  const b = memBackend();
  await S.migrate(fakeLocal(research()), b);
  const c = S.makeCache(Object.fromEntries(b.m), b, {});
  const proj = P.make(c);
  const list = proj.list();
  assert.deepEqual(list.map((p) => p.name), ["Aba study", "Second study"]);
  assert.equal(proj.switchTo("pB").ok, true);
  assert.equal(JSON.parse(c.getItem("spl.draft.v1")).question, "Second question");
  await c.flush();
  assert.match(b.m.get("spl.project.pA"), /1929 Women/);
});

test("a whole-browser backup round-trips, is checked for damage, and restores as separate projects", () => {
  const ls = fakeLocal(research());
  const file = JSON.parse(JSON.stringify(S.backupFile(ls, "1.12.0", "localstorage")));
  assert.equal(file.format, S.FORMAT);
  assert.equal(Object.keys(file.data).length, 5);
  const ok = S.readBackup(file);
  assert.equal(ok.ok, true);
  const projects = P.projectsFromRaw(ok.data);
  assert.deepEqual(projects.map((p) => p.name), ["Aba study", "Second study"]);
  assert.match(projects[0].data["spl.draft.v1"], /1929/);
  const tampered = JSON.parse(JSON.stringify(file)); tampered.data["spl.log.v1"] = "[]";
  assert.equal(S.readBackup(tampered).reason, "damaged");
  assert.equal(S.readBackup({ format: "something else" }).ok, false);
  const bad = JSON.parse(JSON.stringify(file)); delete bad.fingerprint; bad.data["spl.log.v1"] = "{not json";
  assert.equal(S.readBackup(bad).ok, false, "unreadable records are refused before anything is stored");
});

test("restored projects are added beside existing ones; nothing is replaced", () => {
  const ls = fakeLocal({ "spl.draft.v1": JSON.stringify({ question: "Mine" }) });
  const proj = P.make(ls);
  const before = proj.list().length;
  for (const p of P.projectsFromRaw(research())) assert.equal(proj.importProject({ format: P.FORMAT, name: p.name, data: p.data }).ok, true);
  assert.equal(proj.list().length, before + 2);
  assert.equal(JSON.parse(ls.getItem("spl.draft.v1")).question, "Mine");
});

test("a large project (about 20 MB of source text, four times the old limit) is stored and read back intact", async () => {
  const big = JSON.stringify({ question: "Large archive", sourceText: "[DOC-01: big.txt]\n" + "Ìgbò ọ̀rọ̀ — colonial record. ".repeat(700000) });
  const b = memBackend(), c = S.makeCache({}, b, {});
  c.setItem("spl.draft.v1", big);
  await c.flush();
  assert.equal(b.m.get("spl.draft.v1").length, big.length);
  assert.ok(big.length > 20e6);
});
