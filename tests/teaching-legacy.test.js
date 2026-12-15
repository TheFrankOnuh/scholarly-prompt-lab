// Renaming the demonstration saved by version 1.11.0 (teaching-legacy.js). This file, with teaching-legacy.js, is the only
// place where the demonstration's earlier names appear, because a migration test has to build what it migrates.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
global.window = global.window || {};
global.self = global.window;
for (const f of ["theories.js", "disciplines.js", "community.js", "procedures.js", "data.js", "protocol.js", "teaching-uc003.js", "teaching-core.js", "teaching-analysis.js", "teaching-reports.js", "teaching-library.js"]) require(path.join(root, f));
const W = global.window;
const T = W.LAB_TEACHING, A = W.LAB_TEACHING_ANALYSIS, R = W.LAB_TEACHING_REPORTS, LIB = W.LAB_TEACHING_LIBRARY, P = W.LAB_PROTOCOL;
const UC3 = W.LAB_TEACHING_CASES["SPL-UC-003"].record;
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const conv = () => ({ turns: JSON.parse(JSON.stringify(UC3.turns)), claims: JSON.parse(JSON.stringify(UC3.claims)), decisions: JSON.parse(JSON.stringify(UC3.decisions)) });

/* ---------- the research side is untouched ---------- */
test("a demonstration saved by version 1.11.0 is renamed in place, keeping changes made in it; genuine records are never renamed", () => {
  global.self = global.self || global;
  require(path.join(__dirname, "..", "teaching-legacy.js"));
  const LEG = global.self.LAB_TEACHING_LEGACY;
  // rebuild the 1.11.0 demonstration from the present one, by the inverse of the renaming
  const now = LIB.buildDemonstration(T, A, P, "1.11.0");
  let old = JSON.stringify(now)
    .replace(/SPL-S-20261005-DEM([A-D])/g, "SPL-S-20270405-SPK$1").replace(/"TA-DEMO"/g, '"TA-SPARK27"').replace(/\b(CV|ST|WB)-DEMO([A-D])\b/g, "$1-SPARK$2")
    .replace(/"CO-DEMO"/g, '"CO-SPARK"').replace(/"DEMONSTRATION"/g, '"SPARK-2027"').replace(/Teaching Demonstration: Student/g, "Spark 2027 demonstration: Student")
    .replace(/Teaching Demonstration dataset/g, "Spark 2027 demonstration dataset").replace(/"DEMO 100"/g, '"SPARK 2027"').replace(/"2026-10-0([1-5])T/g, '"2027-04-0$1T').replace(/"2026-09-28T/g, '"2027-03-29T');
  old = JSON.parse(old);
  old.students[0].notes = "A note an instructor added while rehearsing.";
  assert.ok(LEG.isLegacy(old));
  const m = LEG.migrateDemo(old, "2026-12-15T00:00:00.000Z");
  assert.equal(m.migrated, true);
  const s = JSON.stringify(m.workspace);
  assert.ok(!/SPARK|Spark|2027-04/.test(s), "no earlier name or event date remains");
  assert.equal(m.workspace.students[0].notes, "A note an instructor added while rehearsing.", "changes made in the demonstration are kept");
  assert.ok(m.workspace.activities.some((a) => a.id === "TA-DEMO" && a.library === "DEMONSTRATION"));
  assert.equal(m.workspace.log.at(-1).type, "demo_renamed");
  assert.equal(T.normaliseWorkspace(m.workspace).ok, true);
  // a submission made from the earlier demonstration still reaches the renamed activity
  const sub = LEG.upgradeFile({ kind: "spl-teaching-submission", activityId: "TA-SPARK27", work: {} });
  assert.equal(sub.upgraded, true); assert.equal(sub.file.activityId, "TA-DEMO");
  // a genuine workspace, even one using similar words, is never renamed
  const genuine = T.emptyWorkspace("genuine"); T.addCourse(genuine, { code: "SPARK 2027", title: "A course of my own" });
  assert.equal(LEG.migrateDemo(genuine).migrated, false);
  assert.equal(LEG.upgradeFile({ activityId: "TA-123", note: "SPARK 2027" }).upgraded, false);
  assert.equal(LEG.migrateDemo(now).migrated, false, "a current demonstration is left alone");
});
