# Integration with Scholarly Prompt Lab

The Companion documents; the Lab examines. A Companion record enters the Lab in one of two ways, and is then an ordinary research conversation.

## Into Research Mode

**By transfer.** In the Companion: approve the session, then choose *Transfer to Scholarly Prompt Lab*.
1. The Lab opens on Research Interaction.
2. It asks the Companion for the approved session and shows it for review: what the Companion is, how the record was made, and whether it was redacted.
3. Under **Add to project**, choose the project: the open one, another of your projects, or **A new project…** (named after the project you entered in the Companion). A project whose name matches the Companion's project is chosen for you. The Lab says if the record is already in the chosen project.
4. Choose **Add as a new conversation**, or Cancel. The Companion is told which. Existing projects and records are never changed.

**Several at once.** Tick sessions under *Your sessions* and choose **Export the selected sessions** (one file) or **Transfer the selected sessions**. The Lab lists them, with the same choice of project, marks any already in the chosen project, and adds the others when you choose.

**By file.** In the Companion, download the research record. In the Lab: Research Interaction → Research conversation → Import → choose the `.spl-companion.json` file → Read it. (The Lab reads this wrapper from version 1.12.0 with the extension's integration. *Other ways to export → Download as a Research Session Record* gives the record alone, which every Lab from 1.8.0 opens.)

**Duplicates and overwriting.** The same record again is recognised in the chosen project ("already in this project … Nothing was added"). A different record with the same session identifier is added as a second conversation, after a warning. An existing conversation is never changed.

**Then, in the Lab:**
- Claim History shows the claims marked in the Companion as CL-001…, introduced at their turn, with the developments the researcher recorded. The project-level Claim History lists them with the claims of every other conversation.
- Evidence: load sources in Research Design, then use the quotation checks on any response.
- Observations and decisions, the follow-up builder, the timeline and branches (edited prompts and regenerated responses).
- Sensitivity Study: set the conversation's condition and comparison group under About this conversation.
- The Methods Report includes the conversation in section 2.8 and Appendix H, with its provenance: recorded with the Companion, times of addition, model as declared or unknown.

## Into Teaching Mode

Students: in the Companion, choose *A teaching activity* when starting, and enter the activity identifier from your activity package and your student identifier. When finished, review, approve and **download** the record. In Teaching Mode (Student view): My research interaction → Research interaction → **Import a Research Session Record file** → choose the file. It then supports the independent baseline, prompt authorship declarations, claim analysis, Independent Claim Defence, transfer and instructor feedback. Submit it to your instructor with your submission file, as for any other record.

- Instructors never receive anything from the Companion directly, and have no access to students' browsers.
- A recorded conversation does not establish that the student wrote its prompts independently, or that they have the reasoning competence the prompts express. Prompt authorship is declared by the student. Competence is shown in the baseline, the Independent Claim Defence and the transfer exercise.

## For developers

- Reader: `protocol.js` → `unwrapCompanion(o)`, used by `conversations.js` (`detect`) and `teaching.js` (`parseFile`).
- Transfer: `conversations.js` → `companionTransfer()` (address `?companion=<extension id>#companion-<one-time code>`), the request `spl-companion-pull`, the acknowledgement `spl-companion-ack`. The extension side is `extension/src/background.js` → `onMessageExternal`.
- The request is removed from the address at once. The page acts only if the Companion is installed and allows its origin.
