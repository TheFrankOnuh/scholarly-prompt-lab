# Linguistic annotation

Student work → Linguistic annotation. Optional.

Linguistic annotation describes the language of the student's prompts. Because prompts may have been written with AI assistance, annotations are evidence about **expressed** complexity only. They are pointers for the instructor, never judgements of the student.

## Categories

| Category | Dimension it points to |
|---|---|
| Epistemic modality | Epistemic awareness |
| Evidentiality | Epistemic awareness |
| Presupposition | Epistemic awareness |
| Counterfactual reasoning | Critical engagement |
| Request for justification | Critical engagement |
| Request for counter-evidence | Critical engagement |
| Request for alternative interpretations | Critical engagement |
| Expression of uncertainty | Epistemic awareness |
| Delegation of intellectual responsibilities | Intellectual agency |
| Source interrogation | Critical engagement |
| Reflexive questioning | Reflexivity |
| Challenge to an AI-generated claim | Critical engagement |
| Request for clarification | Problem formulation |
| Acceptance or rejection of a generated position | Intellectual agency |

## How it works

- **Candidates.** With automated suggestions switched on, local English-language word and pattern rules propose candidate spans. Each candidate shows the rule that matched it. The rules are in `teaching-analysis.js` and can be read by anyone.
- **Review.** A person accepts, rejects or edits each candidate. Candidates do not count until accepted.
- **Manual annotation.** Select words in a prompt and choose a category.
- **Instructor confirmation.** Annotations made in the student workspace can be confirmed by the instructor.
- **Switching suggestions off.** Untick "Offer automated suggestions"; manual annotation remains.

Counted annotations (accepted, edited or manual) are shown as a concordance (key word in context), frequencies per 1,000 words, and a comparison across stages of the conversation. They can be exported as CSV.

## Limits

Candidates come from English-language word and pattern rules. They do not understand meaning: they miss many ways of expressing each function, match some sentences that do not express it, and do not work for other languages. No candidate counts until a person accepts it. Features associated with additional-language writing are not counted against a student, and the rules never score fluency or style.
