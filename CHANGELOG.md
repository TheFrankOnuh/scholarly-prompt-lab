# Version history

This page lists every version of the Scholarly Prompt Lab, newest first.

**How to read the numbers.** Each part of a version number is a whole number, so 0.12 means "twelve" and comes after 0.5. Versions that begin with 0 were development versions. Version 1.0.0 is the first full release.

**Why some numbers are missing.** The Lab was released publicly at milestones only. Versions 0.4 and 0.6 to 0.11 were working versions between those milestones. They were never published as releases, and the work done in them is listed below under the release that followed.

To cite the Lab, use the DOI that always opens the latest version: [10.5281/zenodo.24521711](https://doi.org/10.5281/zenodo.24521711).

## 1.12.0, December 2026: consolidation (prepared for review, not yet released)

**Storage**
- Research projects are kept in the browser's database (IndexedDB) instead of localStorage, whose allowance of about 5 MB was shared by every project and by every site at the same address. Existing projects are copied, checked record by record, and only then switched. The originals are kept until you choose **Free the old storage**, which first saves a backup file of them. An interrupted or unverifiable move falls back to localStorage and runs again next time. See [docs/storage.md](docs/storage.md).
- The storage warning now appears as soon as a change cannot be saved, says so plainly, offers **Try again**, and disappears once a save succeeds. Before this version it stayed on screen for the rest of the visit, and further edits were silently not saved. Leaving or reloading the page while a change is being written asks first.
- **Back up all projects** in one file. **Restore** reads a single project, an all-projects file or a file of original records, and adds the projects beside those already there.
- A very long prompt is previewed with its middle left out; Copy, Download and the Methods Report use the whole prompt. In 1.11.0 a source text of about 1.4 MB on one line froze the page for more than 30 seconds.

**Research Mode navigation**
- **Research Design · Research Interaction · Sensitivity Study · Claim History · Methods Report**, then **Methodology** and **Library**. These were Build, Log & evaluate, Sensitivity study, Methods report and CONTEXT framework. Links of earlier versions (#build, #log and so on) still work.
- **Claim History across the project**: every claim in every conversation, with its recorded developments in order; filters, CSV export, claims compared by label across conversations, and Open in context. Claims are still stored with their conversations.
- **Methodology** states the status of each of the Lab's frameworks. CONTEXT and the four roles of AI are frameworks proposed in the Lab and not empirically validated. The library's theories are established scholarship. Examples and specimens are constructed illustrations. It also offers **Cite this version**.
- **Library**: adding your own theories and disciplines moved here from Research Design, which links to it. The theory library now starts folded.

**Teaching Mode navigation**
- Instructor: **Overview · Activities · Student Work · Claim Analysis · Independent Claim Defence · Assessment and Feedback**, then **Reports**, **Resources** and **Data and backup**. Students see their own tasks in order: My activities, My baseline, My research interaction, My claims, Claim defence, Feedback, Data and backup. Links of earlier versions still work.
- **Reports** is one reporting centre that lists every teaching report by audience; each is still exported on its own.
- "Perspective" is now **View as**, and says that it is not a login or access control.

**Institutional identity**
- The fictional demonstration is the **Teaching Demonstration**, with neutral identifiers, course and dates, and a facilitator guide. Its content is unchanged. A demonstration saved by 1.11.0 is renamed in place, keeping changes made in it. Files made from it still import.
- Event- and institution-specific names were removed from the software, documentation, metadata, screenshots and tests, and a check in CI keeps them out. This version history is left as it was written.

**Scholarly records**
- `.zenodo.json` now gives the Research Session Protocol's version as 0.2 (it said 0.1). It also mentions Teaching Mode and says that the frameworks are proposed. Both changes reach Zenodo only with the next archived release.
- The CONTEXT framework document marks its Aba Women's War example as a constructed illustration, not a recorded result.
- A release reconciliation plan for GitHub and Zenodo: [docs/consolidation/RELEASE-RECONCILIATION.md](docs/consolidation/RELEASE-RECONCILIATION.md).

**SPL Research Companion** (on the branch `feature/research-companion`)
- Reads files from the Research Companion browser extension (`spl-companion-transfer` 1.0 for one session, 1.1 for several) in Research Interaction and in Teaching Mode, and receives sessions the researcher has approved and chosen to transfer, after review. The same record is never added twice, and nothing is overwritten. See [docs/extension/](docs/extension/README.md).
- A conversation printed to PDF is always imported as a new conversation, even from inside an existing one: messages from different files are never combined automatically (Research Companion 0.4.2 removes its supplementary-copy import for the same reason).
- Records from the Research Companion 0.4.1: messages restored or supplied by the researcher keep their own provenance, gaps keep their places and resolution, differences from supplementary copies are listed, and researcher-declared content origins are kept and shown on the message. Claim History notes when a claim first appears in material declared as from elsewhere, and Independent Claim Defence may propose a question about the student's own reasoning there (template J2), attributing nothing.
- **Import a conversation printed to PDF** in Research Interaction (Import conversation → choose or drop the PDF), without the Companion. Read on this device with the bundled PDF.js (upgraded from 4.10.38 to 6.5.438, legacy build, unmodified; also used for PDF sources). Speaker markers from labels and layout; every recoverable message in order with its page; messages the PDF does not contain kept as gaps, never filled in; the record marked partial; the original PDF kept on request. See docs/extension/PDF-IMPORT.md.
- Companion records and transfers can be added to the open project, another existing project, or a new project created during the import; duplicates are checked in the chosen project (Research Companion 0.2.0).
- Optional, off by default: anonymous counts of ten features used, with nothing but the feature's name ([docs/extension/ANALYTICS.md](docs/extension/ANALYTICS.md)).

**Tests**: new unit tests for storage and the renaming; new browser checks for storage, Research Mode navigation and Research Mode accessibility (axe-core: no violations).

## 1.11.0, December 2026: Teaching Mode

- **Teaching Mode**, an educational extension opened from a new **Research Mode | Teaching Mode** switch in the project bar. Research Mode stays the default, and its workflows, criteria, records, exports and reports are unchanged. Switching saves typed research work first and only hides the research sections.
- **Activity designer** with versions, duplication, archiving, student packages (checked to contain no instructor material) and instructor files; a per-activity educational rubric.
- **Independent baseline** with preserved original submissions, documented revisions, reopening with a reason, recorded conditions and accommodations.
- **Prompt authorship and provenance**: ten declared categories, five provenance labels kept apart, stages and a lineage view with differences. No authorship is inferred.
- **Research interaction** using the Lab's existing functions: copy a research conversation, import a Research Session Record or a transcript, or use teaching specimen SPL-UC-003; teaching copies of research projects; quotation checks.
- **Claim analysis**: Claim History with each development attributed to the student or the AI system, AI-initiated revisions marked, an evidence map and an educational overlay.
- **Linguistic annotation** (optional): fourteen categories, transparent local rules whose candidates count only once a person accepts them.
- **Independent Claim Defence**: questions in ten categories generated offline from the student's record, reviewed, approved and released by the instructor; written, oral, in-class or alternative formats. **Transfer assessment** with criteria.
- **Assessment and feedback**: instructor judgements by source of evidence (baseline, expressed complexity, defence, transfer) on a proposed, unvalidated five-dimensional framework; a descriptive comparison with alternative explanations always shown and no composite score.
- **Class management**: courses, pseudonymous rosters (CSV import that never stores other columns), submission import with duplicate detection, revisions and an inbox; cohort summaries and gradebook export.
- **Seven teaching reports** in Word, PDF, Markdown and JSON, with redaction; an optional, off-by-default **research configuration** with an ethics reminder, independent coding, adjudication and a pseudonymised dataset export.
- **Six teaching activities** and the **Spark 2027 demonstration** ("The Prompt as Method: Assessing Student Thinking When AI Can Ask the Questions Too") with four fictional students, a presentation view, a reset that touches only the demonstration, and a workshop guide.
- Teaching records are kept in a separate browser database with conflict detection, recovery, backup, restore and retention controls. Teaching Mode works offline and sends nothing anywhere.
- Checked with axe-core (WCAG 2.0, 2.1 and 2.2, A and AA) on all sixteen areas at phone, tablet and desktop sizes in light and dark themes: no violations. 49 new automated tests; all existing tests pass unchanged.

## 1.10.1, December 2026

- Research conversations: the word "null" no longer appears inside each turn. It came from empty parts of a turn (for example the version controls of a turn with only one version) being written out as text. Every part of the conversation screens now leaves empty values out, and an automated test guards this.
- Methods report on phones and tablets: wide tables scroll sideways inside the report page instead of running past its edge onto the page background. In dark mode their headings were hard to read there; they now always sit on the report's white page.

## 1.10.0, December 2026

A new layout for the Lab, the Research Workspace, explored with Google Stitch and chosen by the author from two proposals. The fonts, colours, wordmark, wording, research workflows, records, exports and methods report are unchanged.

- **Project bar.** One slim band across the top: the wordmark and "The prompt as method." on the left; the project menu, New project, Manage projects and Language on the right. It stays in view while scrolling. Tools now start about 80 pixels from the top of the page on desktop, instead of about 275.
- **Navigation rail.** On desktop and large tablets the five areas (Build, Sensitivity study, Log & evaluate, Methods report, CONTEXT framework) are listed down the left under "This project", numbered in order and always in view.
- **Phones and tablets.** The five areas sit in a bar at the bottom of the screen, all visible at once (only three fitted before).
- **Working document and inspector.** The work sits on a white page beside the rail. In Build, the prompt is shown as the inspector, a full-height column on the right ("Inspector · Your scholarly prompt"). In Log & evaluate, the summary and exports form the inspector.
- **CONTEXT framework.** The seven dimensions are set as a reference list with large rubric letters and italic guiding questions; the four roles of AI are set in four ruled columns.
- The description line and the free-software line no longer appear in the header. They remain in the page description, the README and the citation.
- Checked with axe-core (WCAG 2.0, 2.1 and 2.2, A and AA) on all five tabs in light and dark mode at phone, tablet and desktop widths: no violations, no sideways scrolling.

## 1.9.1, November 2026

- The Build tab no longer opens with the heading "Design the research prompt" and its introductory sentence. The start controls (Start my own research, Load your own files, Take the guided demo and the worked examples) now sit directly under the tabs.

## 1.9.0, November 2026

DOI: [10.5281/zenodo.24592473](https://doi.org/10.5281/zenodo.24592473)

Versions 1.5.1 to 1.8.0 were published on the site only and not archived separately. Their changes are archived in this version.

**Log and evaluate.** The tab opens with "Log and evaluate" and a short description, and a record-type switch: *Single output* or *Research conversation*.

**Research conversations: getting started.** With no conversations yet, the section shows one empty state: "No conversations recorded yet", with two actions.
- *New conversation* opens Build at "Document this as a research conversation", with a short note on what to do. Copying the prompt registers the session.
- *Import conversation* opens the import directly: a pasted transcript, an SPL Research Session Record, a checkpoint, a file or a ChatGPT or Claude export. The conversation is created as part of the import; there is no need to create an empty one first. A later checkpoint or the transcript is imported into an existing conversation from that conversation's own Import button, without repeating turns already recorded.
- A *Recording and verification guide* opens beneath them, with a link to Build. An empty conversation can still be created by hand.
Once a conversation exists, the empty state gives way to the list and the open conversation.

**Local storage.** A compact line ("Local storage · 6.8 MB used") opens to show the storage the Lab uses on this device, the browser's estimated quota (described as an estimate, not guaranteed space), whether the browser has agreed to keep the data, and advice when storage is nearly full or may be cleared. *Back up project* saves the open project with its research conversations.

**Terminology.** "Research conversation" names the record type throughout. Original conversation records take precedence over AI-generated session records, and discrepancies are "documented discrepancies"; the phrase "record of truth" is no longer used. Places are named by their labels (Build, under Testing and record-keeping), not by step numbers. French and Spanish translations of the new Log and evaluate wording are added, awaiting review like the rest.

## 1.8.0, November 2026

**The header.** The product name, Scholarly Prompt Lab, is again the principal identity, with the wordmark at its approved size and position. Version 1.7.0 had set "The prompt as method." larger and bolder than the product name; it now has the tagline style approved in 1.4.0, with the description and the free-software line below it in a lighter, smaller type. The wording approved for 1.7.0 is unchanged. The wordmark is now a link back to the start of the Lab (Build, top of the page). It does not reload the page, saves typed work first, closes any open dialog, works offline, and keeps keyboard focus visible; it has no underline and only a quiet change on hover.

**Conversational research, completed.**
- *SPL Research Session Protocol, version 0.2 (draft).* AI provider and product are recorded separately; tools used, external retrieval, custom instructions and message timestamps are added; a record can mark a turn as not exact, suggest follow-up purposes, claims and decisions, and record a change of model; the closing review produces the record at once with missing items marked. Records made under version 0.1 are read unchanged.
- *Branches.* A conversation is a tree: regenerated responses and edited prompts are kept as versions, with a Branches view and "version 2 of 3" controls. AI-generated records are compared with the branch shown.
- *Provider exports.* ChatGPT and Claude data exports (the ZIP file or conversations.json) can be imported: the conversation chosen, its times, the model of each message and, for ChatGPT, its branches. Tested with constructed samples; not yet with real exports.
- *Records within records.* A checkpoint that reproduces the researcher's commands, or a completed record that reproduces an earlier checkpoint, is now read correctly: markers inside a turn's text stay part of the text. A reworded prompt is recognised as the same turn with different wording. A turn found only in the AI's record leaves the conversation when the original is imported, and is kept as a recorded difference. Gaps are marked filled when a later record supplies the turn.
- *Claim History*, *conversation-level observations* and *researcher decisions*, with definitions, guidance and limitations; developments recorded on each turn (evidence introduced, changes of instruction, scope or theory, errors and whether they recur, corrections, decisions).
- *Follow-up prompt builder*, with designed and submitted prompts compared.
- *Timeline* of each conversation, with discrete marks and no lines between scores.
- *Conversations in the Sensitivity study*: each condition can be copied as a documented conversation; conversations can be compared by group, with their conditions, model information, prompts by position and equivalent claims, and warnings where designs or metadata limit comparison.
- *Redacted copies* for sharing, marked as redacted; the original is unchanged.
- *Exports*: transcripts as Word and PDF; AI response history; classified interventions; turn evaluations; analytical records; claim histories; metadata with every assertion; checkpoints with their original text.
- *Metadata*: guidance by environment; sources that disagree are flagged until the researcher resolves them; a statement of how the model was identified; the session end date is required once the session has ended.
- *Evaluation*: quotation checks and a second-model assessment for each response, recorded as suggestions apart from the researcher's scores; administrative messages can be included in scoring.
- *Prompt verification view*, with "restore an omitted prompt".
- *Methods report*: section 2.8 and Appendix H now cover branches, checkpoints, the three reviews, developments, observations, Claim History, decisions, comparisons and suggestions; Appendix E counts conversation records.
- *Teaching case SPL-UC-003*: the first teaching case pursued as a documented conversation, built from the Lab's own import code.
- *Documentation*: provider exports; software testing and empirical validation; a requirements traceability matrix for the 33-section specification.

## 1.7.0, November 2026

- **Research conversations.** Log & evaluate records either a single output, as before, or a whole conversation with an AI system: every researcher prompt verbatim, every response, administrative exchanges kept apart, and gaps recorded where turns are missing. Conversations are kept with their project in the browser's IndexedDB storage, travel with project backups (backup format version 2; earlier backups still restore), and are copied or deleted with their project.
- **SPL Research Session Protocol, version 0.1 (draft).** In Build, under Testing and record-keeping, *Document this as a research conversation* adds the protocol and a session identifier to the prompt, with a choice of reminder interval, and offers seven session commands to copy: start, review metadata, confirm metadata, save a checkpoint, end, resume and status. The protocol is off by default; the Lab advises leaving it off when the AI system's own behaviour is the object of study. Specification: docs/research-session-protocol.md.
- **Original conversation records take precedence over AI-generated session records.** A record or checkpoint written by the AI system is read, checked for cut-off parts and numbering gaps, and aligned with what is already recorded. When a copy of the conversation is imported, its wording is kept, and every difference from the AI's record (differing wording, a left-out turn, a turn only the AI record contains) is recorded and shown word by word. Coverage is complete only when the researcher confirms it, never while a gap is recorded and never on the AI system's word.
- **Metadata with provenance.** Each value about the AI system and the session keeps where it came from (the Lab, the provider, the AI system, the researcher, official documentation) and whether it was checked. Values are never overwritten; corrections are added. “Not exposed by provider” counts as complete documentation.
- Each researcher prompt can be classified with a follow-up taxonomy (version 0.1), and each response scored on the six criteria, with *not applicable* allowed with a reason. Exports: the Research Session Record (JSON, with a JSON Schema in schemas/), a transcript, the researcher's prompt history (Markdown and CSV) and all turns with their evaluations (CSV).
- The methods report gains section 2.8, Conversational research, and Appendix H, Conversational research records, for conversations included in the report. Reports for studies without conversations are unchanged, and prompts without the protocol are exactly as before.
- New documentation: the protocol specification, the session commands, research metadata and provenance, conversational research, the follow-up taxonomy, conversational evaluation, and a specification for Claim History, planned for a later version. The protocol wording and command texts in the documentation are generated from the code, and a test fails if they drift apart.
- The header now reads: “The prompt as method. Design, document and examine how scholarly knowledge develops through human–AI interaction. Free and open-source research software for the humanities and social sciences.” The page description, the installed-app description, the README, CITATION.cff, codemeta.json and .zenodo.json say the same, and link previews have a title and description.

## 1.6.0, November 2026

- The interface is available in English, French and Spanish, chosen from the Language menu at the top right and remembered on the device. The French and Spanish translations are awaiting review by fluent speakers, and the Lab says so in a line in the footer. The prompt, the methods report, the theory library and everything the researcher types are never translated. An automated test checks that every translated entry matches wording the Lab really uses, and that the languages cover the same wording.
- Text in any script: every text field follows the direction of the script typed into it, and each paragraph takes its own direction, so sources in Arabic, Hebrew, Persian or Urdu read right to left beside English. Quotation checks were tested with Arabic and Hebrew sources.
- The framework guide sets out how CONTEXT relates to existing work: guidance on disclosing AI use, datasheets and model cards, tool criticism, and the FAIR and CARE principles. Dimension N now asks researchers to apply the CARE Principles for Indigenous Data Governance where their sources concern Indigenous peoples. Every reference was checked against Crossref or the publisher's page.
- codemeta.json describes the software in the format used by research-software archives, and is kept in step with each version.
- A screen-reader test script (docs/accessibility-testing.md) sets out twelve tasks for testing with NVDA, VoiceOver or TalkBack.
- A draft paper for the Journal of Open Source Software is in paper/.

## 1.5.1, November 2026

- The theory library under Theoretical orientation can be folded away with "Hide the theory library", in one step at a time and when all steps are shown on one page. The chosen theories stay visible. The choice is remembered on the device; without one, the library starts folded when the design already has theories. The guided demo opens it when it needs to.

## 1.5.0, November 2026

DOI: [10.5281/zenodo.24575498](https://doi.org/10.5281/zenodo.24575498)

Versions 1.2.1 to 1.4.1 were published on the site only and not archived separately. Their changes are archived in this version.

- Two teaching cases, documented in the guide [Research applications and methodological use cases](docs/research-use-cases.md): SPL-UC-001, equality, citizenship and political belonging in the Declaration of Independence (1776) and the Declaration of Sentiments (1848); and SPL-UC-002, cultural rights and collective knowledge in the African Charter on Human and Peoples' Rights and the United Nations Declaration on the Rights of Indigenous Peoples. Every quotation and reference in the guide was checked against its source.
- A teaching case is chosen from the Worked example menu and opens as a new project with its research design, procedure, source passages, working definitions and study-level AI uses. The project that was open is kept as it is.
- While a design started from a teaching case, the Build tab shows a notice that the worked responses and scores in the guide are constructed teaching specimens, and the downloaded research design carries the same notice.
- A worked example can now bring its own analytical procedure and its own theoretical orientations. The seven existing worked examples are unchanged: their prompts, research design downloads, study protocols and methods reports are identical to version 1.3.1.
- The Discipline field shows an arrow at its right edge, which opens or closes the full list of disciplines.
- Disciplines are listed in alphabetical order, as are their groups. Typing a discipline and pressing Enter chooses the exact match.
- "+ Add your own discipline" and "+ Add your own theory" no longer show a second plus sign.

## 1.4.1, November 2026

- Privacy and data storage stays readable when the pointer rests on it: the text turns petrol and is underlined. In 1.4.0 the button was filled with dark petrol on hover, which left its text at a contrast of about 1.3:1. Every other button and link was checked and keeps a contrast of at least 4.5:1 on hover, and an automated test now guards this.
- The footer and the README say "Developed by" in place of "Created by".

## 1.4.0, November 2026

A new visual identity and a redesign of the interface. The research workflows, the prompts, the stored records, the scoring and the methods report text are unchanged: for all seven worked examples, the prompt, the research design download, the study protocol and the report text are identical to version 1.3.1.

- Typefaces: Source Serif 4 for headings, the methods report and the framework guide; IBM Plex Sans for the interface; IBM Plex Mono only for text sent to an AI system or stored verbatim. All three are under the SIL Open Font License, are stored with the Lab and are saved for offline use, so no visit reaches a font service. They cover Latin, Greek, Cyrillic and Vietnamese (Plex Mono has no Greek).
- Colour: petrol blue as the primary colour, with rubric, the red of manuscript rubrication, for CONTEXT letters and section numbers only. Every text pair measures at least 4.5:1 in light and dark mode.
- Nine text sizes in place of twenty-two, and none below 13 pixels.
- The project controls are in the header, with Manage projects opening as a panel.
- Build has a title and a one-line introduction, with the start options beside it. "Start my own research" is the main action, and "Clear form" is set apart from the start options.
- The step rail shows each step's full name. On phones it shows "Step 3 of 7" with the step name.
- The panels around each region are removed. Only the prompt keeps a sheet of its own.
- CONTEXT coverage is shown as the seven letters of CONTEXT, each underlined once that dimension is covered.
- Buttons have three levels, with line icons from Lucide (ISC licence) always beside a word. Quotation checks show a word and an icon for each result.
- Evaluation scores are chosen from a row of buttons from 1 to 5. A suggested score is outlined and labelled; a confirmed score is filled.
- The methods report is shown as a document, with section numbers in rubric and each CONTEXT status written out and coloured. The Word export uses Source Serif 4 where it is installed and Georgia otherwise.
- The wordmark and the app icon are redrawn in Source Serif 4.
- On touch screens every control is at least 44 pixels tall, the open tab stays in view, and the prompt sheet scrolls as one area.
- Fixed: the maskable app icons were not saved for offline use.

## 1.3.1, November 2026

- Install the Lab on this device keeps its gentle pulse until the Lab is installed. If the installation prompt is dismissed, the option stays available. There is no animation when reduced motion is requested.

## 1.3.0, November 2026

The methods report becomes a methodological reporting engine that connects research design, documented AI use and scholarly evaluation.

- The report keeps four kinds of statement apart: what the research design intends, what the researcher reports, what the Lab's records document, and what the researcher confirmed. Selecting a commitment or an AI-use category no longer produces a claim that an activity, check or evaluation took place.
- New heading, "AI-Assisted Research: Methodological Report", generated with the date, version and DOI. Revised section headings, and two new appendices: F (prompt-sensitivity analysis, where conditions, AI systems or repeated runs can be compared) and G (evaluation criteria and scoring records).
- The CONTEXT assessment uses four statuses (Not addressed, Specified, Documented, Not applicable) assigned by rules for each dimension. Researchers can record why a dimension does not apply.
- Prompts are reproduced verbatim with an identifier, condition, status (copied and recorded with the run, or rebuilt from the design), Lab version and linked output records.
- Missing information, activities not yet undertaken and inapplicable activities are marked differently, and each [To complete] note names exactly what is missing.
- Limitations are generated from the research design and the records, including the evidential status of outputs when AI is the object of study.
- The software citation uses the version DOI when the release metadata records one, and otherwise the DOI for all versions.
- Fixed: a criterion with no score was counted as confirmed when summarising evaluation.

## 1.2.4, November 2026

- Log & evaluate: revised wording for all four steps (Record the run, Quotation verification, Evaluate the output, Review and save), the six evaluation criteria, second-model evaluation and the options for how an output was used. Stored values are unchanged, so earlier entries read correctly.
- "What 1, 3 and 5 mean" is now "Scoring guidance".
- The quotation checks now say that a matching quotation shows only that the words appear in the source, and does not establish that a claim is accurate.
- The methods report no longer treats a second AI system's evaluation as independent review.
- Methods report: outputs logged after the selection was saved are now included automatically. Outputs the researcher unticked stay out.
- The privacy statement opens and closes when selected, with a small animated indicator, and no longer has a border.
- Install the Lab on this device is shown wherever the Lab can be installed, draws attention with one brief animation (none when reduced motion is requested), and gives instructions in browsers that install only from their own menu.

## 1.2.3, November 2026

- Methods report: eleven ways of using AI, including literature discovery and review, research design and instrument development, comparative analysis, and research writing and editing. Writing assistance is disclosed in three separate kinds: language and copyediting, structural and argumentative revision, and content generation and drafting. Choices saved by earlier versions are kept.
- Methods report: the logged outputs that belong to the study are now chosen one by one from a list, and the choice is saved with the report and the project. This replaces a two-option menu that stayed empty when the Lab was opened directly on the Methods report tab.

## 1.2.2, November 2026

- Revised text for three parts of the Build tab: Testing and record-keeping, the note under the analytical procedure, and Research design.
- Revised text for Sources and their context, Output format and Analytical standards (the eleven standards keep their meaning and their place in the prompt).
- A revised privacy statement, Privacy and data storage, in the footer.
- Revised text for Testing and record-keeping and for the introduction to the Prompt-sensitivity study.
- Every reference to a dimension now reads in one format, for example "CONTEXT dimension C: Conceptual grounding": the Build step captions, the CONTEXT coverage list, the research design download and Appendix E of the methods report.

## 1.2.1, November 2026

- Revised text for the CONTEXT framework: its introduction, the seven dimensions, the four roles of AI in humanities research and the closing statement, in the Lab, the README and the framework guide.
- The framework is no longer described as a proposal.
- Revised introduction to the Methods report tab, and revised note under the button that rebuilds the report.

## 1.2.0, November 2026

DOI: [10.5281/zenodo.24569839](https://doi.org/10.5281/zenodo.24569839)

The rest of the interface, after the Build tab.

- Log & evaluate is now four steps with the same progress rail: record the run, check the quotations, score the answer, and review and save. If a required field on an earlier step is empty, the Lab opens that step and points to the field. The list of saved entries appears once there is one.
- Log & evaluate has a title and a line saying what the tab is for, like the other tabs.
- The Sensitivity study shows the first lines of each version of the prompt, with Copy and "Show the full prompt" side by side.
- The privacy statement sits in the footer only and appears when the pointer rests on it or it receives keyboard focus. Escape closes it. The privacy line at the top of the page is gone.
- Build step 5 is now titled Output Format.
- Checked with the axe-core accessibility checker on every step and tab, in light and dark mode and on a phone-sized screen, with no failures.

## 1.1.0, November 2026

Published on the site only, not archived separately. Its changes are archived in 1.2.0.

A redesign of the Build tab in response to feedback about the interface.

- Build is now seven steps with a progress rail. One step shows at a time, with Back and Next, and a single button shows all steps on one page for those who prefer it. A step's number is filled in once it has answers.
- The privacy notice, the project bar and the start options now sit in two compact rows instead of three large panels.
- A theory's key works, concepts and critiques open in a side panel, so the theory list stays short.
- On phones the prompt sits in a panel at the bottom of the screen that opens and closes.
- The guided demo moves to the right step automatically.
- Checked with the axe-core accessibility checker on every step, the side panel and every tab, in light and dark mode, with no failures.

## 1.0.1, November 2026

DOI: [10.5281/zenodo.24544927](https://doi.org/10.5281/zenodo.24544927)

- A cookie-free visit counter. When the Lab is opened online, GoatCounter counts one visit and receives the page address, the website that linked to the Lab and the screen size. It receives nothing a researcher types or loads, and no visit is counted when the browser asks sites not to track it.
- The privacy statement now says exactly what is counted.

## 1.0.0, November 2026: first full release

DOI: [10.5281/zenodo.24526790](https://doi.org/10.5281/zenodo.24526790)

- Research projects. A researcher can keep several studies apart, each with its own questions, theories, sources, prompt, log, scores and report details.
- A whole project can be saved as one backup file and restored on another computer.
- Work saved in earlier versions becomes the first project automatically.
- The header subtitle uses the full width, and the guided demo no longer states how many steps it has.

## 0.12.0, November 2026

DOI: [10.5281/zenodo.24525460](https://doi.org/10.5281/zenodo.24525460)

Changes made in response to an external review:

- One version number, held in a single file, with an automated test that fails if any part of the Lab disagrees.
- The message that the Lab works offline appears only after every file is confirmed saved.
- A SHA-256 fingerprint of the exact source text is stored with each logged output and printed in the methods report.
- Every prompt tells the AI system to treat source text as material for analysis, and the Lab warns when a source contains wording that reads like an instruction to an AI.
- Each evaluation criterion shows what a score of 1, 3 and 5 means.
- A privacy statement in plain words.
- Four accessibility problems found by an automated audit were fixed.

### Built in development versions 0.6 to 0.11 (not released separately)

- The theory library was rebuilt: 176 entries, each labelled by type, with key works in Harvard style, core concepts and critiques. All 427 references were checked against library catalogues, and those that could not be fully confirmed are marked.
- 80 disciplines in six groups, with the option to add and propose a discipline.
- Procedures are built from the discipline's conventions, each framework's own steps and the prompting technique. A research design section records the unit of analysis, the corpus and working definitions.
- Standards are grouped, and the Lab stops asking for quotations when no sources are supplied.
- Duplicate theories are detected, and companion theories are suggested.
- The AI methods report: an AI-use statement, a methods section and appendices, for Word or PDF.
- Community proposals for theories and disciplines, with automatic checks and review by an editor.
- A guided demo, offline use, and the option to install the Lab like an app.
- Automated tests that run on every change.
- Twenty-one problems found by an independent code review were fixed.
- An accessible colour system, numbered section headings in plain language, and a wordmark.
- Seven worked examples from different regions and periods.

## 0.5.0, November 2026

DOI: [10.5281/zenodo.24522303](https://doi.org/10.5281/zenodo.24522303)

- A searchable theory library across twelve fields, with the option to add your own theory.
- Automatic checks of every quotation in an AI answer against the researcher's sources.
- Suggested evaluation scores that count only when the researcher confirms them.
- An evaluator prompt for a second opinion from another AI system.
- A guide to what to do after copying the prompt.

Version 0.4 was a working version between 0.3.1 and 0.5.0 and was not released.

## 0.3.1, November 2026

DOI: [10.5281/zenodo.24521712](https://doi.org/10.5281/zenodo.24521712)

- The same features as 0.3.0. This was the first version archived on Zenodo with a DOI.

## 0.3.0, November 2026

- The first public version: the prompt builder organised by the CONTEXT framework, a four-condition sensitivity study, an evaluation log, and loading of PDF, Word and text files with a review step.
