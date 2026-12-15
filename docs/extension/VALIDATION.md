# Evaluating the Research Companion: limits, reproducibility and research use

## What the Companion's records can and cannot show

- **Capture reliability** and **the validity of SPL's educational framework** are different questions. This document concerns only the first. The five-dimensional teaching framework, and the distinction between expressed complexity and demonstrated competence, are proposed in the Lab and have not been empirically validated.
- A record contains what the researcher added, when they added it, and from which page. It does not contain what they did not add, what the service showed but they did not select, hidden system instructions, attachments, images, tool calls, or the service's own timestamps or model identifiers.
- Selected text is taken as the browser gives it. Formatting may be lost: tables and code blocks may change spacing, and mathematics and images are not captured. Pasting from the service's own Copy button usually keeps more of the original wording.
- The record therefore never claims completeness. Coverage is "partial" after a pause or interruption, and "unknown" otherwise. A researcher can compare it with a provider's data export in the Lab, which keeps every difference.

## Reproducing the Companion's operation

1. Build the package from a given commit: `node tools/package-extension.mjs --store`. The SHA-256 printed must match the published package for that version.
2. Run `node --test tests/companion.test.js` (pure logic, including the check that every record passes the Lab's validator).
3. Run `node tests/e2e/companion.e2e.js` with a local copy of the Lab (see TESTING.md). It records a synthetic conversation, exports it, transfers it into the Lab, and checks each step.
4. Compare any exported record with `schemas/spl-research-session-record.schema.json`.

## Institutional pilots and ethics review

Points a pilot protocol or an ethics application should address:
- **Purpose and participants:** what is recorded, by whom, and why. Whether the conversations include third parties' words or personal data.
- **Consent:** the Companion records only what each participant adds. Participants need to understand that records may be analysed, and how.
- **Storage:** records are kept unencrypted in each participant's browser until exported. Specify where exported files are kept (institutional storage), who can access them, and how long they are retained.
- **Teaching use:** the Companion is not an assessment of authorship or of misconduct. Students choose what to submit. The course's AI policy applies.
- **Terms of AI services:** the Companion's deliberate-capture design avoids automated extraction. Participants remain bound by each service's terms.
- **Evaluation questions** worth studying: how complete participants' records are, compared with provider data exports; how much time recording takes; whether marking claims during the conversation changes how researchers question an AI system (a reactivity effect).

## Claims the project does not make

The Companion has not been shown to improve research quality, learning, originality or academic integrity. Its records are documentation, not evidence of competence or authorship.
