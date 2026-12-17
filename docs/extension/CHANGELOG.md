# Research Companion: version history

## 0.4.2 (release candidate, not published)

- **Supplementing from another copy is discontinued.** "Supplement from another copy" is removed from the panel, and the service worker no longer has any path that adds messages from another source to a session. The 0.4.1 implementation is kept on the Git branch `archive/supplementary-import-0.4.1`. Messages from different files are never combined automatically: another source is imported as a separate session (also in Scholarly Prompt Lab, where a printed PDF is always a new conversation).
- **Sessions supplemented with 0.4.1 stay readable**, with their sources named. A notice offers *Remove the messages from SUP-01*: it removes only the messages that copy added (and the differences it recorded), reopens the gaps they filled, leaves the original source's messages and the researcher's own restorations unchanged, and records the withdrawal.
- **Incomplete imports** are reported plainly before import ("N messages in this conversation are not in the PDF … Nothing is filled in for them"), with two choices: *Import as a partial record*, or *Choose a different source* (a separate session). The completeness line in the session repeats the options.
- **Simpler import screen**: what was found and what is missing first; the title and *Keep the original PDF*; everything else (counts, service, link, destination, warnings) under *More details*; shorter instructions.
- No new features. Everything else is as in 0.4.1.


## 0.4.1 (prepared for review, not published)

- **Conversation repair**: one gap per missing message, shown in its place; *Restore this message* by pasting; restored messages marked as supplied by the researcher, with date and method, and no interaction time; completeness updated after each repair; removing a restored message reopens its gap; identifiers never reused.
- **Supplement from another copy** (paste or file, PDF included): deterministic alignment; matches never added twice; certain proposals ticked, uncertain ones unticked; different wordings never overwritten (recorded as differences only if chosen); additions the source lacked only by explicit choice; each supplied message keeps its source. Nothing changes before confirmation, and a stale proposal is refused.
- **Provenance**: the per-message line now names the real source (for a PDF: "From the printed PDF, page 7 · no time in a PDF"), replacing "pasted conversation · no time in a copy"; positions kept with missing messages; provenance kept through export, transfer, backup and restore.
- **Navigation**: collapsible message cards, local search, filters (prompts, AI responses, missing, claims, supplied by you), expand or collapse all; responsive with thousands of turns.
- **Speaker and material from elsewhere**: prompts are described as submitted by the researcher; optional, researcher-declared content origins (another AI system, a quotation, supplied sources, other), never inferred, carried to the Lab, Claim History and Independent Claim Defence without attributing contributions. See REPAIR.md.


## 0.4.0 (prepared for review, not published)

- **PDF conversation import** (Companion and Scholarly Prompt Lab): print a conversation to PDF (Ctrl+P → Save as PDF) and drop or choose the file. Read on the device by the bundled PDF.js 6.5.438 (legacy build, unmodified, pinned by hash), in its own worker, with code generation, scripting, WebAssembly and external resources off. Speaker markers are found from their labels **and** their position, size and weight, so the same words inside a message stay text. Every recoverable message is imported in order, across page breaks, with paragraphs, lists, code indentation, tables and links; print headers, footers, page numbers and interface lines are removed. A marker with no text is kept as a gap in its place; attachment cards and unprinted images are told apart from missing text. Each message keeps its page numbers; the import method, parser version and reading date are recorded; the original PDF can be kept locally. Progress and Cancel for long PDFs.
- **One importer**: "Import Conversation" (no longer "Import Entire Conversation": completeness is not assumed) takes a dropped or chosen PDF, HTML, MHTML, TXT or Markdown file, or a paste. The preview reports pages and characters, speaker markers and recovered messages separately, missing bodies, attachment-only turns, unattributed sections, warnings, the service and title, and completeness, with a collapsible transcript preview.
- **Saved-page correction**: ChatGPT's current page markers are recognised; hidden headings and interface text are left out; a page saved while the service had loaded only part of the conversation is reported as incomplete.
- **Partial records**: records from a PDF with missing messages carry them as gaps (`reported_by: lab_alignment`) and coverage `partial`, with the numbers missing; a printed PDF is never presented as an official export.
- Genuine acceptance test on the author's 28-page printed ChatGPT conversation and saved page (not committed); synthetic fixtures and benchmarks of 10–500 pages (PDF-IMPORT.md, TESTING.md).


