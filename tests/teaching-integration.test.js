// Teaching Mode: how it is wired into the page, the offline copy and the test run, and what it must never do.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const html = read("index.html"), sw = read("sw.js");
const MODULES = ["teaching-core.js", "teaching-analysis.js", "teaching-reports.js", "teaching-library.js", "teaching.js"];
const ALL = ["teaching-mode.js"].concat(MODULES);

test("index.html offers the mode switch, with Research Mode selected by default", () => {
  assert.match(html, /<div class="mode-switch" role="group" aria-label="Mode">/);
  assert.match(html, /id="modeResearch" aria-pressed="true"/);
  assert.match(html, /id="modeTeaching" aria-pressed="false"/);
  assert.match(html, /<section id="teachingRoot" aria-label="Teaching Mode" hidden><\/section>/);
});

test("only the small bootstrap is loaded with the page; the teaching modules are loaded on demand", () => {
  const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
  assert.ok(scripts.indexOf("teaching-mode.js") > scripts.indexOf("conversations.js"), "teaching-mode.js comes after the research modules");
  MODULES.forEach((m) => assert.equal(scripts.indexOf(m), -1, m + " is not loaded with the page"));
  const boot = read("teaching-mode.js");
  MODULES.forEach((m) => assert.ok(boot.includes('"' + m + '"'), "the bootstrap loads " + m));
  assert.match(html, /<link rel="stylesheet" href="teaching\.css\?v=/);
});

test("the offline copy includes every Teaching Mode file", () => {
  ALL.concat(["teaching.css"]).forEach((f) => { assert.ok(sw.includes('"' + f + '"'), f + " is in sw.js"); assert.ok(fs.existsSync(path.join(ROOT, f)), f + " exists"); });
});

test("the CI workflow checks and tests Teaching Mode", () => {
  const wf = read(".github/workflows/test.yml");
  ALL.forEach((f) => assert.ok(wf.includes(" " + f + " "), f + " is syntax-checked"));
  ["tests/teaching-core.test.js", "tests/teaching-analysis.test.js", "tests/teaching-integration.test.js"].forEach((t) => assert.ok(wf.includes(t), t + " runs in CI"));
});

test("Teaching Mode never contacts a network service, logs to the console or uses remote resources", () => {
  ALL.concat(["teaching.css"]).forEach((f) => {
    const src = read(f);
    assert.doesNotMatch(src, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts/, f + " makes no network request");
    assert.doesNotMatch(src, /console\.(log|warn|error|info|debug)/, f + " writes nothing to the console");
    assert.doesNotMatch(src, /@import|url\(\s*["']?https?:|src:\s*"https?:|src=["']https?:/i, f + " loads no remote resource");
    assert.doesNotMatch(src, /\beval\s*\(|new Function\s*\(/, f + " evaluates no code");
  });
});

test("imported and student text is never written as HTML, except the escaped report preview", () => {
  const ui = read("teaching.js");
  const uses = ui.match(/\.innerHTML\s*=/g) || [];
  assert.equal(uses.length, 1, "one innerHTML assignment");
  assert.match(ui, /prev\.innerHTML = R\.toHtml\(/, "it is the report preview, built from escaped text");
  assert.doesNotMatch(ui, /insertAdjacentHTML|outerHTML\s*=/);
});

test("Teaching Mode does not claim to detect AI use, verify authorship or encrypt storage", () => {
  ALL.forEach((f) => {
    const src = read(f).toLowerCase();
    assert.doesNotMatch(src, /\b(is|are) encrypted\b|encrypts (your|the) (data|records)/, f);
    assert.doesNotMatch(src, /probability (that|of) (the )?(student|prompt).{0,40}(ai|written)/, f);
  });
  const ui = read("teaching.js");
  assert.match(ui, /does not encrypt browser storage/);
  assert.match(ui, /Not an AI-detection, plagiarism-detection or authorship-verification system/);
});

test("teaching storage is separate from research storage", () => {
  const ui = read("teaching.js");
  assert.match(ui, /indexedDB\.open\("spl-teaching", 1\)/);
  assert.doesNotMatch(ui, /localStorage\.setItem\("spl\.(draft|log|sources|logform|report)\.v1"/, "research keys are never written");
  assert.doesNotMatch(ui, /indexedDB\.open\("spl-conversations"/, "the research database is reached only through LAB_CONV");
});

test("the data dictionary names every top-level field of the workspace, activity and workbook", () => {
  global.self = global.self || global;
  require(path.join(ROOT, "protocol.js")); require(path.join(ROOT, "teaching-core.js"));
  const T = global.self.LAB_TEACHING, doc = read("docs/teaching/data-dictionary.md");
  const objs = { workspace: T.emptyWorkspace("genuine"), settings: T.emptyWorkspace("genuine").settings, activity: T.blankActivity(), workbook: T.blankWorkbook("A", "S") };
  Object.keys(objs).forEach((n) => Object.keys(objs[n]).forEach((k) => assert.ok(doc.includes("`" + k + "`"), n + "." + k + " is documented")));
});

test("every Teaching Mode document linked from the index exists", () => {
  const idx = read("docs/teaching/README.md");
  [...idx.matchAll(/\]\(([a-z0-9-]+\.md)\)/g)].forEach((m) => assert.ok(fs.existsSync(path.join(ROOT, "docs/teaching", m[1])), m[1]));
});
