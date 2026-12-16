// Synthetic printed conversations for testing the PDF conversation reader (pdf-conversation.js).
// Every word is synthetic. The layout imitates what Chrome prints for a ChatGPT conversation (December 2026): a
// speaker label in a narrow column, the message in a wider one, the browser's own header (date, title) and footer
// (address, "n/N"). The generator writes the PDF and a ground-truth JSON describing every turn, so that tests can
// check every speaker boundary, every missing body and every formatted element.
//   node tools/make-pdf-fixtures.mjs <pages> <out.pdf>      (needs Playwright's Chromium)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

// a turn plan for interaction i (1-based); the same i always gives the same content
export function plan(i) {
  const turns = [];
  const p = { role: "researcher", kind: "text", paras: ["Synthetic prompt " + i + ": compare DOC-01 and DOC-02 on clause " + i + "."] };
  if (i % 9 === 0) { p.kind = "attachment"; p.paras = []; p.file = "Synthetic notes " + i + ".txt"; }
  if (i % 11 === 0) { p.kind = "image"; p.paras = []; }
  if (i % 13 === 0 && p.kind === "text") p.kind = "text+image";   // the kinds never combine, so the ground truth stays exact
  turns.push(p);
  const a = { role: "ai", kind: "text", paras: [], list: null, code: null, table: null, link: null };
  if (i % 6 === 0) { a.kind = "missing"; turns.push(a); return turns; }
  a.heading = "Synthetic heading " + i;
  const long = i % 10 === 0 ? 14 : 2;
  for (let k = 1; k <= long; k++) a.paras.push("Synthetic paragraph " + k + " of answer " + i + ". It cites (Doe, 2021) and keeps notation such as E = mc² and x₁ + x₂ ≤ 10. " + "Further synthetic sentence " + k + ". ".repeat(1) + "This sentence makes the paragraph wrap across more than one printed line so that wrapped lines are tested.");
  if (i % 7 === 0) { a.paras.push("Quoted inside the answer, the phrase You said: is ordinary text here, not a speaker change."); a.paras.push("You said:"); }   // a label alone on a line, in the message column
  a.list = ["First synthetic point " + i, "Second synthetic point " + i];
  if (i % 3 === 0) a.code = ["def synthetic_" + i + "(x):", "    if x > " + i + ":", "        return x * 2", "    return x"];
  if (i % 5 === 0) a.table = [["Document", "Clause", "Status"], ["DOC-01", "P" + i, "Synthetic"], ["DOC-02", "P" + (i + 1), "Synthetic, with a longer cell that wraps onto a second line inside its column"]];
  if (i % 4 === 0) a.link = { text: "synthetic source " + i, url: "https://example.org/synthetic/" + i };
  turns.push(a);
  return turns;
}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function turnHtml(t) {
  const label = '<div class="label">' + (t.role === "ai" ? "ChatGPT said:" : "You said:") + "</div>";
  let body = "";
  if (t.role === "researcher") {
    if (t.kind === "attachment") body = '<div class="card"><b>' + esc(t.file) + '</b><br><span class="muted">Document</span></div>';
    else if (t.kind === "image") body = '<div class="thumb"></div>';
    else body = (t.kind === "text+image" ? '<div class="thumb"></div>' : "") + t.paras.map((x) => "<p>" + esc(x) + "</p>").join("");
    return '<div class="turn user">' + label + '<div class="body">' + body + "</div></div>";
  }
  if (t.kind === "missing") return '<div class="turn ai">' + label + '<div class="body"></div></div>';
  body += "<h3>" + esc(t.heading) + "</h3>" + t.paras.map((x) => "<p>" + esc(x) + "</p>").join("");
  if (t.link) body += '<p>See the <a href="' + t.link.url + '">' + esc(t.link.text) + "</a> for details.</p>";
  body += "<ul>" + t.list.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
  if (t.code) body += "<pre><code>" + esc(t.code.join("\n")) + "</code></pre>";
  if (t.table) body += "<table><thead><tr>" + t.table[0].map((c) => "<th>" + esc(c) + "</th>").join("") + "</tr></thead><tbody>" + t.table.slice(1).map((r) => "<tr>" + r.map((c) => "<td>" + esc(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table>";
  return '<div class="turn ai">' + label + '<div class="body">' + body + "</div></div>";
}
export function html(n) {
  const turns = []; for (let i = 1; i <= n; i++) turns.push(...plan(i));
  return { turns, html: `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Synthetic printed conversation</title><style>
  body { font-family: "Liberation Sans", Arial, sans-serif; font-size: 15px; line-height: 1.6; margin: 0 40px; color: #111; }
  .turn { margin: 22px 0; } .label { font-weight: 700; font-size: 12px; margin-bottom: 10px; }
  .body { margin-left: 30%; } .user .body p { margin: 0 0 12px; }
  h3 { font-size: 15px; margin: 8px 0; } p { margin: 0 0 14px; }
  pre { font-family: "Liberation Mono", "DejaVu Sans Mono", monospace; font-size: 13px; background: #f4f4f4; padding: 8px; white-space: pre; }
  table { border-collapse: collapse; font-size: 13px; width: 100%; } th, td { text-align: left; vertical-align: top; padding: 4px 12px 4px 0; border-bottom: 1px solid #ddd; width: 33%; }
  .card { border: 1px solid #ccc; border-radius: 12px; padding: 10px 14px; width: 260px; margin-left: auto; }
  .thumb { border: 1px solid #999; border-radius: 6px; width: 80px; height: 80px; margin-left: auto; margin-bottom: 8px; }
  .muted { color: #666; }
  </style></head><body>${turns.map(turnHtml).join("\n")}</body></html>` };
}
export async function make(pages, out, browser) {
  const own = !browser; browser = browser || await chromium.launch();
  const pg = await browser.newPage();
  // about 1.25 interactions fit on a printed page with this layout; adjusted once to reach the page count asked for
  let n = Math.max(1, Math.round(pages * 1.25)), pdf, count = 0, t;
  for (let attempt = 0; attempt < 4; attempt++) {
    t = html(n);
    await pg.setContent(t.html);
    pdf = await pg.pdf({ format: "Letter", landscape: true, margin: { top: "40px", bottom: "40px", left: "24px", right: "24px" }, printBackground: false, displayHeaderFooter: true,
      headerTemplate: '<div style="font-size:8px;width:100%;padding:0 24px;display:flex;justify-content:space-between"><span>12/16/26, 5:03 PM</span><span>Synthetic printed conversation</span><span></span></div>',
      footerTemplate: '<div style="font-size:8px;width:100%;padding:0 24px;display:flex;justify-content:space-between"><span>https://chatgpt.com/c/synthetic-0000</span><span><span class="pageNumber"></span>/<span class="totalPages"></span></span></div>' });
    count = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    if (count === pages) break;
    n = Math.max(1, Math.round(n * pages / count));
  }
  await pg.close(); if (own) await browser.close();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, pdf);
  fs.writeFileSync(out.replace(/\.pdf$/, ".truth.json"), JSON.stringify({ interactions: n, pages: count, turns: t.turns }, null, 1));
  return { interactions: n, pages: count, bytes: pdf.length };
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const r = await make(Number(process.argv[2] || 10), process.argv[3] || "tests/fixtures/pdf/synthetic-chatgpt-10.pdf");
  console.log(JSON.stringify(r));
}
