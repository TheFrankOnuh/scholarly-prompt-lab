# SPL Research Companion: guides

## Two ways to document a conversation

| | 1. Document as you go | 2. Import from an official export |
|---|---|---|
| What you do | Open a session, then add each prompt and complete response yourself: select it and right-click, or paste it. You can also paste a whole conversation you copied. | Download your data from ChatGPT or Claude, choose the file in the Companion, search it, and select the conversations you need. |
| What is kept | The text you add; the page's address and title; when you added it. A model only if you declare it. | Only the conversations you select, with the service's own timestamps, models where the export gives them, and every edited or regenerated branch. |
| Indicator | The toolbar shows **OPEN** while a session accepts what you add. It never means anything is captured automatically. | None: imported sessions are closed. |

The Companion never reads a web page by itself, and never captures anything automatically.

## Install the unpacked test version on Windows

1. Download `spl-research-companion-0.1.0-unpacked.zip`.
2. In File Explorer, right-click it → **Extract All…** → **Extract**. You get a folder `spl-research-companion-0.1.0` that contains `manifest.json`.
3. In Chrome (version 116 or later; see `chrome://settings/help`), type `chrome://extensions` in the address bar and press Enter.
4. Turn on **Developer mode** (switch at the top right).
5. Click **Load unpacked**, and choose the folder `spl-research-companion-0.1.0`: the folder itself, not a file inside it.
6. "Scholarly Prompt Lab — Research Companion" appears in the list, and a page explaining it opens. If Chrome shows "Manifest file is missing or unreadable", you chose the wrong folder level. Choose the one that contains `manifest.json`.
7. Click the puzzle-piece icon in Chrome's toolbar and pin the Companion. Click its icon to open the side panel.
8. To remove it later: `chrome://extensions` → **Remove**. Back up your sessions first: removing the extension deletes them.

Chrome may show "Disable developer mode extensions" on start-up. That is expected for unpacked extensions; choose to keep it. The published version will not show it.

## A real end-to-end workflow with ChatGPT and Claude

Before you start, open Scholarly Prompt Lab (https://thefrankonuh.github.io/scholarly-prompt-lab/) and create or open the project you want to use.

**Until the extension branch is merged,** the published Lab (1.12.0) can open the **Research Session Record** file (step A9) but not the Companion's own file or a direct transfer. To try those, see "Optional: transfer to a local copy of the Lab" below.

### A. ChatGPT, turn by turn

1. Open chatgpt.com in a tab and sign in.
2. Click the Companion's icon. The first time, read the explanation, tick the box and choose **Continue**.
3. Choose Purpose **Research**, enter your Lab project's name, and under *1. Document a conversation as you go* name the session. Choose **Open a session**. The panel shows "Session open" and the toolbar shows **OPEN**.
4. Send a prompt in ChatGPT. Select your prompt's text on the page, right-click → **SPL Research Companion → Add selection to my session as my prompt**.
5. When the response has finished, select it, right-click → **Add selection to my session as the AI's response**. (Or use ChatGPT's own Copy button under the response, and paste it in the panel under *Add a turn by pasting* → **Add as the AI's response**.)
6. Continue the conversation in the same way. If you edit a prompt or regenerate a response, add the new version under *Add a turn by pasting*, choosing "An edited version of…" or "A regenerated version of…".
7. In the panel, mark a claim: open *Mark a claim in T002*, select a passage in the turn's text, and choose **Mark**. Under *Claims marked for Claim History*, record how it developed at a later turn.
8. Choose **Close session**. Under *What you declare about this session*, enter the model if ChatGPT showed it (for example in its model menu). Open *Review and redact*, check the suggestions, and redact names or other details. Tick **I have reviewed this session, and approve it for export and transfer**.
9. Open *Other ways to export* → **Download as a Research Session Record**. In the Lab: **Research Interaction** → *Research conversation* → **Import** → choose the `.spl-record.json` file → **Read it** → **Add as a new conversation**.
10. In the Lab, open **Claim History**: your claim is listed with its developments. The conversation appears in the Methods Report (section 2.8 and Appendix H), with its provenance.

Shortcut for a finished conversation: select it in ChatGPT and copy it, then, in an open session, use **Paste a whole conversation you copied** → **Preview the turns** → **Add these N turns**. ChatGPT's copies usually include "You said:" and "ChatGPT said:", which the Companion uses to separate the turns.

### B. Claude, from the official export

1. In Claude: **Settings → Privacy → Export data** (the menu names are Anthropic's and may change). Claude emails you a download link. Download the ZIP file.
2. In the Companion, without an open session, go to **2. Import from an official data export**, choose the ZIP file, type words from the conversation's title or text in **Search**, tick the conversations you need, and choose **Import the selected conversations**. Nothing else in the file is kept.
3. Open each imported session from **Your sessions** (**Show**). Its turns carry Claude's own timestamps. Branches are kept where the export links the messages; otherwise the panel says the order was taken as listed.
4. Mark claims, redact, approve and export as in A7–A9.

ChatGPT's export works the same way: **Settings → Data controls → Export data**, then choose the ZIP file in the Companion.

For Claude conversations you document as you go, add turns by selecting or pasting them (A4–A6). Copies of a whole Claude conversation may not include speaker labels; if the preview finds no turns, add turns one by one or use the export.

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

- Choose **A teaching activity**, enter the activity identifier and your student identifier, and document the conversation either way.
- Before submitting: review, redact, approve, and download one session's record. In Teaching Mode (Student view): **My research interaction → Research interaction → Import a Research Session Record file**. Then export your submission as your instructor asks.
- Nothing reaches your instructor unless you submit it.

## Troubleshooting

| Problem | What to do |
|---|---|
| The right-click item does not appear | Select text first. Check that the Companion is enabled at `chrome://extensions`. |
| "Selected text waiting" appears | No session was open. Open or resume a session, then choose **Add it to this session**. |
| "Already in the session" | The same text with the same role is already there. Nothing is wrong. |
| A session shows "paused" after reopening Chrome | Chrome was closed while it was open. The interruption is recorded. Choose **Resume**. |
| The pasted conversation shows "No turns were found" | The copy has no speaker labels. Add turns one by one, or use the export. |
| The export shows "No conversations were found" | Choose the ZIP file from ChatGPT or Claude, or the `conversations.json` inside it. Gemini exports are not supported (COMPATIBILITY.md). |
| The Lab does not open the `.spl-companion.json` file | The published Lab reads it once the extension branch is merged. Until then, use **Download as a Research Session Record**. |
| Transfer: "The Research Companion did not answer" | Check the session is approved, then choose Transfer again within ten minutes, or export a file. |
| In a private window | The Companion does not run there, by design. |
