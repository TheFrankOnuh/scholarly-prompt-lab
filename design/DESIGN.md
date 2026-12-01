# SPL design system: the 2026 design exploration

**Decision (1 December 2026):** Frank Onuh approved **Proposal B, Research Workspace**. It is the Lab's design from version 1.10.0, in the final section of `styles.css`. Proposal A was not adopted and is kept below as a record.

Two proposals were explored with Google Stitch (private project "SPL design exploration") and then built as alternative stylesheets over the real Lab, so that every function kept working in the preview. The preview switcher and the two preview stylesheets were removed when Proposal B was released.

Changes made while releasing Proposal B:

- Rules are prefixed with `:root` so they keep the specificity they had in the preview.
- "New project" no longer wraps in the project bar.
- The fade used by the old scrolling tab strip is switched off for the bottom navigation bar, so "CONTEXT framework" is fully visible on phones.

## What both proposals keep

| Element | Value (unchanged) |
|---|---|
| Serif | `"Source Serif 4", Georgia, "Times New Roman", serif`: wordmark, headings, step titles, CONTEXT letters, methods report, framework text |
| Sans | `"IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`: all interface text |
| Mono | `"IBM Plex Mono", ui-monospace, "Cascadia Code", Consolas, monospace`: prompts and verbatim text only |
| Self-hosted fonts | `assets/fonts`, no font service |
| Palette | paper #F8F6F0, surface #FFFFFF, ink #1F2A30, muted #56626A, line #DCD6C8, petrol #17434D, rubric #A8402C (CONTEXT letters and numbers only), ok #24694F, warn #8A5300, error #9E1F3A, focus #1F5FD1; the dark-mode set unchanged |
| Wordmark | the existing outlined SVG, unchanged, still the link back to the start |
| Strapline | live wording by default; the one-line version only on request (`&strap=one`) |
| Type scale | the nine sizes of 1.4.0; nothing below 13 px |
| Terminology, workflows, methodology, framework definitions, controls, data, exports | unchanged: both proposals are CSS only |
| Icons | Lucide line icons, always beside a word |

## Proposal A: Refined Petrol and Rubric

Intent: keep the character of the current Lab and remove its weaknesses.

Tokens: `--radius` 8 px (from 12 px). All other tokens unchanged.

Layout rules:

1. Header in one band: wordmark and strapline on the left, project and language on the right. Wordmark 30 px. "The prompt as method." and the description run on one line under the wordmark; the free-software line follows in caption size.
2. The five sections are numbered (rubric serif numerals before each tab), so the navigation reads as the order of a research workflow.
3. Openings: a rule under the Build start strip; section headings at the step size (22 px); step legends at 20 px.
4. The prompt sheet: 1 px border, no shadow, a rule under its title.
5. Log and evaluate: the summary and exports sit under the form, not beside it.
6. CONTEXT framework: a reading document (760 px measure), the introduction in Source Serif 4 at reading size, the seven dimensions as a definition list with rubric serif letters and italic guiding questions, the four roles as a ruled list.
7. Footer: one ruled band.
8. Phones: the header shows only the wordmark, "The prompt as method." and the language menu; project controls on one row; the tab strip fades at the edge to show that it scrolls.

Measured: header 244 → 187 px on desktop, 359 → 210 px on phones; first tool at 214 px (desktop) and 234 px (phone) instead of 275 and 379.

## Proposal B: Research Workspace

Intent: present the Lab as research infrastructure: a project bar, a navigation rail, a working document and an inspector, as in desktop research software.

Tokens: `--radius` 4 px; `--rail` 232 px; `--bar` 60 px. Colours and fonts unchanged.

Layout rules:

1. Project bar (sticky, 60 px): wordmark at 26 px and "The prompt as method." after a vertical rule; project menu, New project, Manage projects and language on the right. The description and free-software line are not shown in the bar (they remain in the page description used by search engines and link previews, and in the README).
2. Navigation rail (232 px, desktop and large tablets): "This project" and the five sections, numbered in rubric; the open section has a petrol bar and a light petrol fill.
3. Working document: white surface beside the rail, paper frame around it.
4. Inspector: on Build the prompt sheet becomes a full-height column on the right ("Inspector · Your scholarly prompt"); on Log and evaluate the summary and exports become the inspector.
5. CONTEXT framework: a reference matrix with large rubric letters and the four roles in four ruled columns.
6. Phones and tablets under 960 px: the five sections move to a bottom navigation bar (13 px labels, 56 px targets); the prompt sheet sits above it.

Measured: header 61 px on desktop and 112 px on phones; first tool at 79 px (desktop) and 130 px (phone); all five sections visible on phones (three in the current design).

## What Stitch proposed but was not adopted

Stitch's generated screens are in `spl-design-exploration/stitch/`. These elements were rejected because they would misrepresent the Lab or break its identity:

- an account avatar (the Lab has no accounts);
- invented prompt sections ("HERMENEUTIC INSTRUCTIONS"), an invented role ("expert archival historian"), invented help texts and field tags ("Explicit epistemic goal");
- invented privacy and storage claims ("No corpus data is cached without informed research consent", "project sandbox");
- invented model telemetry (model names, latency, tokens, temperature on turns), conversation IDs and a "Verify checksums" action;
- a version label "CONTEXT v1.2" and citation-export buttons that do not exist;
- in Proposal B's screens, the wordmark and headings set in a sans-serif, against the fixed fonts;
- uppercase micro-labels for every field.
