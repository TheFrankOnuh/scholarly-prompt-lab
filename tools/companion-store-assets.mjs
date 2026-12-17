// Makes the Chrome Web Store images for the SPL Research Companion from the real extension, with synthetic content:
// four 1280x800 screenshots, the 440x280 small promotional tile and the 1400x560 marquee (sizes from
// https://developer.chrome.com/docs/webstore/images). No AI provider's interface is shown or imitated.
// Run (needs Playwright and a local server at the repository root on port 8765):
//   node tools/companion-store-assets.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");   // NODE_PATH is honoured this way
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXT = path.join(ROOT, "extension"), OUT = path.join(ROOT, "docs", "extension", "store");
fs.mkdirSync(OUT, { recursive: true });
// the Lab's own typefaces, embedded so that the composed pages use them (Latin only is needed here)
const face = (fam, file, weight, style) => '@font-face{font-family:"' + fam + '";font-style:' + (style || "normal") + ';font-weight:' + weight + ';src:url(data:font/woff2;base64,' + fs.readFileSync(path.join(EXT, "fonts", file)).toString("base64") + ') format("woff2")}';
const fontCss = [face("Source Serif 4", "source-serif-4-normal-400-700-latin.woff2", "400 700"), face("IBM Plex Sans", "ibm-plex-sans-normal-400-latin.woff2", 400), face("IBM Plex Sans", "ibm-plex-sans-normal-500-latin.woff2", 500), face("IBM Plex Sans", "ibm-plex-sans-normal-600-latin.woff2", 600)].join("\n");

const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "splc-store-")), { channel: "chromium", headless: true, args: ["--disable-extensions-except=" + EXT, "--load-extension=" + EXT] });
let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent("serviceworker");
const id = sw.url().split("/")[2];
const p = await ctx.newPage(); p.on("dialog", (d) => d.accept());
await p.setViewportSize({ width: 420, height: 760 });
await p.goto("chrome-extension://" + id + "/sidepanel.html");
await p.check("#consentBox"); await p.click("text=Continue");
// the main way in: an entire conversation, copied by the researcher and pasted once (generic speaker labels: no
// provider's interface or copy format is shown)
await p.fill("#stProj", "Declarations study");
const convo = [["Compare the equality clause of DOC-01 with DOC-02. Quote each passage you rely on.", "DOC-02 repeats the clause of DOC-01 and extends it: “all men and women are created equal” (DOC-02 P1), against “all men are created equal” (DOC-01 P1). [Synthetic example response]"],
  ["What does DOC-01 P1 itself say about women? Quote it.", "DOC-01 P1 does not mention women. Its wording is “all men are created equal”. [Synthetic example response]"]];
for (let i = 3; i <= 24; i++) convo.push(["Follow-up question " + i + " on the two declarations. [Synthetic example]", "Synthetic example response " + i + "."]);
// first, a synthetic conversation printed to PDF (tests/fixtures/pdf/), previewed but not imported
await p.setInputFiles("#convFile", path.join(ROOT, "tests", "fixtures", "pdf", "synthetic-chatgpt-10.pdf")); await p.waitForSelector("#importConv");
await p.evaluate(() => document.getElementById("pvSummary").scrollIntoView({ block: "start" }));
const s0 = path.join(os.tmpdir(), "splc-0.png"); await p.screenshot({ path: s0 });
await p.fill("#pasteBox", convo.map(([q, a]) => "User: " + q + "\nAssistant: " + a).join("\n")); await p.waitForTimeout(600);
await p.fill("#pvTitle", "Equality clauses: conversation 1");
await p.evaluate(() => window.scrollTo(0, 0));
const s1 = path.join(os.tmpdir(), "splc-1.png"); await p.screenshot({ path: s1 });
await p.click("#importConv"); await p.waitForTimeout(800);
await p.click("#card-T002 > details > summary");
await p.locator("#card-T002").locator('summary:has-text("Mark a claim")').click();
await p.locator("#card-T002").locator('button:has-text("Mark")').click(); await p.waitForTimeout(200);
await p.click('summary:has-text("Record how it developed")');
const dev = p.locator('details:has(summary:has-text("Record how it developed"))').last();
await dev.locator("select").first().selectOption("challenged"); await dev.locator("select").nth(1).selectOption("T003");
await dev.locator('button:has-text("Record")').click(); await p.waitForTimeout(200);
await p.evaluate(() => { const d = [...document.querySelectorAll("details")].find((x) => /Claims marked/.test(x.textContent)); if (d) { d.open = true; d.scrollIntoView(); } });
await p.screenshot({ path: path.join(os.tmpdir(), "splc-2.png") });
await p.check("#rvOk"); await p.waitForTimeout(200);
await p.evaluate(() => document.querySelector("#rvOk").scrollIntoView({ block: "center" }));
const s3 = path.join(os.tmpdir(), "splc-3.png"); await p.screenshot({ path: s3 });

