# SPL Research Companion: guides

## Three ways in, in the order the panel shows them

| | 1. Import Conversation | 2. Import Official Data Export | 3. Add Individual Turns |
|---|---|---|---|
| What you do | Print the conversation to PDF (Ctrl+P), save the page (Ctrl+S) or copy it; drop the file on the panel or paste; check the preview; choose **Import Conversation**. | Download your data from ChatGPT or Claude, choose the file, and import the conversations you select, or all of them. | Open a session, then add the prompts and responses you choose: select and right-click, or paste each one. |
| What is kept | Every prompt and response the file or copy contains, in order, with the wording, links, headings, lists, code, tables and formulas it holds; for a PDF, the page of each message. What the source does not contain is reported as missing, never filled in. No timestamps or model: a copy has none. | The service's own timestamps, models where given, and every edited or regenerated branch. | The text you add; the page's address and title; when you added it. A model only if you declare it. |
| Best for | Most conversations, of any length. | Branches, timestamps and models; many conversations at once. | Selective documentation as you go. |

Purpose (research or a teaching activity) and the Scholarly Prompt Lab project are chosen once, at the top of the panel, and apply to every import. The Companion never reads a web page by itself, and never captures anything automatically: you copy, paste, select or choose a file.

## Install the unpacked test version on Windows

1. Download the test package directly (no need to download the repository): https://github.com/TheFrankOnuh/scholarly-prompt-lab/raw/feature/research-companion/downloads/spl-research-companion-0.4.1-unpacked.zip
2. In File Explorer, right-click it → **Extract All…** → **Extract**. You get a folder `spl-research-companion-0.4.1` that contains `manifest.json`.
3. If an earlier version is installed: open its panel, choose **Back up all sessions**, then remove it at `chrome://extensions`. After installing 0.4.1, use **Restore from a backup**.
4. In Chrome (version 116 or later; see `chrome://settings/help`), type `chrome://extensions` in the address bar and press Enter.
5. Turn on **Developer mode** (switch at the top right).
6. Click **Load unpacked**, and choose the folder `spl-research-companion-0.4.1`: the folder itself, not a file inside it.
7. "Scholarly Prompt Lab — Research Companion" 0.4.1 appears in the list, and a page explaining it opens. If Chrome shows "Manifest file is missing or unreadable", you chose the wrong folder level. Choose the one that contains `manifest.json`.
8. Click the puzzle-piece icon in Chrome's toolbar and pin the Companion. Click its icon to open the side panel.
9. To remove it later: `chrome://extensions` → **Remove**. Back up your sessions first: removing the extension deletes them.

Chrome may show "Disable developer mode extensions" on start-up. That is expected for unpacked extensions; choose to keep it. The published version will not show it.

## A real end-to-end workflow with ChatGPT and Claude

