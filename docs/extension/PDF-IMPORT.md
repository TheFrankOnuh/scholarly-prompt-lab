# PDF conversation import, and the saved-page correction (Companion 0.4.0, Lab preview)

**Prepared on 16 December 2026, on `feature/research-companion`. Not merged, not published.** Genuine results come from the author's own files, used with the author's authorisation and **not committed** to the repository. All public tests use synthetic fixtures.

## 1. Diagnosis of the 0.3.0 HTML import (genuine saved page)

The author saved a long ChatGPT conversation with Ctrl+S (HTML, 1.1 MB). 0.3.0 found 1 prompt and 1 response.

| Question | Finding |
|---|---|
| Are the other messages in the file? | **No.** ChatGPT keeps only the turns near the screen in the page and stands in for the rest with empty placeholders (the page is marked `data-virtualized-turns-below="true"`). The file's visible text is the sidebar and the first exchange; no later prompt or response occurs anywhere in it, including inside the page's script data, searched as text and never run. |
| Did the parser fail to recognise messages that were there? | **Partly.** ChatGPT's page now marks messages with `data-transcript-key="user-message-…" / "assistant-message-…"` and a hidden heading with `data-conversation-role`, not `data-message-author-role` as 0.3.0 expected. 0.3.0 fell back to the text labels, found the one exchange, added a "Skip to content" section as unattributed text, and attached interface text ("ChatGPT can make mistakes…", "Latest response" and two drag-and-drop instructions) to the AI's response. |
| Verdict | The missing turns are a **limit of the saved file**. The parser defect concerned the markers and the interface text; the message text itself was unaffected. |
| Correction (0.4.0) | New markers recognised; the hidden headings, parts the page marks as not to be copied, and inert regions are left out; a page saved with turns missing is reported as **incomplete**, with the reason. |
| Result on the genuine file | 1 prompt, 1 response, 0 unattributed, no interface text, the source flagged as incomplete. The response text is identical to 0.3.0's apart from the removed interface lines. |

## 2. The genuine printed PDF (Ctrl+P → Save as PDF, 28 pages)

### What the PDF contains

| | Count | How it was verified |
|---|---|---|
| Speaker markers | **56** (28 "You said:", 28 "ChatGPT said:") | Text objects and rendered pages; every page with a marker (1, 2, 3, 7, 12, 19, 20, 21, 26, 27, 28) viewed |
| Prompts with text | 23 | as above |
| Prompts that are only an attachment card ("Pasted text(…).txt · Document") | 2 (pages 7, 20) | rendered pages |
| Prompts that are only an empty image box | 3 (pages 7, 19, 28) | rendered pages: an outlined box, nothing in it |
| Prompt with text and an empty image box | 1 (page 20) | rendered page |
| **Responses with any text** | **0 of 28** | no text objects and no images between consecutive markers; the rendered pages are blank there |
| Interface lines | 4 ("Worked for 19s" and similar) | text objects in the marker column |
| Print header and footer | 2 per page (date and title; address and "n/28") | text objects in the margins |

**Why the responses are blank:** the response text is absent from the PDF itself (no text objects, no images, blank rendering), so it is not an extraction failure. The cause is consistent with section 1: ChatGPT had not put those responses into the page when it was printed. **A printed PDF of a ChatGPT conversation cannot be assumed to contain every message.** SPL reports what is missing instead of claiming completeness.

### What SPL 0.4.0 imports from it (Companion and Lab, identical)

