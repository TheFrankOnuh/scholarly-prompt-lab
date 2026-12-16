// The PDF conversation reader (pdf-conversation.js), with the bundled PDF.js, on a SYNTHETIC printed conversation
// (tests/fixtures/pdf/, made by tools/make-pdf-fixtures.mjs; every word synthetic). Each speaker boundary, missing
// body, attachment, quoted label, code block, table and link is checked against the fixture's ground truth.
// Genuine conversations are never committed: see docs/extension/PDF-IMPORT.md for the genuine acceptance results.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..");
global.self = global; global.window = global;
require(path.join(ROOT, "pdf-conversation.js"));
const PDF = global.SPL_PDF;

let lib = null;
async function pdfjs() {
  if (!lib) {
    lib = await import(path.join(ROOT, "vendor/pdfjs/pdf.min.mjs"));
    lib.GlobalWorkerOptions.workerSrc = path.join(ROOT, "vendor/pdfjs/pdf.worker.min.mjs");
  }
  return lib;
}
const FIX = path.join(ROOT, "tests/fixtures/pdf/synthetic-chatgpt-10.pdf");
const truth = JSON.parse(fs.readFileSync(FIX.replace(/\.pdf$/, ".truth.json"), "utf8"));
let result = null;
async function read() { if (!result) result = await PDF.read(await pdfjs(), new Uint8Array(fs.readFileSync(FIX))); return result; }
const plain = (md) => md.replace(/\*\*/g, "").replace(/`/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s*- /gm, "").replace(/\s+/g, " ").trim();

test("the bundled PDF.js is the pinned, unmodified 6.5.438 legacy build", () => {
  const crypto = require("node:crypto");
  const h = (f) => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
  assert.equal(h("vendor/pdfjs/pdf.min.mjs"), "522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42");
  assert.equal(h("vendor/pdfjs/pdf.worker.min.mjs"), "b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31");
  // the extension carries byte-identical copies of the reader and the library
  for (const [a, b] of [["pdf-conversation.js", "extension/src/shared/pdf-conversation.js"], ["vendor/pdfjs/pdf.min.mjs", "extension/vendor/pdfjs/pdf.min.mjs"], ["vendor/pdfjs/pdf.worker.min.mjs", "extension/vendor/pdfjs/pdf.worker.min.mjs"]])
    assert.ok(fs.readFileSync(path.join(ROOT, a)).equals(fs.readFileSync(path.join(ROOT, b))), b + " differs from " + a + ": run node tools/sync-extension-shared.mjs");
});

test("every speaker marker is found, in order, across page breaks, and none is invented", async () => {
  const r = await read();
  assert.equal(r.pages, truth.pages);
  assert.equal(r.markers.researcher + r.markers.ai, truth.turns.length);
  assert.deepEqual(r.turns.map((t) => t.role), truth.turns.map((t) => t.role));
  assert.equal(r.unattributed, 0);
  assert.equal(r.service, "ChatGPT");
  // page numbers never go backwards, and a turn may span pages
  r.turns.reduce((p, t) => { assert.ok(t.pages[0] >= p); return t.pages[1]; }, 1);
  assert.ok(r.turns.some((t) => t.pages[1] > t.pages[0]), "a message spanning pages stays one turn");
});

test("missing bodies, attachment cards and unprinted images are told apart, kept in place, never filled in", async () => {
  const r = await read();
  truth.turns.forEach((tt, i) => {
    const t = r.turns[i], where = "turn " + (i + 1);
    if (tt.kind === "missing") { assert.equal(t.status, "missing", where); assert.equal(t.text, "", where); }
    else if (tt.kind === "image") { assert.equal(t.status, "attachment-unprinted", where); assert.equal(t.text, "", where); }
    else if (tt.kind === "attachment") { assert.equal(t.status, "attachment", where); assert.match(plain(t.text), new RegExp(tt.file.replace(/\./g, "\\.") + " Document")); }
    else { assert.equal(t.status, "recovered", where); if (tt.kind === "text+image") assert.match(t.note, /box/, where); }
  });
  assert.equal(r.completeness, "incomplete");
  assert.match(r.warnings.join(" "), /nothing was added in their place/);
});

test("the wording of every recoverable message is kept, without print headers, footers or page numbers", async () => {
  const r = await read();
  truth.turns.forEach((tt, i) => {
    const got = plain(r.turns[i].text);
    (tt.paras || []).forEach((p) => assert.ok(got.includes(p.replace(/\s+/g, " ")), "turn " + (i + 1) + " lacks: " + p.slice(0, 60)));
    if (tt.heading) assert.ok(r.turns[i].text.startsWith("**" + tt.heading + "**"), "heading of turn " + (i + 1));
    (tt.list || []).forEach((x) => assert.ok(r.turns[i].text.includes("- " + x), "list item in turn " + (i + 1)));
  });
  const all = r.turns.map((t) => t.text).join("\n");
  assert.ok(!/synthetic-0000|\b\d+\/10\b|5:?03 PM/.test(all), "headers and footers removed");
  assert.equal(r.sourceUrl, "https://chatgpt.com/c/synthetic-0000");
  assert.equal(r.title, "Synthetic printed conversation");
});

test("code keeps its indentation, tables their rows and columns, links their address", async () => {
  const r = await read();
  truth.turns.forEach((tt, i) => {
    const t = r.turns[i].text;
    if (tt.code) assert.ok(t.includes("```\n" + tt.code.join("\n") + "\n```"), "code in turn " + (i + 1));
    if (tt.table) {
      assert.ok(t.includes("| " + tt.table[0].join(" | ") + " |\n| --- | --- | --- |"), "table header in turn " + (i + 1));
      tt.table.slice(1).forEach((row) => assert.ok(t.includes("| " + row.join(" | ") + " |"), "table row in turn " + (i + 1)));
    }
    if (tt.link) assert.ok(t.includes("[" + tt.link.text + "](" + tt.link.url + ")"), "link in turn " + (i + 1));
  });
});

test("a speaker label quoted inside a message stays text: position and size decide, not the words", async () => {
  const r = await read();
  const quoted = truth.turns.filter((t) => (t.paras || []).includes("You said:")).length;
  assert.ok(quoted >= 1);
  assert.equal(r.markers.quoted, quoted);
  truth.turns.forEach((tt, i) => { if ((tt.paras || []).includes("You said:")) assert.match(r.turns[i].text, /\n\nYou said:\n\n/); });
});

test("for the import preview: counts of markers and recovered messages are reported separately", async () => {
  const r = await read();
  const im = PDF.toImport(r, "synthetic.pdf");
  const missing = truth.turns.filter((t) => t.kind === "missing" || t.kind === "image").length;
  assert.equal(im.pdf.markers.researcher + im.pdf.markers.ai, truth.turns.length);
  assert.equal(im.counts.prompts + im.counts.responses, truth.turns.length - missing);
  assert.equal(im.turns.filter((t) => t.status === "missing" || t.status === "attachment-unprinted").length, missing);
  assert.equal(im.file.type, "PDF"); assert.equal(im.file.link.kind, "conversation page");
  assert.ok(im.original.startsWith("[page 1]\nYou said:"));
});

test("cancelling stops between pages and says so; a PDF that is not a PDF is refused", async () => {
  let n = 0;
  const r = await PDF.read(await pdfjs(), new Uint8Array(fs.readFileSync(FIX)), { isCancelled: () => ++n > 3 });
  assert.equal(r.pagesRead, 3); assert.ok(r.pagesRead < r.pages);
  assert.match(r.warnings.join(" "), /cancelled after page 3/);
  await assert.rejects(PDF.read(await pdfjs(), new TextEncoder().encode("not a pdf")), /could not be opened as a PDF/);
});
