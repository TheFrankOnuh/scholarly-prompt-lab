// Packages the SPL Research Companion for the Chrome Web Store, reproducibly.
//   node tools/package-extension.mjs           a package for testing (allows a copy of the Lab on localhost)
//   node tools/package-extension.mjs --store   the package to submit: only the published Lab may collect transfers
//   node tools/package-extension.mjs --unpacked  the test build inside one folder, to extract and load with
//                                               "Load unpacked" (for example on Windows)
// Writes dist/spl-research-companion-<version>[-store].zip and prints its SHA-256. The same sources give the same file:
// entries are sorted, their times fixed, and extra file attributes left out (needs the zip command).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "extension");
const store = process.argv.includes("--store");
const unpacked = process.argv.includes("--unpacked");
const manifest = JSON.parse(fs.readFileSync(path.join(SRC, "manifest.json"), "utf8"));
if (store) manifest.externally_connectable.matches = manifest.externally_connectable.matches.filter((m) => m.startsWith("https://"));
const top = unpacked ? "spl-research-companion-" + manifest.version : "";
const tmp0 = fs.mkdtempSync(path.join(os.tmpdir(), "splc-pkg-")), tmp = path.join(tmp0, top);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(SRC).map((f) => path.relative(SRC, f)).filter((f) => !/(^|\/)\.|\.md$/.test(f) && !f.startsWith("src/inactive/")).sort();
for (const f of files) {
  const to = path.join(tmp, f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (f === "manifest.json") fs.writeFileSync(to, JSON.stringify(manifest, null, 2) + "\n"); else fs.copyFileSync(path.join(SRC, f), to);
  fs.utimesSync(to, new Date("2026-01-01T00:00:00Z"), new Date("2026-01-01T00:00:00Z"));
}
fs.mkdirSync(path.join(ROOT, "dist"), { recursive: true });
const out = path.join(ROOT, "dist", "spl-research-companion-" + manifest.version + (store ? "-store" : unpacked ? "-unpacked" : "") + ".zip");
fs.rmSync(out, { force: true });
execFileSync("zip", ["-X", "-q", "-9", out, ...files.map((f) => (top ? top + "/" : "") + f)], { cwd: tmp0, env: Object.assign({}, process.env, { TZ: "UTC" }) });
fs.rmSync(tmp0, { recursive: true, force: true });
const sha = crypto.createHash("sha256").update(fs.readFileSync(out)).digest("hex");
console.log(path.relative(ROOT, out) + "  " + files.length + " files  " + (fs.statSync(out).size / 1024).toFixed(0) + " KB\nSHA-256 " + sha);