| | Result |
|---|---|
| Speaker markers detected | 56 of 56 (28 + 28), each boundary matching the rendered page; 0 false markers |
| Messages recovered | 25 prompts (23 with text, 2 attachment cards); 0 responses (none in the source) |
| Missing message bodies, kept as gaps in place | 31: 28 responses, and 3 prompts that are only an unprinted image box |
| Prompt with an unprinted image noted | 1 (page 20) |
| Unattributed sections | 0 |
| Removed on purpose | 56 header and footer lines; 4 interface lines; the table header the browser repeated on the next page (2 tables, kept once) |
| Text preservation | Letters and digits of every recoverable message compared with the PDF's own text objects: **identical**, except the 90 characters of the two repeated table headers (kept once by design). No text added. |
| Order | Chronological, across page breaks (a prompt of 7 pages and one of 6 pages are each one turn) |
| Formatting | Paragraphs, nested lists (bullets drawn as shapes), bold, inline code, links (15, from the PDF's link annotations, including one broken over two lines), and both tables (one across a page break) recovered |
| Record | A valid Research Session Record, coverage `partial` (28 responses and 3 prompts missing), 25 gaps (consecutive missing messages share a gap), each turn's PDF page in its provenance; the original PDF kept on request |
| Time (Companion, file chosen → preview) | about 0.4 s |

### Does printing a shared conversation page, or other settings, give a more complete PDF?

**Not tested: SPL does not access provider websites, and no further genuine files were available.** What the evidence suggests, for the author to test (ACCEPTANCE-TEST.md, part 3c):
1. Before printing, scroll slowly from the first message to the last, and wait until every response is visible, so that the service has put every message into the page.
2. Print a shared copy of the conversation, opened in the browser, and compare SPL's counts of markers and missing bodies with the private page's.
3. Try "More settings → Background graphics" off and on; it should not change the text.

If no method captures every response, the limitation stands and SPL reports it. **For a complete record, use the service's official data export** (ChatGPT and Claude), which carries every message, branch, timestamp and model.

## 3. How the PDF reader works

`pdf-conversation.js`, shared by the Lab and the Companion (byte-identical copies, checked by a test):

1. **Extraction (PDF.js, in its worker):** text with position, size and font name (bold, monospace); link annotations; drawn shapes (thumbnail boxes, list bullets).
2. **Reading order:** items sorted top to bottom, left to right on each page. In the genuine PDF the file's own order differs: each page's labels come first, then the bodies.
3. **Headers and footers:** lines that repeat at the same height in the top or bottom 7% of most pages, and page numbers.
4. **Speaker markers:** a line that is only a speaker label ("You said:", "ChatGPT said:"; capitalisation, spacing and the colon may vary) **and** sits in the column, size and weight where the document's markers sit. The same words inside a message are in the message column and stay text (tested).
5. **Turns:** everything after a marker belongs to it until the next marker, across pages. A marker with no text is kept and reported as missing; a box without text is reported as an attachment or image that was not printed; a card with a file name and type is an attachment-only turn.
6. **Text:** paragraphs from the document's own line spacing (wrapped lines rejoined, words hyphenated at a line end rejoined), headings, lists, inline code and code blocks (indentation from positions), tables (columns from aligned positions; rows from spacing; repeated header rows kept once), links. Mathematics is kept as the characters printed; a printed PDF has no TeX source.
7. **Deterministic:** no AI model or service is used. The same PDF always gives the same result.

Service rules: ChatGPT's markers are **verified** with the genuine PDF. Rules for Claude, Gemini, Microsoft Copilot, Perplexity, DeepSeek, Grok and Le Chat ("Claude said:" and so on, and generic labels such as "User:" / "Assistant:") are **not verified**: no genuine printed conversation from those services was available. The preview says so for them. Translated labels are not included: no genuine material in another language was available.

## 4. Security and licensing review of PDF.js

| | |
|---|---|
| Version | PDF.js 6.5.438 (npm `pdfjs-dist`, the latest on 16 December 2026), **legacy build**, files unmodified, pinned by SHA-256 in `vendor/README.md`, the package verifier and a unit test |
| Why the legacy build | The modern build needs very recent browser features (for example `Map.prototype.getOrInsertComputed`, `Math.sumPrecise`, `Uint8Array.fromBase64`) and would fail in many current browsers |
| Replaces | PDF.js 4.10.38, which the Lab already used for PDF sources. 4.10.38 can compile font code with `new Function` when evaluation is allowed; 6.5.438 has no such code. The Lab's existing PDF source reading uses the same calls and is covered by the regression suite |
| Known advisories | `npm audit`: 0 vulnerabilities for 6.5.438 (and for 4.10.38). CVE-2024-4367 (code execution through font handling) affected versions before 4.2.67 |
| Options used | `isEvalSupported: false`, `enableXfa: false`, `disableFontFace: true`, `useSystemFonts: false`, `useWasm: false`, `useWorkerFetch: false`, `isImageDecoderSupported: false`, `disableAutoFetch`, `disableStream`; no cMap or font URLs. Data is passed in memory |
| What is not shipped | The scripting sandbox (`pdf.sandbox`, QuickJS), the viewer, the WebAssembly image decoders, cMaps and standard fonts. PDF JavaScript and actions are never executed (PDF.js core does not run them; the sandbox is absent); link annotations are read as data and never opened |
| Code patterns | The legacy build contains core-js's `Function("return this")` global fallback, reached only where `globalThis` is missing (never in Chrome); the extension's content security policy (`script-src 'self'`) would block it anyway. No `eval`. Network code paths (`fetch`) exist for loading by URL and are not used: the extension has no host permissions and the verifier checks the files are the published ones |
| Licence | Apache License 2.0; `LICENSE` shipped with the files. No other dependency |
| Size | 0.54 MB + 1.33 MB (the Companion package grows from 1.7 MB to about 2.3 MB compressed) |

## 5. Performance (measured, not targets)

See TESTING.md for the full table, the hardware and the method. Summary on synthetic PDFs, in the Companion, headless Chromium 158 on a 4-core 2.3 GHz Xeon cloud container (not a laptop):

The results are filled in from `tools/benchmark-pdf-import.mjs` in TESTING.md, section "PDF import benchmark".

## 6. Limits

- A printed PDF has no timestamps, no model, no other versions of a turn, and only what the service showed when printed. It is never treated as equivalent to an official export.
- Scanned PDFs (images of text) have no text to read; OCR is not offered.
- PDFs whose fonts have no Unicode mapping may lose characters (seen in a synthetic header's colon); the preview shows the extracted character count, and the original can be compared.
- Speaker rules for services other than ChatGPT are unverified until tested with genuine PDFs.
- One import is limited to 20,000 turns (10,000 interactions) as a safeguard; a larger conversation is refused with a message, never cut short. Files over 200 MB are refused in the Lab.
