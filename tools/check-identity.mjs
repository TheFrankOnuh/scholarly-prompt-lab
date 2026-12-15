// Scholarly Prompt Lab is permanent scholarly infrastructure: the software, its documentation, demonstrations, metadata,
// screenshots and tests carry no names, branding or dates of a particular event or institution.
// Run: node tools/check-identity.mjs   (exits 1 and lists the lines if anything is found)
//
// Exceptions, each with its reason:
// - CHANGELOG.md: the historical record of what earlier versions shipped is not rewritten.
// - docs/consolidation/: the audit that recorded what was removed, and where.
// - teaching-legacy.js and tests/teaching-legacy.test.js: renaming a demonstration saved by version 1.11.0 requires
//   recognising its earlier identifiers.
// Git history and archived releases are never rewritten.
import { execFileSync } from "node:child_process";
const TERMS = /spark|symposium|lethbridge|uleth|workshop|\?ref=harvard|WRIT 1000/i;
const EXCEPT = [/^CHANGELOG\.md$/, /^docs\/consolidation\//, /^teaching-legacy\.js$/, /^tests\/teaching-legacy\.test\.js$/, /^tools\/check-identity\.mjs$/, /^vendor\//];
const files = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean)
  .filter((f) => !EXCEPT.some((r) => r.test(f)) && !/\.(png|jpe?g|gif|woff2?|ico|pdf)$/i.test(f));
const hits = [];
import { readFileSync } from "node:fs";
for (const f of files) {
  if (TERMS.test(f)) { hits.push(f + ": file name"); continue; }
  let text; try { text = readFileSync(f, "utf8"); } catch { continue; }
  text.split("\n").forEach((line, i) => { if (TERMS.test(line)) hits.push(f + ":" + (i + 1) + ": " + line.trim().slice(0, 140)); });
}
if (hits.length) { console.error("Event- or institution-specific references found:\n" + hits.join("\n")); process.exit(1); }
console.log("No event- or institution-specific references in " + files.length + " tracked text files (exceptions: " + EXCEPT.length + ", listed in this file).");
