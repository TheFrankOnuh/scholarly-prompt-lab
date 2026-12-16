// Benchmarks PDF conversation import in the SPL Research Companion (unpacked, in Chromium), on SYNTHETIC printed
// conversations of the sizes given, and checks every result against the fixture's ground truth.
//   NODE_PATH=$(npm root -g) node tools/benchmark-pdf-import.mjs 10 50 100 250 500 [--file genuine.pdf]
// Measures: time from choosing the file to the preview, and to the import; peak memory of all browser processes
// (resident set size, sampled every 100 ms); the longest pause of the panel's main thread (a timer every 50 ms); the
// size the session takes in the extension's storage. Prints JSON. Nothing is sent anywhere.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { make } from "./make-pdf-fixtures.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXT = path.join(ROOT, "extension");
const args = process.argv.slice(2);
const fileArg = args.includes("--file") ? args[args.indexOf("--file") + 1] : null;
const sizes = args.filter((a, i) => /^\d+$/.test(a) && args[i - 1] !== "--file").map(Number);

function rssOf(dir) {
  try { return execSync("ps -eo rss=,args=", { encoding: "utf8", maxBuffer: 1 << 24 }).split("\n").filter((l) => l.includes(dir)).reduce((a, l) => a + (parseInt(l, 10) || 0), 0) * 1024; } catch (e) { return 0; }
}
const plain = (md) => md.replace(/\*\*/g, "").replace(/`/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s*- /gm, "").replace(/\s+/g, " ").trim();

async function run(pdfPath, truth) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "splc-bench-"));
  const ctx = await chromium.launchPersistentContext(dir, { channel: "chromium", headless: true, args: ["--disable-extensions-except=" + EXT, "--load-extension=" + EXT] });
  let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent("serviceworker");
  const id = sw.url().split("/")[2];
  const p = await ctx.newPage();
  await p.goto("chrome-extension://" + id + "/sidepanel.html");
  await p.check("#consentBox"); await p.click("text=Continue"); await p.waitForSelector("#convFile", { state: "attached" });
  await p.evaluate(() => { window.__lag = 0; let last = performance.now(); setInterval(() => { const n = performance.now(); window.__lag = Math.max(window.__lag, n - last - 50); last = n; }, 50); });
  const base = rssOf(dir); let peak = base; const sampler = setInterval(() => { peak = Math.max(peak, rssOf(dir)); }, 100);
  // times are taken inside the page: from the file being chosen to the preview, and from the click to "Imported"
  const previewP = p.evaluate(() => new Promise((res) => {
    let t0 = 0; document.getElementById("convFile").addEventListener("change", () => { t0 = performance.now(); }, { capture: true, once: true });
    const mo = new MutationObserver(() => { if (t0 && (document.getElementById("importConv") || document.querySelector("#pastePreview .status.err"))) { mo.disconnect(); res(Math.round(performance.now() - t0)); } });
    mo.observe(document.body, { subtree: true, childList: true });
  }));
  await p.setInputFiles("#convFile", pdfPath);
  const previewMs = await previewP;
  const facts = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll("dl.facts dt")].map((dt) => [dt.textContent, dt.nextElementSibling.textContent])));
  const importMs = await p.evaluate(() => new Promise((res) => {
    const t1 = performance.now();
    const mo = new MutationObserver(() => { const st = document.getElementById("status"); if (st && /Imported:/.test(st.textContent)) { mo.disconnect(); res(Math.round(performance.now() - t1)); } });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true });
    document.getElementById("importConv").click();
  }));
  clearInterval(sampler); peak = Math.max(peak, rssOf(dir));
  const lag = await p.evaluate(() => window.__lag);
  const s = await sw.evaluate(async () => { const { activeId } = await chrome.storage.local.get("activeId"); return self.SPLC.db.get(activeId); });
  const stored = Buffer.byteLength(JSON.stringify(s));
  // the transcript as imported, with the gaps in their places
  const seq = [];
  const byId = {}; s.gaps.forEach((g) => { (byId[g.after_turn || "start"] = byId[g.after_turn || "start"] || []).push(g); });
  (byId.start || []).forEach((g) => { for (let k = 0; k < (g.count || 1); k++) seq.push({ gap: true }); });
  s.turns.forEach((t) => { seq.push(t); (byId[t.turnId] || []).forEach((g) => { for (let k = 0; k < (g.count || 1); k++) seq.push({ gap: true }); }); });
  const out = { file: path.basename(pdfPath), previewMs, importMs, peakMemoryMB: Math.round((peak) / 1048576), memoryIncreaseMB: Math.round((peak - base) / 1048576), longestMainThreadPauseMs: Math.round(lag), storedSessionMB: +(stored / 1048576).toFixed(2), facts };
  if (truth) {
    const expectRoles = truth.turns.map((t) => t.kind === "missing" || t.kind === "image" ? "gap" : t.role);
    const gotRoles = seq.map((t) => t.gap ? "gap" : t.role);
    let textOk = 0, textAll = 0, codeOk = 0, codeAll = 0, tableOk = 0, tableAll = 0, linkOk = 0, linkAll = 0, k = 0;
    truth.turns.forEach((tt) => {
      const g = seq[k++]; if (!g || g.gap) return;
      const txt = plain(g.text);
      (tt.paras || []).forEach((x) => { textAll++; if (txt.includes(x)) textOk++; });
      if (tt.code) { codeAll++; if (g.text.includes("```\n" + tt.code.join("\n") + "\n```")) codeOk++; }
      if (tt.table) { tableAll++; if (tt.table.every((r) => g.text.includes("| " + r.join(" | ") + " |"))) tableOk++; }
      if (tt.link) { linkAll++; if (g.text.includes("[" + tt.link.text + "](" + tt.link.url + ")")) linkOk++; }
    });
    out.check = {
      pages: truth.pages, interactions: truth.interactions, markersExpected: truth.turns.length,
      sequenceMatches: JSON.stringify(expectRoles) === JSON.stringify(gotRoles), turnsImported: s.turns.length, gapsRecorded: seq.filter((x) => x.gap).length,
      gapsExpected: expectRoles.filter((x) => x === "gap").length, paragraphsKept: textOk + "/" + textAll, codeBlocksExact: codeOk + "/" + codeAll, tablesExact: tableOk + "/" + tableAll, linksKept: linkOk + "/" + linkAll
    };
  }
  await ctx.close();
  fs.rmSync(dir, { recursive: true, force: true });
  return out;
}

const results = [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "splc-fixtures-"));
for (const n of sizes) {
  const f = path.join(tmp, "synthetic-" + n + ".pdf");
  const m = await make(n, f);
  const truth = JSON.parse(fs.readFileSync(f.replace(/\.pdf$/, ".truth.json"), "utf8"));
  const r = await run(f, truth); r.bytes = m.bytes; results.push(r);
  console.error(n + " pages: preview " + r.previewMs + " ms, import " + r.importMs + " ms, peak " + r.peakMemoryMB + " MB, pause " + r.longestMainThreadPauseMs + " ms, sequence " + (r.check && r.check.sequenceMatches));
}
if (fileArg) results.push(await run(fileArg, null));
const cpu = (() => { try { return execSync("lscpu", { encoding: "utf8" }).split("\n").filter((l) => /Model name|^CPU\(s\)/.test(l)).map((l) => l.replace(/\s+/g, " ").trim()).join("; "); } catch (e) { return os.cpus()[0].model; } })();
console.log(JSON.stringify({ environment: { cpu, memoryGB: Math.round(os.totalmem() / 1073741824), os: os.type() + " " + os.release(), browser: "Chromium " + (await (async () => { const b = await chromium.launch(); const v = b.version(); await b.close(); return v; })()) + " (headless)", node: process.version }, results }, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
