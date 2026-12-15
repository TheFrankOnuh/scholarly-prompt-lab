<p><img src="assets/logo/wordmark.svg" alt="Scholarly Prompt Lab" width="420"></p>

# Scholarly Prompt Lab

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24521711.svg)](https://doi.org/10.5281/zenodo.24521711)

**The prompt as method.**

Design, document and examine how scholarly knowledge develops through human–AI interaction.

Free and open-source research software for the humanities and social sciences. It supports three research modes: single-prompt analysis, prompt-sensitivity studies, and documented research conversations, in which every follow-up prompt is part of the record. It works offline, and nothing is uploaded.

When scholars hand interpretive work to a generative AI system, the wording of the prompt becomes part of how knowledge is produced. Change the prompt and you may change the history the machine tells. The Scholarly Prompt Lab treats the prompt as a research instrument: something to design with care, test for stability, and document so that others can audit it.

It is for scholars in the humanities and social sciences anywhere in the world. It takes particular care with languages, histories and knowledge traditions that are under-represented in AI training data, where a model's errors are most likely and hardest for an outsider to see: diacritics and tone marks are preserved and checked, indigenous-language terms are kept in their original form, and culturally sensitive readings are flagged for expert review.

## What it does

Research Mode has five main areas, in the order of a study, and two secondary ones.

| Area | Purpose |
|---|---|
| **Research Design** | Turn a research question into a structured scholarly prompt: theory, technique, sources, cultural context, contested terms, output format and safeguards. A live meter shows how much of the CONTEXT framework the design covers. |
| **Research Interaction** | Choose the record type: **Single output** or **Research conversation**. For a single output: paste an AI system's response and the Lab checks it automatically against your own sources: every quotation is marked exact, near (with the real wording shown) or not found; dropped Igbo or Yoruba diacritics, cited documents that are not loaded, names and numbers from outside the source, missing alternative readings and copy-paste debris are all flagged. These findings fill an **Errors found** list for the scholar to review. Scores for traceability, plurality and calibration are **suggested** with their reasons; an optional **second-model evaluation** suggests scores for accuracy, context and misrepresentation. Every suggestion must be confirmed or changed by the scholar, only confirmed scores are averaged, and the Lab records how often the scholar agreed with each kind of suggestion. Export JSON, CSV or a Markdown report. |
| **Sensitivity Study** | Generate the same task under four conditions (baseline, theory-grounded, context-grounded, evidence-constrained) with an identical output specification, so the results can be compared. Download a full study protocol. |
| **Claim History** | Every knowledge claim recorded in the project's research conversations, in one place: where it first appears, and how it was challenged, supported, reworded, qualified or withdrawn, in the order of the conversation. Filter by conversation, development or words; compare claims given the same label across conversations; download as CSV. The Lab records developments and never classes a claim as accepted, rejected or verified. |
| **Methods Report** | Drafts an AI-Assisted Research: Methodological Report from your records: a generative AI disclosure, a research methodology section (AI systems and conditions of use, prompt design, execution, output verification, researcher evaluation, integration of outputs, limitations) and appendices with every prompt verbatim, the output records, identified errors and decisions, references, a CONTEXT framework assessment, and, where the records allow, a prompt-sensitivity analysis and the scoring records. It keeps what the design intends, what the researcher reports, what the records document and what the researcher confirmed apart, and never claims an activity that is not recorded. Missing information is marked *To complete*. Editable in the page, then downloaded for Word or saved as PDF. |
| *Methodology* | The CONTEXT framework and four roles AI can play in humanities research, both proposed in the Lab, and the status of each of the Lab's frameworks: what is established scholarship, what the Lab proposes, and what is a constructed illustration. |
| *Library* | Add your own theories and disciplines to the theory library, and propose them for everyone. |

**Research conversations.** Much AI-assisted research is a conversation: the researcher asks, reads the answer, then clarifies, challenges, corrects or extends it. In Research Design, under Testing and record-keeping, tick *Research conversation*: the prompt gains the [SPL Research Session Protocol](docs/research-session-protocol.md) (version 0.2, a draft whose reliability is still being studied) and a session identifier, and seven [session commands](docs/research-session-commands.md) are ready to copy; each Sensitivity Study condition can also be copied as a documented conversation. In Research Interaction, under Research conversation, import the record the AI system writes, a copy of the conversation itself, or a ChatGPT or Claude data export. **Original conversation records take precedence over AI-generated session records**: the Lab compares the AI's record with it turn by turn, keeps the original wording, and records every difference, gap and missing turn. Conversations are trees, so regenerated responses and edited prompts are kept as branches. Each researcher prompt is kept verbatim with its response, classified by purpose with a [follow-up taxonomy](docs/follow-up-taxonomy.md), and each response scored on the six criteria. The Lab also offers [Claim History](docs/claim-history.md), for each conversation and across the project, conversation-level observations and researcher decisions ([conversational evaluation](docs/conversational-evaluation.md)), a follow-up prompt builder, a timeline, comparison of conversations in the Sensitivity Study, redacted copies, and every export from a [Research Session Record](schemas/spl-research-session-record.schema.json) to a Word transcript. What is known about the AI system is recorded with its [provenance](docs/research-metadata.md). Conversations appear in the methods report as section 2.8 and Appendix H. Teaching case SPL-UC-003 shows the whole workflow. See [conversational research](docs/conversational-research.md), the [requirements traceability](docs/requirements-traceability.md), and [software testing and empirical validation](docs/testing-and-validation.md). If the AI system's own behaviour is what you are studying, leave the protocol off: its instructions change that behaviour.

**Bring your own material.** Paste your own research question and texts, or use *Load your own files* to add PDF, Word (.docx) or plain-text files (.txt, .md, .csv, transcripts). Before anything is used, you see the extracted text, can correct it, and can untick files you do not want. Each file is tagged `[DOC-01: filename]`, `[DOC-02: …]`, and PDFs get page markers `[p. 1]`, so the model can cite them. Files are read inside your browser and never uploaded.

| File type | Supported? | Notes |
|---|---|---|
| Word (.docx) | Yes | Tables and footnotes become plain text. |
| Old Word (.doc) | No | Save as .docx first. |
| PDF with selectable text | Yes | Check that columns, footnotes and headers came out in the right order. |
| Scanned PDF (image of a page) | No | Needs text recognition (OCR) first. The Lab detects these and warns you. |
| Plain text, Markdown, CSV, subtitles | Yes | |

**Procedures that follow your method.** The analytical procedure is built from your choices, not from a fixed template: your discipline contributes its conventions (source criticism for history, glossing for linguistics, performance context for oral literature, and so on); each chosen framework contributes the steps of its own method (for example description, interpretation and explanation for Fairclough, or the four framing functions for Entman); and the technique sets how evidence is handled. A research-design block records the unit of analysis, the corpus and working definitions. Standards are grouped under Evidence, Interpretation, Context and Limits. When the model is asked to answer from its own knowledge, the Lab drops the demand for quotations, which would push it to invent them, and it warns about designs that contradict themselves. Every generated step can be edited, and the Lab never overwrites your edits.

**Disciplines.** Choose from 80 disciplines in six groups (humanities; arts and heritage; communication and media; social sciences; area and identity studies; interdisciplinary and digital), search by typing, or add your own.

**Step by step.** Research Design takes you through seven steps with a progress rail, and Research Interaction through four, one at a time, or all on one page if you prefer.

**Research projects.** Keep several studies apart. Each project has its own questions, theories, sources, prompt, log, scores and report details. Create, rename, duplicate and delete projects, and save a whole project as one backup file that you can restore on another computer or send to a collaborator. Theories and disciplines you have added are shared by all your projects. From version 1.12.0, projects are kept in the browser's database (IndexedDB), with a far larger allowance than before; existing projects are moved and checked automatically, and the originals are kept until you choose to free them. Back up all projects in one file under Manage projects. See [how the Lab keeps research work](docs/storage.md).

**Theory library.** Choose from 176 entries across twelve fields: communication and media; language and discourse; literature, orality and translation; history and memory; African, postcolonial and decolonial thought; gender, race and intersectionality; philosophy and ethics; sociology, anthropology and cultural studies; visual, material and performance culture; religion; digital and data studies; and analytical approaches. Each entry is typed (theory, framework, approach, method, concept, school, movement or critique) and gives one to three key works in Harvard author-date style, the framework's own core concepts and, for contested positions, well-known critiques. All 427 references were checked against library catalogues: 383 were confirmed, and the rest are marked in the Lab. See [how the library was compiled and checked](docs/theory-library.md). Search by name, thinker or idea, filter by field, and combine several theories in one design. You can add your own theories: they are saved in your browser, travel with exported designs, and can be suggested for the shared library with one click. If a theory you add is already in the library, the Lab points you to the existing entry. You can also **propose** your theory or discipline for every user: proposals are checked automatically, reviewed by the editor like submissions to a journal, and, if accepted, appear in the Lab for everyone with credit to you. With one theory selected, the Lab suggests companion theories, drawing on common scholarly pairings and on the words in your research question and loaded material, and says why each was suggested.

Seven worked examples (research designs to start from, not results) are included, from different regions and disciplines: the 1857 uprising in India, the 1929 Women's War in Nigeria, English translations of a Bashō haiku, an Igbo proverb, newspaper editorials on immigration, interviews with care workers, and AI images of Tenochtitlan.

## Privacy

The Lab runs entirely in the browser. It sends none of your work to any server, calls no AI model, and needs no account or API key. The PDF and Word readers (PDF.js and Mammoth, in `vendor/`) are part of the Lab itself and also run on your machine. Your work is saved only in your own browser's storage (its IndexedDB database; see [how the Lab keeps research work](docs/storage.md)). Export it to keep a copy or move it to another device.

This matters for research involving oral histories, interview transcripts or unpublished archives: nothing leaves your machine unless you paste it into an AI system yourself.

The Lab has no server and no accounts, and it never contacts an AI system. Everything you type or load stays in your browser's storage on your device. When the Lab is opened online, one visit is counted by [GoatCounter](https://www.goatcounter.com/), a privacy-friendly, open-source service. It receives the page address, the website that linked to the Lab and the screen size. It sets no cookies, receives nothing you type or load, and records no one's identity. No visit is counted when the browser asks sites not to track it (see `counter.js`, which an automated test checks). Your material leaves the device only when you send it: when you paste a prompt into an AI system (that provider then holds it under its own terms), when you propose a theory or discipline through GitHub or email, or when you share a file you exported. Browser storage is not encrypted by the Lab, so on a shared computer export your work and clear the site's data when you finish.

## Use it

- **Online:** <https://thefrankonuh.github.io/scholarly-prompt-lab/>

  <img src="assets/qr-code.png" alt="QR code linking to the Scholarly Prompt Lab" width="160">

- **Offline:** download the repository (Code → Download ZIP), unzip it, and open `index.html` in any modern browser. No installation needed. Everything works offline except reading PDFs, which browsers only allow when the page is served from a web address. To read PDFs offline, run `python -m http.server` in the folder and open <http://localhost:8000>.

## The CONTEXT framework

| | Dimension | Question |
|---|---|---|
| **C** | Conceptual grounding | What am I investigating, and which concepts inform my analysis? |
| **O** | Operationalisation | What analytical tasks should the model perform, and according to which procedures? |
| **N** | Situated knowledge | Whose knowledge informs the analysis, and what might the model misunderstand or overlook? |
| **T** | Traceability | What evidence supports each claim, and how can I independently verify it? |
| **E** | Evaluation | What makes an interpretation defensible, and whose expertise is needed to assess it? |
| **X** | Cross-model examination | To what extent are my findings influenced by the AI system or the way I formulate my instructions? |
| **T** | Transparency | Does my documentation allow another researcher to examine how I arrived at my findings? |

The full methodological guide is available in [`docs/CONTEXT-framework.md`](docs/CONTEXT-framework.md) in the repository. It also sets out how CONTEXT relates to existing work: guidance on disclosing AI use, datasheets and model cards, tool criticism, and the FAIR and CARE principles for research data.

## Teaching cases

Three worked teaching cases show the Lab applied to small corpora that a reader can check in full: equality and political belonging in the Declaration of Independence (1776) and the Declaration of Sentiments (1848), and cultural rights and collective knowledge in the African Charter on Human and Peoples' Rights and the United Nations Declaration on the Rights of Indigenous Peoples. The guide, [`docs/research-use-cases.md`](docs/research-use-cases.md), sets out for each case the research design, the prompt, a prompt-sensitivity protocol, a constructed specimen response with its review and scores, and a sample methods report.

The third, SPL-UC-003, pursues the first case as a documented research conversation, including an AI-generated record that leaves out a prompt and rewords another, and how the researcher checks it against the original.

In the Lab, choose a teaching case from the Worked example menu. It opens as a new project, so the project you are working on is kept as it is. The specimen responses and scores in the guide were constructed for teaching. They are not records of model runs and are not empirical results.

## Research Companion (browser extension)

The SPL Research Companion is an open-source Chrome extension for documenting AI-assisted inquiry and preserving its provenance. You add each prompt and response yourself (select, paste, or paste a whole copied conversation), or import conversations you select from an official ChatGPT or Claude export. Nothing is captured automatically, and the extension reads no page by itself. Records are then examined in the Lab, by file or by a transfer you approve. It keeps everything in your browser. It is prepared for publication and not yet in the Chrome Web Store. See [`docs/extension/`](docs/extension/README.md).

## Teaching Mode

Teaching Mode is an educational extension of the Lab, opened from the **Research Mode | Teaching Mode** switch at the top. It connects a student's documented inquiry with AI to an independent assessment of the student's own reasoning, with the knowledge claim as the unit of analysis. It keeps apart the intellectual complexity a documented conversation expresses, which may have been written with AI help, and the competence a student demonstrates independently in a baseline, an Independent Claim Defence and a transfer exercise.

Instructors work in six areas (Overview, Activities, Student Work, Claim Analysis, Independent Claim Defence, Assessment and Feedback), with Reports, Resources and Data kept apart; students see their own tasks in order. Instructors design activities, exchange activity packages and submissions with students as files, follow claims through Claim History, generate defence questions offline from the student's own record and review every question before release, record judgements with a proposed five-dimensional educational framework, and export teaching reports. Six teaching activities and a fictional Teaching Demonstration are included. Research Mode remains the default and is unchanged.

Teaching Mode is not an AI-detection, plagiarism-detection or authorship-verification system, calculates no probability of AI authorship, and makes no determination about misconduct. Its framework has not been empirically validated. Teaching records stay in the browser, in a store separate from research projects. See [`docs/teaching/`](docs/teaching/README.md).

## Integrity of sources

When you log an output, the Lab records a SHA-256 fingerprint of the exact source text analysed and prints it in the methods report, so a reader can confirm which text a result refers to. Every prompt tells the AI system that source text is material to analyse and not instructions to follow, and the Lab warns you when a source contains wording that reads like an instruction to an AI.

## Languages

The interface is available in English, French and Spanish: choose from the Language menu at the top right. The French and Spanish translations are awaiting review by fluent speakers, and the Lab says so while they are. Prompts, methods reports and anything you type stay in the language in which they were written. Text fields follow the direction of the script typed into them, so sources in Arabic, Hebrew, Persian or Urdu read right to left. See [`docs/translating.md`](docs/translating.md) to review a translation or add a language.

## Accessibility

Version 1.4.0 was checked with the axe-core automated checker (WCAG 2.0, 2.1 and 2.2, levels A and AA, plus best-practice rules) on all five tabs in light and dark mode, at phone, tablet and desktop widths, with no failures remaining. Every control was checked for a visible focus indicator when reached by keyboard, text pairs meet a contrast of at least 4.5:1, controls are at least 44 pixels tall on touch screens, and all animation stops when the device asks for reduced motion. Automated checks cannot find every barrier, and the Lab has not yet been tested by people who use screen readers. A [screen-reader test script](docs/accessibility-testing.md) sets out twelve tasks that anyone can work through in about 30 minutes with NVDA, VoiceOver or TalkBack. If you meet a barrier, please [open an issue](https://github.com/TheFrankOnuh/scholarly-prompt-lab/issues).

## Versions

The version number lives in one file, `release.js`. `node tools/set-version.mjs <version>` updates it everywhere, and an automated test fails if the Lab, the citation file and this README disagree. Each release is archived on Zenodo with its own DOI. The [version history](CHANGELOG.md) lists what each version added and explains the numbering.

## Limitations

- The Lab structures and records your method. It cannot tell you whether an output is true. The automatic checks compare the output with the source text you supplied; they do not judge interpretations, and they cannot check claims against evidence you did not load. A second-model evaluation is another AI's opinion, so it is recorded as a suggestion, never as a final score. That judgement needs independent evidence and, for culturally situated material, people with the relevant linguistic and cultural expertise.
- A more elaborate prompt can improve an output, introduce new errors, or encourage a model to agree with you. The sensitivity study exists to find out which.
- AI-generated images are model outputs. They are never evidence of what the past looked like.
- Projects are kept in the browser, which gives each site a few megabytes. That suits a handful of projects with modest source texts. Back up finished projects to a file and delete them here to make room. Research conversations are kept in the browser's larger IndexedDB storage and travel with project backups.
- The SPL Research Session Protocol is a draft. An instruction cannot make an AI system reproduce a conversation word for word, and AI systems often do not know their exact version or the date. That is why the Lab checks the AI's record against the original conversation, and labels every value the AI reports about itself as unverified until the researcher confirms it. Whether AI systems follow the protocol, and how it changes what they do, has not yet been studied.
- Reading ChatGPT and Claude data exports is new and has been tested with constructed samples, not yet with real exports ([details](docs/provider-exports.md)).
- The summary averages are descriptive. With a handful of runs they do not support statistical claims.

## Contributing

Contributions are welcome, especially worked examples from other disciplines and languages, translations of the interface, and new evaluation criteria. See [CONTRIBUTING.md](CONTRIBUTING.md).

The tool is plain HTML, CSS and JavaScript with no build step. Its fonts are stored in the repository, so it makes no request to a font service. Reference data (disciplines, theories, techniques, safeguards, examples) lives in `data.js`.

## Author

Developed by [Frank Onuh](https://www.linkedin.com/in/frank-onuh/).

## Licence

Code: [MIT](LICENSE). Documentation and the CONTEXT framework guide: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The wordmark is set in Source Serif 4 (SIL Open Font License) and stored as outlines. The interface uses Source Serif 4, IBM Plex Sans and IBM Plex Mono (SIL Open Font License), stored in `assets/fonts` with their licences; the icons are from Lucide (ISC licence). Bundled libraries keep their own licences: PDF.js (Apache 2.0) and Mammoth (BSD 2-Clause); see [vendor/README.md](vendor/README.md).

If you use the Lab or the framework in research, please cite it:

> Onuh, F. (2026). *Scholarly Prompt Lab: The Prompt as Method* (Version 1.12.0) [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.24521711

The DOI above always points to the latest version. Each release also has its own DOI on [Zenodo](https://doi.org/10.5281/zenodo.24521711). See also [CITATION.cff](CITATION.cff).
