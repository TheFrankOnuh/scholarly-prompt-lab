/* Scholarly Prompt Lab: renaming records made by an earlier version of the Teaching Demonstration.
   Version 1.11.0 shipped the fictional demonstration under the name of the event it was first prepared for. From
   version 1.12.0 it is the Teaching Demonstration. A browser that opened the demonstration in 1.11.0 keeps that
   workspace, and instructors or students may hold activity packages and submission files made from it.

   This file recognises those earlier identifiers and labels and renames them, keeping every change a user made
   (answers, judgements, notes). It is the only place in the Lab where the earlier names appear, because a
   migration has to recognise what it migrates. Only the demonstration's own fictional records are renamed;
   genuine teaching records are never changed. */
(function (root) {
  "use strict";
  var OLD = "SPARK";                            // the earlier identifier stem
  var OLD_NAME = "Spark";                       // and the earlier name
  var RULES = [
    [/SPL-S-20270405-SPK([A-D])/g, "SPL-S-20261005-DEM$1"],
    [new RegExp("\\bTA-" + OLD + "27\\b", "g"), "TA-DEMO"],
    [new RegExp("\\b(CV|ST|WB)-" + OLD + "([A-D])\\b", "g"), "$1-DEMO$2"],
    [new RegExp("\\bCO-" + OLD + "\\b", "g"), "CO-DEMO"],
    [new RegExp(OLD + "-2027", "g"), "DEMONSTRATION"],
    [new RegExp(OLD_NAME + " 2027 demonstration: Student", "g"), "Teaching Demonstration: Student"],
    [new RegExp(OLD_NAME + " 2027 demonstration dataset", "g"), "Teaching Demonstration dataset"],
    [new RegExp(OLD_NAME + " Teaching Symposium workshop \\(demonstration\\)", "g"), "Teaching Demonstration (fictional course)"],
    [new RegExp(OLD + " 2027", "g"), "DEMO 100"],
    [/"April 2027"/g, "\"Demonstration term\""],
    [/"Workshop demonstration"/g, "\"Teaching Demonstration (fictional course)\""],
    [/"Workshop facilitator"/g, "\"Demonstration facilitator\""],
    [/"45-minute workshop"/g, "\"45-minute session\""],
    [/constructed for the workshop/g, "constructed for the demonstration"],
    // the demonstration's own timeline (fictional dates), moved off the event's dates
    [/"2027-04-0([1-5])T/g, "\"2026-10-0$1T"],
    [/"2027-03-29T/g, "\"2026-09-28T"]
  ];
  // The demonstration workspace is recognised by its earlier names. A file is recognised only by the demonstration's
  // own identifiers, so that a genuine course or activity that happens to use similar words is never renamed.
  var MARK = new RegExp(OLD + "|" + OLD_NAME + " 2027");
  var FILE_MARK = new RegExp("\"(TA-" + OLD + "27|" + OLD + "-2027|CV-" + OLD + "[A-D])\"");
  function isLegacy(o) { try { return MARK.test(JSON.stringify(o)); } catch (e) { return false; } }
  function isLegacyFile(o) { try { return FILE_MARK.test(JSON.stringify(o)); } catch (e) { return false; } }
  function rename(o) {
    var s = JSON.stringify(o);
    RULES.forEach(function (r) { s = s.replace(r[0], r[1]); });
    return JSON.parse(s);
  }
  // the demonstration workspace saved in this browser by version 1.11.0
  function migrateDemo(ws, at) {
    if (!ws || ws.kind !== "demo" || !isLegacy(ws)) return { migrated: false, workspace: ws };
    var out = rename(ws);
    if (Array.isArray(out.log)) out.log.push({ at: at || new Date().toISOString(), type: "demo_renamed", detail: "Renamed to the Teaching Demonstration (version 1.12.0); changes made in the demonstration were kept." });
    return { migrated: true, workspace: out };
  }
  // an activity package or submission file made from that demonstration
  function upgradeFile(o) { return isLegacyFile(o) ? { upgraded: true, file: rename(o) } : { upgraded: false, file: o }; }

  // the demonstration's area in version 1.11.0, for links saved then (#teach-overview-spark)
  var AREAS = { spark: "demonstration" };

  root.LAB_TEACHING_LEGACY = { AREAS: AREAS, migrateDemo: migrateDemo, upgradeFile: upgradeFile, isLegacy: isLegacy, isLegacyFile: isLegacyFile };
})(typeof self !== "undefined" ? self : globalThis);
