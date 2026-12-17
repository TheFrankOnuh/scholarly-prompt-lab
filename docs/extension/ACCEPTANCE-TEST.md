# Acceptance test: SPL Research Companion 0.4.2 on Windows

Use your own genuine ChatGPT, Claude and Gemini conversations, ones you are entitled to use. Part 3 is the test that matters most: the paste reader has so far been tested only with synthetic copies. Nothing you test leaves your computer, except the files you choose to import into the live Lab, which also runs in your browser. If something fails, report the step number and the exact message shown, but not the conversation's content.

**Package:** `spl-research-companion-0.4.2-unpacked.zip` (direct download: GUIDES.md, "Install the unpacked test version on Windows"), the test build: the store build's files plus localhost addresses for testing transfers.
**Before the merge:** the live Lab (1.12.0) opens the *Research Session Record* file (step 5.4), but not the Companion's own file or a direct transfer. Those are tested after the merge (section 8), or now with a local copy of the Lab (GUIDES.md, "Optional").

| # | Step | Expected | Result |
|---|---|---|---|
| **1** | **Install** | | |
| 1.1 | If an earlier version is installed: Back up all sessions, then Remove it. Extract the ZIP (right-click → Extract All). Then `chrome://extensions` → Developer mode on → Load unpacked → the folder `spl-research-companion-0.4.2` | Listed as 0.4.2 without errors; the explanation page opens | |
| 1.2 | Pin it (puzzle-piece icon), click it | Side panel opens: "Before you begin" | |
| 1.3 | Look at the panel and the explanation page | Source Serif 4 headings, IBM Plex Sans text, petrol and paper colours, as in the Lab | |
| 1.4 | Tick the box, Continue | Purpose and project at the top; then "Import Conversation" (open, with an area to drop a file and a paste box), "Import Official Data Export" and "Add Individual Turns" (closed) | |
| **2** | **ChatGPT, turn by turn** | | |
| 2.1 | On chatgpt.com: Purpose Research, your project name; open **Add Individual Turns**, name the session → Open a session | Bar "Session open: …"; toolbar badge OPEN | |
| 2.2 | Send a prompt; select it; right-click → SPL Research Companion → Add selection to my session as my prompt | T001 · Your prompt (selected) | |
| 2.3 | When complete, select the response → as the AI's response | T002 · AI response | |
| 2.4 | Add the same selection again | "Already in the session" message; nothing added | |
| 2.5 | Regenerate the response; paste the new one under "Add a turn by pasting", choosing "A regenerated version of T002" | T003, tagged "regenerated from T002" | |
| 2.6 | Pause; try to right-click-add | "Selected text waiting"; nothing added until you resume and add it | |
| **3** | **Import Conversation: paste (real copies)** | | |
| 3.1 | In ChatGPT, open a long conversation. Click in it, press Ctrl+A (or drag from your first prompt to the last response), Ctrl+C. In the panel, click in the paste box, Ctrl+V | A preview: "N prompts and N responses found (…)"; title; AI service "ChatGPT"; destination project | Note N, the method in brackets, and whether it matches the conversation |
| 3.2 | Open "Preview the turns"; compare the first and last few with the conversation | You and AI correctly separated; wording, links, lists, code and formulas as on screen | |
| 3.3 | If "Sections to check" appears: read only those, choose what each is | Only uncertain sections shown; the totals change as you choose | Note what was flagged (not its content) |
| 3.4 | Import Conversation | "Imported: … messages"; the session below; no other confirmation asked | |
| 3.5 | Open "Compare with the original paste" | Your paste, unchanged | |
| 3.6 | Paste the same conversation again and import | "This conversation was already imported…"; nothing added | |
| 3.7 | Repeat 3.1–3.4 with a Claude conversation | Either the turns are found, or the preview says no speakers were found and points to the official export | Note the method shown |
| 3.8 | Repeat 3.1–3.4 with a Gemini conversation (and any other service you use) | As above | Note the method shown |
| 3.9 | Repeat with a conversation of several hundred interactions, if you have one | The preview appears within a few seconds; the import completes | Note roughly how long each took |
| **3b** | **Saved conversation files (real pages)** | | |
| 3b.1 | Open the same ChatGPT conversation as in 3.1. Ctrl+S → "Webpage, Complete" → Save. In the panel: *Or choose a saved conversation file* → choose the `.html` file | Preview "… found (saved page (speaker markers))"; the link filled in if the page recorded its address | Note the method and totals, and compare with 3.1: which found the turns more accurately? |
| 3b.2 | Check that the list of your other chats is not among the turns, then Import | Only this conversation's turns | |
| 3b.3 | Ctrl+S → "Webpage, Single File" (`.mhtml`) of the same conversation; choose it (the duplicate warning is expected if 3b.2 imported it: delete that session first) | As 3b.1 | |
| 3b.4 | Repeat 3b.1 for a Claude and a Gemini conversation, and for a shared link opened in your browser (save the shared page) | As 3b.1, or a clear message | Note the method shown for each |
| 3b.5 | Type a shared link in *Link to the conversation*; import; Review and redact → Suggest terms | The link is suggested for redaction; after export it is in the record only if not redacted | |
| **3c** | **Printed PDF (real conversations)** | | |
| 3c.1 | Open a long ChatGPT conversation without scrolling. Ctrl+P → Save as PDF. Drop the PDF on the panel | Preview: pages, characters, speaker markers, recovered messages, missing message bodies, completeness | Note the counts |
| 3c.2 | Open the same conversation, scroll slowly from the first message to the last, wait, then print to PDF again and drop it | As above | Are fewer bodies missing? |
| 3c.3 | Share the conversation, open the shared link in the browser, scroll through it, print to PDF, drop it | As above | Are fewer bodies missing? |
| 3c.4 | Open "Preview the transcript": compare five turns, including one that crosses a page, with the PDF | Wording, order, lists, code and tables as printed; page numbers right | |
| 3c.5 | Tick "Keep the original PDF", Import Conversation; then "Download the original PDF" in the session | The same file | |
| 3c.6 | Repeat 3c.1 with a Claude and a Gemini conversation | Markers found, or a clear message | Note the method and counts (these rules are not yet verified) |
| 3c.7 | Scholarly Prompt Lab (without the Companion): Research Interaction → Import conversation → drop a PDF | The same preview; the conversation imported with gaps where messages are missing | |
| **3d** | **Missing messages and partial records (0.4.2)** | | |
| 3d.1 | Drop a printed PDF with missing responses | The preview says how many prompts and responses were found and how many messages are not in the PDF; the button reads "Import as a partial record"; "Choose a different source" is offered | |
| 3d.2 | Import as a partial record | Missing messages shown in their places; the completeness line counts them and names the options | |
| 3d.3 | Open a missing response → Restore this message → paste the response → Restore | It appears in its place, "Restored by you on …, pasted into the gap · no interaction time"; the completeness line drops by one | |
| 3d.4 | Import the official data export of the same conversation | It becomes a separate session; the first session is unchanged | |
| 3d.5 | Search for a word; filter Missing; Expand all, Collapse all | As described | |
| 3d.6 | Open a prompt → Material from elsewhere → declare "Output of another AI system" | Shown on the card; the prompt's text unchanged | |
| 3d.7 | If you supplemented a session with 0.4.1: open it | It opens; a notice offers "Remove the messages from SUP-01"; removing them leaves the PDF's messages and your own restorations unchanged and reopens the gaps | |
| 3d.8 | Back up, delete all, restore; then transfer to the Lab | Restored messages, gaps and declarations unchanged; the Lab shows them | |
| **4** | **Official exports** | | |
| 4.1 | ChatGPT: Settings → Data controls → Export data; download the ZIP from the email | | |
| 4.2 | In the panel: open Import Official Data Export, choose the ZIP | "N conversations in the ChatGPT data export. Nothing has been imported yet." | |
| 4.3 | Search for a word you know is in one conversation | Only matching conversations listed | |
| 4.4 | Tick two conversations → Import selected conversations | "2 conversations imported…"; only those two appear under Your sessions | |
| 4.5 | Show one; check turns, dates and branches | The service's dates; edited or regenerated turns tagged; "other branch" where applicable | |
| 4.6 | Import the same two again | Not added again ("already imported") | |
| 4.7 | Import all conversations; on the warning, choose OK; then Cancel while it runs | Progress "Imported 10 of …"; "Cancelled…"; the ones imported are complete | |
| 4.8 | Import all conversations again | The rest are imported; "… already imported were not added again" | |
| 4.9 | Claude: Settings → Privacy → Export data; repeat 4.2–4.5 | As above; "order as listed" if the export gives no message links | |
| **5** | **Claims and records** | | |
| 5.1 | In a session: Mark a claim in an AI turn (select a passage first); record a development at a later turn | Claim CL-001 with the development | |
| 5.2 | Review and redact: Suggest terms; redact one | The term is shown as redacted | |
| 5.3 | Tick "I have reviewed…"; Other ways to export → Download as a Research Session Record | A `.spl-record.json` file is saved | |
| 5.4 | Live Lab: Research Interaction → Research conversation → Import → choose the file → Read it → Add as a new conversation | The conversation is added; redacted term absent | |
| 5.5 | Lab → Claim History | CL-001 listed with its development, and Open goes to it | |
| 5.6 | Lab → Methods Report | The conversation in section 2.8 / Appendix H, with the Companion's provenance | |
| **6** | **Sessions** | | |
| 6.1 | Close Chrome with a session open; reopen | The session is paused; nothing is lost | |
| 6.2 | Back up all sessions; Delete all; Restore from the backup | All sessions back | |
| **7** | **Accessibility (by hand)** | | |
| 7.1 | Use the panel with the keyboard only (Tab, Shift+Tab, Enter, Space) | Every control reachable, with a visible focus outline | |
| 7.2 | Optional: NVDA or Narrator | Headings, buttons and status messages are announced | |
| **8** | **After the merge (production integration)** | | |
| 8.1 | Transfer to Scholarly Prompt Lab (one session) | The Lab opens, shows it for review with "Add to project" (your project preselected if its name matches; or A new project…), and adds it | |
| 8.2 | Tick two sessions → Transfer the selected sessions | Both listed; added after review | |
| 8.3 | Download the research record (`.spl-companion.json`) → import in the Lab | Read and added | |
| 8.4 | Existing projects and conversations in the Lab | Unchanged after the update | |

Automated checks (axe-core) found no violations in the panel. That does not prove full accessibility compliance, so steps 7.1 and 7.2, by a person, matter.

**Report for part 3, without any conversation content:** the service, the number of interactions, the method shown in the preview, the totals found against the real totals, and what was flagged. That is enough to correct the reader if a service's copy is read wrongly.
