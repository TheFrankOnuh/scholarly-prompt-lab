// Verifies a packaged SPL Research Companion before submission:
//   node tools/verify-extension-package.mjs dist/spl-research-companion-0.1.0-store.zip
// Checks the manifest (Manifest V3, exactly the four permissions, no host permissions of any kind, no content scripts,
// no web-accessible resources, private windows not allowed, transfers limited to the published Lab in a store build),
// the files (only the extension's own pages, scripts, styles, icons and fonts; no inactive capture logic, tests,
// documentation or third-party code), and the code (no eval, no code built from strings, no remote scripts, no network
// requests). Prints the SHA-256 of the package. Exits 1 if anything fails. Needs the unzip command.
import fs from "node:fs";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
const zip = process.argv[2];
if (!zip || !fs.existsSync(zip)) { console.error("usage: node tools/verify-extension-package.mjs <package.zip>"); process.exit(2); }
const store = /-store\.zip$/.test(zip);
const raw = execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" }).split("\n").filter(Boolean);
// the unpacked test build keeps every file inside one folder, to extract and load as it is
const top = raw.every((f) => f.startsWith(raw[0].split("/")[0] + "/")) && !raw.includes("manifest.json") ? raw[0].split("/")[0] + "/" : "";
const list = raw.map((f) => f.slice(top.length)).filter(Boolean);
const read = (f) => execFileSync("unzip", ["-p", zip, top + f], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const problems = [], ok = [];
const expect = (cond, good, bad) => (cond ? ok.push(good) : problems.push(bad));

const m = JSON.parse(read("manifest.json"));
expect(m.manifest_version === 3, "Manifest V3", "not Manifest V3");
expect(JSON.stringify([...(m.permissions || [])].sort()) === JSON.stringify(["activeTab", "contextMenus", "sidePanel", "storage"]), "permissions: activeTab, contextMenus, sidePanel, storage", "unexpected permissions: " + JSON.stringify(m.permissions));
for (const k of ["host_permissions", "optional_host_permissions", "optional_permissions", "content_scripts", "web_accessible_resources", "declarative_net_request", "chrome_url_overrides"]) expect(!(k in m), "no " + k, "manifest has " + k);
expect(m.incognito === "not_allowed", "private windows not allowed", "incognito is not \"not_allowed\"");
expect(/script-src 'self'/.test((m.content_security_policy || {}).extension_pages || ""), "content security policy: script-src 'self'", "no strict content security policy");
const matches = (m.externally_connectable || {}).matches || [];
expect(store ? JSON.stringify(matches) === JSON.stringify(["https://thefrankonuh.github.io/scholarly-prompt-lab/*"]) : matches.every((x) => /^(https:\/\/thefrankonuh\.github\.io\/scholarly-prompt-lab\/\*|http:\/\/(localhost|127\.0\.0\.1)\/\*)$/.test(x)),
  "transfers only to the published Lab" + (store ? "" : " (and localhost, test build)"), "unexpected externally_connectable: " + JSON.stringify(matches));
expect(m.minimum_chrome_version && Number(m.minimum_chrome_version) >= 116, "Chrome " + m.minimum_chrome_version + " or later", "minimum Chrome version missing or below 116");
expect((m.description || "").length <= 132, "description of " + (m.description || "").length + " characters (limit 132)", "description longer than 132 characters");

const allowed = /^(manifest\.json|sidepanel\.(html|js|css)|welcome\.html|src\/background\.js|src\/shared\/(session|record|redact|db|protocol|zip|paste-reader)\.js|icons\/icon-(16|32|48|128)\.png|fonts\/[a-z0-9.-]+\.(woff2|css|txt))$/i;
const stray = list.filter((f) => !f.endsWith("/") && !allowed.test(f));
expect(!stray.length, list.length + " files, all expected", "unexpected files: " + stray.join(", "));
expect(!list.some((f) => /inactive|test|node_modules|vendor|\.md$/i.test(f)), "no inactive capture logic, tests, documentation or third-party code", "package contains inactive, test, documentation or third-party files");

for (const f of list.filter((x) => /\.(js|html)$/.test(x))) {
  const t = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  if (/\beval\s*\(|new\s+Function\s*\(|setTimeout\s*\(\s*["'`]|setInterval\s*\(\s*["'`]/.test(t)) problems.push(f + ": builds code from strings");
  if (/<script[^>]+src=["']https?:/i.test(t) || /importScripts\s*\(\s*["'`]https?:/.test(t)) problems.push(f + ": loads a remote script");
  if (/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|navigator\.sendBeacon/.test(t)) problems.push(f + ": makes network requests");
  if (/chrome\.scripting|executeScript|insertCSS/.test(t)) problems.push(f + ": injects code into pages");
}
ok.push("no eval, no code from strings, no remote scripts, no network requests, no injection into pages");

const sha = crypto.createHash("sha256").update(fs.readFileSync(zip)).digest("hex");
console.log((problems.length ? "FAILED: " : "Verified: ") + zip + "\nSHA-256 " + sha + "\n" + ok.map((x) => "  ok   " + x).join("\n") + (problems.length ? "\n" + problems.map((x) => "  FAIL " + x).join("\n") : ""));
process.exit(problems.length ? 1 : 0);