Before you start, open Scholarly Prompt Lab (https://thefrankonuh.github.io/scholarly-prompt-lab/) and create or open the project you want to use.

**Until the extension branch is merged,** the published Lab (1.12.0) can open the **Research Session Record** file (step B9) but not the Companion's own file or a direct transfer. To try those, see "Optional: transfer to a local copy of the Lab" below.

### A. Any service: Import Conversation (PDF, saved page or paste)

**From a printed PDF (simplest for long conversations).** Open the conversation. Scroll slowly from the first message to the last, so that the service shows every response (ChatGPT leaves out responses it has not loaded). Press **Ctrl+P**, choose **Save as PDF**, save. Drop the PDF on the panel's import area, or choose it. The preview shows the pages, the speaker markers found, the messages recovered, and any **missing message bodies**: responses or prompts the PDF does not contain. Check them against the conversation: if many are missing, print again after scrolling, or use the official export. Choose **Import Conversation**. Missing messages are kept as gaps in their places, and the record says it is partial. Tick *Keep the original PDF with this session* to keep the file in this browser.

The same works in Scholarly Prompt Lab itself, without the Companion: Research Interaction → **Import conversation** → choose or drop the PDF.

**From a paste:**

1. Click the Companion's icon. The first time, read the explanation, tick the box and choose **Continue**.
2. At the top, choose Purpose **Research** and enter your Lab project's name (once; it is remembered).
3. In your AI service, open the conversation. Click in it, press **Ctrl+A** (or drag from your first prompt to the last response), then **Ctrl+C**.
4. In the panel, click in the box *Or paste the conversation* under **Import Conversation** and press **Ctrl+V**. A preview appears: the number of prompts and responses, how they were found, a title (your first prompt; change it if you like), the AI service, and the destination project.
5. If **Sections to check** appears, only those sections need you: choose for each whether it is your prompt, the AI's response, part of the turn before, or to be left out. Everything else needs no review. Open **Preview the turns** to look through them, 20 at a time.
6. Choose **Import Conversation**. Every turn is imported. The session appears below; **Compare with the original paste** shows exactly what you pasted.
7. Mark claims, redact, approve and export as in B7–B9 below.

**From a saved file instead of a paste.** In the AI service, press **Ctrl+S** and save the page as **Webpage, Complete** (or **Webpage, Single File**). In the panel, under *Or choose a saved conversation file*, choose the `.html` or `.mhtml` file. Text and Markdown files work too. The same preview appears; the file is read on your computer, and nothing in it runs. A saved page may keep speaker roles better than a copy (SHARED-LINKS.md); compare both on your own conversations.

**Missing messages.** After a PDF import, the conversation lists each message the PDF did not contain in its place, marked *Missing*. Open *Restore this message*, paste the message from the original conversation, and choose *Restore*. It is kept as restored by you, with today's date; the record never gives it an interaction time. Or open *Supplement from another copy* and paste another copy of the conversation (copied from the browser, so the speakers stay apart) or choose a saved page or PDF: the Companion proposes what to restore, add or record as a different wording, and changes nothing until you tick the proposals and apply them. Messages already present are never added twice, and existing wording is never overwritten.

**Finding your way.** Use the search box and the filter above the conversation (prompts, AI responses, missing, with claims, supplied by you), and *Expand all* or *Collapse all*.

**Material from elsewhere.** If a prompt you submitted contains, for example, another AI system's output or a quotation, open the message and use *Material from elsewhere* to declare it (optionally for an exact passage). This records where the material came from; it does not change the speaker or the wording, and nothing is inferred.

**Shared links.** The Companion cannot fetch a conversation from a shared link: no AI provider permits automated retrieval (SHARED-LINKS.md). Open the link in your browser, then copy the conversation or save the page, and import that. You can enter the link under *Link to the conversation (optional)*: it is kept in the record as provenance, never opened. Anyone with a shared link can open the conversation, so the Companion suggests it for redaction before export.

What each service's copy gives (none yet confirmed with a real copy; please report what you see, ACCEPTANCE-TEST.md part 3):

| Service | Copy | Notes |
|---|---|---|
| ChatGPT | Ctrl+A in the conversation, or drag-select | Copies usually include "You said:" and "ChatGPT said:". |
| Claude | Drag-select from your first prompt to the last response | A plain-text copy may have no speaker labels. If the preview finds no speakers, mark them under **Sections to check**, or use the official export (C). |
| Gemini | Drag-select the conversation | Gemini has no conversation export, so pasting is the only way. Check the preview carefully. |
| Others | Drag-select | Works when the copy has speaker labels such as "User:" and "Assistant:". |

A copy contains only the version of each turn on screen, and no timestamps or model. For edited prompts, regenerated responses, timestamps and models, use the official export (C), or declare the model under *What you declare about this session*.

### B. ChatGPT, turn by turn

1. Open chatgpt.com in a tab and sign in.
2. Click the Companion's icon. The first time, read the explanation, tick the box and choose **Continue**.
3. Choose Purpose **Research**, enter your Lab project's name, open **Add Individual Turns** and name the session. Choose **Open a session**. The panel shows "Session open" and the toolbar shows **OPEN**.
4. Send a prompt in ChatGPT. Select your prompt's text on the page, right-click → **SPL Research Companion → Add selection to my session as my prompt**.
5. When the response has finished, select it, right-click → **Add selection to my session as the AI's response**. (Or use ChatGPT's own Copy button under the response, and paste it in the panel under *Add a turn by pasting* → **Add as the AI's response**.)
6. Continue the conversation in the same way. If you edit a prompt or regenerate a response, add the new version under *Add a turn by pasting*, choosing "An edited version of…" or "A regenerated version of…".
7. In the panel, mark a claim: open *Mark a claim in T002*, select a passage in the turn's text, and choose **Mark**. Under *Claims marked for Claim History*, record how it developed at a later turn.
8. Choose **Close session**. Under *What you declare about this session*, enter the model if ChatGPT showed it (for example in its model menu). Open *Review and redact*, check the suggestions, and redact names or other details. Tick **I have reviewed this session, and approve it for export and transfer**.
9. Open *Other ways to export* → **Download as a Research Session Record**. In the Lab: **Research Interaction** → *Research conversation* → **Import** → choose the `.spl-record.json` file → **Read it** → **Add as a new conversation**.
10. In the Lab, open **Claim History**: your claim is listed with its developments. The conversation appears in the Methods Report (section 2.8 and Appendix H), with its provenance.

For a finished conversation, A is quicker.

### C. Claude or ChatGPT, from the official export

1. In Claude: **Settings → Privacy → Export data** (the menu names are Anthropic's and may change). Claude emails you a download link. Download the ZIP file.
2. In the Companion, open **Import Official Data Export** and choose the ZIP file. Type words from a conversation's title or text in **Search**, tick the conversations you need, and choose **Import selected conversations**. Or choose **Select all**, or **Import all conversations**: an export usually contains every conversation in your account, including unrelated or sensitive ones, so you are asked once to confirm. Imports run in batches of ten, with progress; **Cancel** stops after the current batch, and importing again continues without adding any conversation twice. Conversations you do not import are not kept.
3. Open each imported session from **Your sessions** (**Show**). Its turns carry Claude's own timestamps. Branches are kept where the export links the messages; otherwise the panel says the order was taken as listed.
4. Mark claims, redact, approve and export as in B7–B9.

ChatGPT's export works the same way: **Settings → Data controls → Export data**, then choose the ZIP file in the Companion.



### Optional: transfer to a local copy of the Lab (before the merge)

1. On GitHub, open the branch `feature/research-companion`: **Code → Download ZIP**, and extract it.
2. Install Python from python.org if you do not have it. In the extracted folder, open a terminal (in File Explorer: type `cmd` in the address bar and press Enter) and run:

```bash
py -m http.server 8765
```

3. Open http://localhost:8765/index.html in Chrome, and create or open a project.
4. In the Companion, open *Other ways to export*, enter `http://localhost:8765/index.html` as the address of the Lab on this computer, and choose **Transfer to Scholarly Prompt Lab** (or tick several sessions under *Your sessions* and choose **Transfer the selected sessions**). The Lab opens, shows the sessions for review, and adds them when you choose.

## Researchers: good practice

- Document only conversations you are entitled to use. Follow the AI service's terms and your ethics approval. Redact personal data and third parties' words where required.
- A record documents what you added or imported. It is not proof of authorship, and coverage is never assumed complete. Say how the record was made in your methods: the record's notes and provenance already do.
- Back up your sessions (**Back up all sessions**) and keep exported records on institutional storage.

## Instructors

- The Companion is the student's tool for documenting their own inquiry. It gives you no access to students' browsers or conversations, and it is not a monitoring tool.
- Ask students to choose **A teaching activity** and enter your activity identifier. They submit the exported record themselves, through Teaching Mode.
- An imported record supports claim analysis, Independent Claim Defence questions grounded in it, and your feedback. It does not show who wrote a prompt.

## Students

- Choose **A teaching activity**, enter the activity identifier and your student identifier, and import the entire conversation for the activity (A), or add its turns.
- Before submitting: review, redact, approve, and download one session's record. In Teaching Mode (Student view): **My research interaction → Research interaction → Import a Research Session Record file**. Then export your submission as your instructor asks.
- Nothing reaches your instructor unless you submit it.

## Troubleshooting

| Problem | What to do |
|---|---|
| The right-click item does not appear | Select text first. Check that the Companion is enabled at `chrome://extensions`. |
| "Selected text waiting" appears | No session was open. Open or resume a session, then choose **Add it to this session**. |
| "Already in the session" | The same text with the same role is already there. Nothing is wrong. |
| A session shows "paused" after reopening Chrome | Chrome was closed while it was open. The interruption is recorded. Choose **Resume**. |
| The preview says no prompts or responses could be identified | The copy has no speaker labels. Mark each section under **Sections to check**, or use the official export. |
| "This conversation was already imported" | The same paste is already a session. Nothing was added. |
| The totals in the preview are wrong | Do not import. Report the service, the method shown and the totals (not the content). Use the export, or Add Individual Turns. |
| Import all was cancelled or interrupted | Those imported are complete. Choose Import all again: nothing is added twice. |
| The export shows "No conversations were found" | Choose the ZIP file from ChatGPT or Claude, or the `conversations.json` inside it. Gemini exports are not supported (COMPATIBILITY.md). |
| The Lab does not open the `.spl-companion.json` file | The published Lab reads it once the extension branch is merged. Until then, use **Download as a Research Session Record**. |
| Transfer: "The Research Companion did not answer" | Check the session is approved, then choose Transfer again within ten minutes, or export a file. |
| In a private window | The Companion does not run there, by design. |
