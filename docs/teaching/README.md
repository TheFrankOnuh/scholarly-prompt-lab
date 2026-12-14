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
| [Spark 2027 workshop guide](spark-2027-workshop-guide.md) | The 45-minute demonstration |
| [Implementation progress](IMPLEMENTATION-PROGRESS.md) | How Teaching Mode was built, and every change to existing files |

## Areas of Teaching Mode

The instructor workspace has five groups:

1. **Overview**: teaching overview, teaching resources (six activities) and the Spark 2027 workshop.
2. **Activities**: the activity designer.
3. **Student work**: independent baseline, prompt authorship, research interaction, claim analysis and linguistic annotation.
4. **Assessment**: Independent Claim Defence, transfer assessment, and assessment and feedback (including the comparison).
5. **Class and reports**: class overview, teaching reports, research configuration, and data and backup.

The student workspace shows the student's own activities, work, defence and feedback, and data and backup.

The instructor and student workspaces are local perspectives in one browser. They are not access control: anyone using the browser can switch. Separation between instructor and students comes from exchanging files: a student package contains no instructor notes, assessment guidance or expected answers, and automated tests check this.
