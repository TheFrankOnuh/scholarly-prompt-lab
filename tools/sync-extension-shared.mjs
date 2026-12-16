// The Research Companion reads pasted conversations, data exports and printed PDFs with Scholarly Prompt Lab's own
// readers, so that the extension and the Lab never disagree about a conversation. The extension must be a
// self-contained folder, so these files are copied into it; tests/companion.test.js fails if a copy differs:
//   protocol.js and pdf-conversation.js → extension/src/shared/
//   vendor/pdfjs/ (PDF.js, unmodified, Apache License 2.0) → extension/vendor/pdfjs/
//   node tools/sync-extension-shared.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const COPIES = [
  ["protocol.js", "extension/src/shared/protocol.js"],
  ["pdf-conversation.js", "extension/src/shared/pdf-conversation.js"],
  ["vendor/pdfjs/pdf.min.mjs", "extension/vendor/pdfjs/pdf.min.mjs"],
  ["vendor/pdfjs/pdf.worker.min.mjs", "extension/vendor/pdfjs/pdf.worker.min.mjs"],
  ["vendor/pdfjs/LICENSE", "extension/vendor/pdfjs/LICENSE"]
];
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  for (const [from, to] of COPIES) {
    fs.mkdirSync(path.dirname(path.join(ROOT, to)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, from), path.join(ROOT, to));
    console.log("copied " + from + " to " + to);
  }
}
