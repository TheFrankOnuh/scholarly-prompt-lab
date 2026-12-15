// The Research Companion reads pasted conversations and data exports with Scholarly Prompt Lab's own readers, so that
// the extension and the Lab never disagree about a conversation. The extension must be a self-contained folder, so
// protocol.js is copied into it; tests/companion.test.js fails if the copy differs from the Lab's file.
//   node tools/sync-extension-shared.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["protocol.js"]) {
  fs.copyFileSync(path.join(ROOT, f), path.join(ROOT, "extension", "src", "shared", f));
  console.log("copied " + f + " to extension/src/shared/");
}
