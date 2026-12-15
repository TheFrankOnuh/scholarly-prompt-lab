# Teaching Mode

Teaching Mode is an educational extension of the Scholarly Prompt Lab. It connects a student's documented inquiry with AI to an independent assessment of the student's own reasoning, with the knowledge claim as the central unit of analysis.

Research Mode remains the default and is unchanged. Teaching Mode is opened from the **Research Mode | Teaching Mode** switch in the project bar.

## The problem it addresses

A student may submit a sophisticated sequence of prompts without independently possessing the competence those prompts express: an AI system can write the questions that a student then asks another AI system. The sophistication of a prompt therefore cannot establish the reasoning ability of its apparent author.

Teaching Mode keeps two constructs apart throughout:

- **Expressed intellectual complexity**: the intellectual operations expressed in documented prompts and conversations, which may have been written with AI assistance.
- **Demonstrated intellectual competence**: what the student independently shows they can do, in an independent baseline, an Independent Claim Defence and a transfer exercise.

The method is designed to remain meaningful even if every prompt in a conversation was written by an AI system.

## What Teaching Mode is not

- It is not an AI-detection, plagiarism-detection or authorship-verification system.
- It calculates no probability of AI authorship and never infers authorship from linguistic sophistication.
- It is not a measure of intelligence and not a validated instrument. The five-dimensional framework is proposed and has not been empirically validated.
- It makes no determination about academic misconduct. Every judgement is the instructor's.
- It is not cognitive surveillance: it records only what students and instructors enter or import.

## Documents

| Document | Contents |
|---|---|
| [Methodology](methodology.md) | Research methodology and educational methodology, and how Teaching Mode keeps them apart |
| [Instructor guide](instructor-guide.md) | A complete walk-through for instructors |
| [Student guide](student-guide.md) | What students do, and what happens to their work |
| [Activity design](activity-design.md) | The activity designer, components, versions and packages |
| [Prompt provenance](provenance.md) | Authorship categories, provenance labels and lineage |
| [Independent Claim Defence](independent-claim-defence.md) | Claim selection, the ten question categories, review and release |
| [Assessment framework](assessment-framework.md) | The five dimensions, levels, sources of evidence and the comparison |
| [Linguistic annotation](linguistic-annotation.md) | The fourteen categories, the local rules and their limits |
| [Research configuration](research-configuration.md) | Optional scholarship-of-teaching features, ethics and the dataset |
| [Privacy and data](privacy.md) | Storage, exports, redaction, retention and what is never done |
| [Data dictionary](data-dictionary.md) | Every stored record and field |
| [Import and export formats](formats.md) | File formats, versions and compatibility |
| [Accessibility](accessibility.md) | What was checked, and what has not yet been checked |
| [Testing and validation](testing.md) | Automated tests, browser checks and their results |
| [Known limitations](limitations.md) | What Teaching Mode cannot do |
| [Future validation plan](validation-plan.md) | How the framework could be studied |
| [Teaching Demonstration: facilitator guide](demonstration-guide.md) | The 45-minute demonstration |
| [Implementation progress](IMPLEMENTATION-PROGRESS.md) | How Teaching Mode was built, and every change to existing files |

## Areas of Teaching Mode

From version 1.12.0 the instructor's areas follow the assessment process: evidence first, then the test of it, then judgement.

1. **Overview**: what Teaching Mode is and is not, and the class overview (roster, submissions, inbox, cohort summary).
2. **Activities**: the activity designer.
3. **Student Work**: independent baseline, prompt authorship, research interaction and linguistic annotation.
4. **Claim Analysis**: claims across a student's work, their Claim History, and where expressed complexity and demonstrated competence differ.
5. **Independent Claim Defence**: questions generated from the student's own record, reviewed and approved before release, and the responses.
6. **Assessment and Feedback**: the comparison and judgements, feedback and its release, and the transfer assessment.

Secondary areas, after the main ones:

- **Reports**: one reporting centre for every teaching report, each still exported on its own.
- **Resources**: the six teaching activities and the Teaching Demonstration.
- **Data and backup**: backup, restore, retention and deletion, and the research configuration.

Students see their own tasks, in the order they do them: **My activities** (with how Teaching Mode works, and the teaching activities), **My baseline**, **My research interaction**, **My claims**, **Claim defence** (with the transfer exercise), **Feedback**, and **Data and backup**.

"View as: Instructor | Student" changes the view on this device. It is not a login and not access control (see [privacy](privacy.md)). Links saved with version 1.11.0 still open the right area.

The instructor and student workspaces are local perspectives in one browser. They are not access control: anyone using the browser can switch. Separation between instructor and students comes from exchanging files: a student package contains no instructor notes, assessment guidance or expected answers, and automated tests check this.