// the import: a synthetic export in the ChatGPT format, two conversations, one selected after a search
const mk = (id, title, q, ans, t0) => ({ id, title, create_time: t0, update_time: t0 + 60, current_node: id + "a", mapping: {
  [id + "r"]: { id: id + "r", parent: null, children: [id + "q"], message: null },
  [id + "q"]: { id: id + "q", parent: id + "r", children: [id + "a"], message: { author: { role: "user" }, create_time: t0 + 1, content: { content_type: "text", parts: [q] }, metadata: {} } },
  [id + "a"]: { id: id + "a", parent: id + "q", children: [], message: { author: { role: "assistant" }, create_time: t0 + 2, content: { content_type: "text", parts: [ans] }, metadata: {} } } } });
const expFile = path.join(os.tmpdir(), "conversations.json");
fs.writeFileSync(expFile, JSON.stringify([mk("c1", "Equality clauses in two declarations", "Compare the equality clauses. [Synthetic example]", "Synthetic example response.", 1765800000),
  mk("c2", "Colonial records of the 1929 Women's War", "How do the records name the events? [Synthetic example]", "Synthetic example response.", 1765700000),
  mk("c3", "Travel plans", "Synthetic unrelated conversation.", "Synthetic.", 1765600000)]));
await p.click('summary:has-text("Import Official Data Export")');
await p.setInputFiles("#exFile", expFile); await p.waitForSelector("#exList");
await p.fill("#exSearch", "records"); await p.waitForTimeout(150); await p.check("#ex-1");
await p.evaluate(() => document.querySelector("summary.way-title").scrollIntoView());
const s4 = path.join(os.tmpdir(), "splc-4.png"); await p.screenshot({ path: s4 });
const b64 = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const frame = (w, h, title, lines, img, note) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fontCss}
body{margin:0;width:${w}px;height:${h}px;display:flex;align-items:center;gap:56px;padding:0 72px;box-sizing:border-box;background:#f8f6f0;color:#1f2a30;font-family:"IBM Plex Sans",system-ui,sans-serif}
.t{flex:1}.k{font:600 18px "IBM Plex Sans";color:#17434d;margin:0 0 14px}h1{font:600 46px/1.12 "Source Serif 4",Georgia,serif;margin:0 0 22px}
p{font-size:21px;line-height:1.5;margin:0 0 12px;color:#33424a}.n{font-size:15px;color:#56626a;margin-top:26px}
img{height:${h - 80}px;border:1px solid #dcd6c8;box-shadow:0 8px 30px rgba(0,0,0,.08);background:#fff}</style></head><body>
<div class="t"><p class="k">Scholarly Prompt Lab · Research Companion</p><h1>${title}</h1>${lines.map((l) => "<p>" + l + "</p>").join("")}${note ? '<p class="n">' + note + "</p>" : ""}</div>${img ? '<img src="' + b64(img) + '" alt="">' : ""}</body></html>`;
const render = async (html, w, h, file) => { const q = await ctx.newPage(); await q.setViewportSize({ width: w, height: h }); await q.setContent(html); await q.waitForTimeout(300); await q.screenshot({ path: path.join(OUT, file) }); await q.close(); };
await render(frame(1280, 800, "Import a conversation in one step.", ["Print it to PDF (Ctrl+P), save the page, or copy it, then drop the file or paste. Every recoverable prompt and response is imported with one click.", "Messages the source does not contain are reported as missing, never filled in. Keep a partial record, or import a fuller source as a separate session."], s0, "Synthetic example PDF."), 1280, 800, "screenshot-1-import-conversation.png");
await render(frame(1280, 800, "Import from an official data export.", ["Choose the file ChatGPT or Claude lets you download, search it on your computer, and import the conversations you select, or all of them.", "Each keeps the service's own timestamps, models and branches."], s4, "Synthetic example file."), 1280, 800, "screenshot-2-import.png");
await render(frame(1280, 800, "Mark knowledge claims for Claim History.", ["Mark a passage in a response and record, in your own words, how it was challenged, revised or supported.", "The Companion never classes a claim as accepted, rejected or verified."], path.join(os.tmpdir(), "splc-2.png"), "Synthetic example."), 1280, 800, "screenshot-3-claims.png");
await render(frame(1280, 800, "Review, redact, then export or transfer.", ["Nothing leaves your browser until you approve a session and export it, or transfer it to Scholarly Prompt Lab.", "Each record keeps its provenance: how it was obtained, when, and what it cannot establish."], s3, "Synthetic example."), 1280, 800, "screenshot-4-review.png");
await render(frame(440, 280, "Research Companion", ["The prompt as method."], null).replace("font:600 46px", "font:600 34px").replace("gap:56px;padding:0 72px", "gap:0;padding:0 32px"), 440, 280, "promo-small-440x280.png");
await render(frame(1400, 560, "Scholarly Prompt Lab — Research Companion", ["Open-source scholarly software for documenting AI-assisted inquiry and preserving its provenance, for examination in Scholarly Prompt Lab.", "Free and open-source. Local-first. The prompt as method."], null), 1400, 560, "promo-marquee-1400x560.png");
fs.copyFileSync(path.join(EXT, "icons", "icon-128.png"), path.join(OUT, "store-icon-128.png"));
await ctx.close();
console.log("Store images written to " + OUT);