## 0.3.0 (prepared for review, not published)

- **Import Saved Conversation File**, under Import Entire Conversation: HTML ("Webpage, Complete"), MHTML ("Webpage, Single File"), plain text and Markdown files saved by the researcher. Read on the device as inert data: scripts never run, nothing the file refers to is loaded. Menus and side panels of a saved page are left out; the rest is read as a paste is (speaker markers, then labels), with the same preview, flags, corrections, duplicate refusal and local copy for comparison. No length limit beyond 20,000 turns per import.
- **Link to the conversation (optional)**: kept in the record as provenance (`metadata.shared_link`), described as a public shared link or a private conversation page, taken from the saved file where it records one. Never opened, never sent anywhere.
- **Import from Shared Link investigated and not implemented**: no provider permits or offers programmatic retrieval of shared conversations (SHARED-LINKS.md).
- Records of pasted or saved conversations state the access method accordingly.


## 0.2.0 (prepared for review, not published)

- **Import Entire Conversation**, now the main way in and the first in the panel: copy a whole conversation, paste it once, check the preview (title, service, prompt and response totals, sections to check, destination project), and import every turn with one confirmation. Tested with synthetic copies of 10, 100, 500 and 1,000 interactions.
- New paste reader (`src/shared/paste-reader.js`), on the device only: speaker markers in a formatted copy, then speaker labels in the text. Keeps wording, order, paragraphs, headings, lists, links, code (with indentation), tables, and TeX where the copy holds it. Never summarises, never invents timestamps, models or branches.
- Uncertain sections are kept and flagged, never discarded; the researcher marks, merges or leaves out only those. The original paste is kept locally for comparison. The same paste is refused a second time.
- **Official data export:** Select all, Deselect all, Import selected conversations, Import all conversations (one confirmation, with a warning about unrelated or sensitive conversations); batches with progress and Cancel; conversations already imported are never added twice, so importing again resumes.
- Purpose, project and teaching activity are chosen once, above the three ways in, and kept.
- **Add Individual Turns** is the third way in. The earlier "Paste a whole conversation" inside an open session is replaced by Import Entire Conversation.
- Long sessions show their turns 25 at a time.
- Scholarly Prompt Lab: Companion records and transfers can be added to an existing project or a new one, chosen during the import; duplicates are checked in the chosen project.
- Package verifier reads the unpacked test build. No new permissions, no host permissions, no dependencies.


## 0.1.0 (prepared for review, not published)

- First version. Manifest V3, Chrome 116 or later; side panel; four permissions; no host permissions; nothing captured automatically.
- **Document as you go:** open a session and add each turn yourself: selected text from the right-click menu, a pasted turn, or a whole pasted conversation (read with the Lab's transcript reader, confirmed in a preview).
- **Import from an official export:** ChatGPT and Claude export files (ZIP or JSON), searched locally; only the conversations selected are kept, with the service's timestamps, models and branches.
- Sessions with open, pause, resume and close; OPEN indicator; a restart pauses an open session and records it; backup and restore.
- Claim marking with researcher-recorded developments; annotations; declared model; redaction.
- Review and approval; export as `spl-companion-transfer` (1.0 for one session, 1.1 for several), or as a Research Session Record alone; direct transfer of one or several sessions to Scholarly Prompt Lab.
- Research and teaching purposes. Private windows not allowed.
- The Lab's `protocol.js` is shared (`tools/sync-extension-shared.mjs`). The inactive page-snapshot merge is kept outside the package (`src/inactive/`).
