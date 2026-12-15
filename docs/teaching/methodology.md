# Methodology

Teaching Mode applies the Lab's research methods to teaching without changing them. This document sets out how the two methodologies relate.

## Research methodology (unchanged)

In Research Mode the researcher designs a prompt, may compare prompt conditions in a sensitivity study, records research conversations with their Claim History, and evaluates outputs against six research criteria. The object of evaluation is a **research output**: is it faithful to the sources, transparent about uncertainty, and so on. The Methods Report documents that process.

None of this changes in Teaching Mode. The six research criteria keep their meaning and are never combined with educational judgements. Research projects are read, or copied when the user explicitly asks, but never modified by Teaching Mode. Automated tests check that the research criteria and the teaching cases are byte-for-byte unchanged.

## Educational methodology (new)

In Teaching Mode the object of evaluation is **evidence about student learning**. The same research conversation is read differently: not "is this output reliable?" but "what does this record show about the student's reasoning, and what does it not show?"

The educational methodology rests on five commitments.

1. **The knowledge claim is the unit of analysis.** Claims are where reasoning becomes visible: how a claim was introduced, challenged, supported, revised or abandoned, and who did each of those things.
2. **Expressed complexity is not demonstrated competence.** A documented conversation shows the operations it expresses. It cannot show who conceived them. Teaching Mode therefore records the two separately and never derives one from the other.
3. **Independent evidence is gathered deliberately.** An independent baseline records the student's starting point; an Independent Claim Defence asks the student to explain and defend claims from their own record without AI; a transfer exercise asks the student to apply the reasoning to unfamiliar material.
4. **Provenance is declared, not inferred.** Students declare how each prompt was produced. Declarations, imported evidence, instructor observations and system records keep separate labels and are never merged into a single "authorship" value.
5. **Instructors judge; the software describes.** Automated features produce candidates and pointers. Only an instructor's explicit choice becomes a judgement. Differences between sources are described, with alternative explanations always shown, and no composite score is calculated.

## The method if every prompt was written by AI

Suppose every prompt in a student's conversation was produced by an AI system. The documented conversation still shows which operations were expressed and how claims developed. The baseline still shows the student's starting point. The claim defence still asks the student to explain, without assistance, why a claim was revised and what would count against it. The transfer exercise still asks the student to apply that reasoning to new material. The method does not need to know who wrote the prompts to gather independent evidence of what the student can do.

## How AI involvement in claim development is shown

In Claim analysis each development of a claim is attributed to the turn in which it was recorded: a student turn or an AI turn. When a revision appears in an AI turn and no student challenge, request for evidence, counter-evidence or decision precedes it, Teaching Mode marks it: "AI revision with no student challenge before it". An AI-generated correction is not evidence that the student independently identified the original problem. The mark is a pointer for the instructor to consider, not a finding.

## Relationship to the CONTEXT framework

The CONTEXT framework guides the design of research prompts. Teaching Mode does not alter it. Activities may ask students to use it, and the student's use of it becomes part of the documented inquiry.

## Status

The educational framework is a proposed instrument. It has not been empirically validated. The [future validation plan](validation-plan.md) describes how it could be studied.
