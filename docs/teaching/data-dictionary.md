# Teaching Mode data dictionary

Schema version 1.0. All times are UTC, ISO 8601. Field names are given in `code`. The authoritative definitions are the `normalise…` functions in `teaching-core.js`; an automated test checks that every top-level field of the workspace, activity and workbook appears in this document.

## Workspace

| Field | Type | Meaning |
|---|---|---|
| `format` | string | `spl-teaching-workspace` |
| `schemaVersion` | string | `1.0` |
| `kind` | `genuine` \| `demo` | Genuine records or the Teaching Demonstration |
| `createdAt`, `updatedAt` | time | When created and last saved |
| `rev` | integer | Revision number, used to detect changes made in another tab |
| `settings` | object | `perspective` (`instructor` \| `student`), `linguisticSuggestions`, `showNames`, `numericScores`, `retentionMonths`, `aiQuestionHelp`, `studentIdentifier` (student workspace only) |
| `courses` | array | Course records |
| `activities` | array | Activity records |
| `students` | array | Student records |
| `workbooks` | array | One per student and activity |
| `inbox` | array | Imported files waiting to be assigned: `id`, `fileName`, `receivedAt`, `detail`, `payload` |
| `copies` | array | Teaching copies of research projects: `originalProjectId`, `copyProjectId`, `name`, `activityId`, `at` |
| `log` | array | System-recorded events: `at`, `type`, `detail` (no student content) |
| `drafts` | object | Unsaved activity edits, by activity identifier |
| `research` | object | Research configuration (below) |

## Course

`id` (CO-…), `code`, `title`, `term`, `archived`, `createdAt`.

## Student

`id` (ST-…), `pseudonym` (S-001 …), `name` (optional), `courseId`, `group`, `addedAt`, `illustrative` (true for fictional students), `withdrawn`.

## Activity

| Field | Meaning |
|---|---|
| `id`, `version`, `status` (`draft` \| `published` \| `archived`), `createdAt`, `updatedAt` | Identity and state |
| `courseId`, `library`, `illustrative`, `fromPackage`, `caseRecord` | Course; library code of a teaching resource; constructed material; opened from a student package; teaching specimen used |
| `title`, `courseCode`, `courseTitle`, `instructor`, `discipline`, `level`, `duration`, `weighting` | Basics |
| `objectives`, `description`, `question`, `keyConcepts`, `studentInstructions`, `suggestedPrompts`, `workedExample`, `submission` | Learning design |
| `sources` | `description`, `text` |
| `aiPermitted`, `aiProhibited`, `accessibility` | AI assistance and accessibility |
| `components` | `baseline`, `sensitivity`, `conversation`, `claimHistory`, `sourceEvaluation`, `defence`, `reflection`, `transfer` (true or false) |
| `baseline` | `instructions`, `timeLimitMinutes`, `wordLimit`, `questions` (`id`, `type`, `text`, `wordLimit`) |
| `criteria`, `independentRequirements`, `reflectionRequirements` | Assessment |
| `rubric` | `version`, `name`, `useScores`, `dimensions` (`id`, `name`, `definition`, `descriptors` 1–4, `questions`, `indicators`, `examples`, `counterexamples`, `evidenceRequirements`, `instructorNotes`, `weight`, `enabled`) |
| `defence` | `formats`, `instructions` |
| `transfer` | `title`, `caseDescription`, `material`, `operation`, `criteria` (`id`, `text`), `instructorNotes` |
| `instructorInstructions`, `instructorNotes`, `sampleClaimHistory`, `sampleDefenceQuestions`, `assessmentGuidance`, `limitations` | Instructor material (never in student packages, except `limitations`) |
| `history` | Earlier versions: `version`, `at`, `note`, `snapshot` |

## Workbook

| Field | Meaning |
|---|---|
| `id`, `activityId`, `activityVersion`, `studentId`, `createdAt`, `updatedAt`, `illustrative` | Identity |
| `baseline` | `startedAt`; `draft` (`answers`, `savedAt`); `submissions` (`n`, `kind` `original` \| `revision`, `at`, `answers`, `words`, `reason`, `by`, `fingerprint`); `reopened` (`at`, `reason`); `open`; `conditions` (`mode` supervised \| unsupervised \| self_reported \| not_recorded, `declaredBy`, `note`, `at`); `accommodation` (`extraTimeMinutes`, `format`, `note`) |
| `prompts` | Prompt records (below) |
| `conversation` | `snapshot` (copied turns, claims, decisions, observations, with identifiers) and `source` (`kind`, `projectId`, `conversationId`, `sessionId`, `fileName`, `copiedAt`, `turns`, `note`) |
| `claims` | Educational overlay by claim identifier (below) |
| `extraClaims` | Claims recorded in Teaching Mode: `id` (EC-…), `text`, `turn_id`, `sources`, `at`, `recordedBy` |
| `selectedClaims` | Claims selected for independent assessment |
| `defenceClaims` | Claims sent with a defence package |
| `annotations` | `suggested`, `items` (`id`, `turn_id`, `promptId`, `start`, `end`, `text`, `category`, `origin` rule \| manual, `rule`, `status` candidate \| accepted \| rejected \| edited \| manual, `confirmed`, `note`) |
| `reflection` | Reflective commentary |
| `defence` | `questions` (below); `released`; `releasedAt`; `format`; `alternativeNote`; `responses` by question (`text`, `at`, `mode`, `recordedBy`, `followUps`); `instructorRecords` (`at`, `text`, `questionId`); `history` (`at`, `event`, `detail`) |
| `transfer` | `response`, `oralRecord`, `submittedAt`, `assessment` (`criteria` by criterion: `level`, `note`; `comparison`; `feedback`) |
| `judgements` | By source (`baseline`, `expressed`, `defence`, `transfer`), then by dimension: `level` (0–4 or `na`), `rationale`, `evidence`, `at`, `history` |
| `feedback` | `text`, `released`, `at` |
| `instructorNotes`, `grade` | Instructor only |
| `submissionHistory` | Earlier states replaced by imported revisions |
| `imported` | Imports recorded for this workbook |

### Prompt

`id` (PR-…), `turnRef`, `label`, `finalText`, `authorship` (`category`, `otherText`, `declaredAt`, `declaredBy`), `intention`, `initialWording`, `aiWording`, `modifications`, `reason`, `adaptedFrom`, `aiSystem`, `copied` (yes \| no \| unknown), `agrees`, `retained`, `rejected`, `stages` (`id`, `kind`, `text`, `at`, `provenance`, `aiSystem`, `note`), `instructorObservation`.

### Claim overlay

`claimId`, `originalWording`, `originalTurn`, `originatingSource`, `supporting`, `contradictory`, `challenges`, `assumptions`, `wordingChanges`, `scopeChanges`, `qualifications`, `retractions`, `unresolved`, `studentDecisions`, `finalPosition`, `decision` (accepted \| rejected \| qualified \| insufficient), `justification` (`accepted`, `rejected`, `qualified`, `insufficient`, `wouldChange`), `instructorObservations`, `updatedAt`.

### Defence question

`id` (DQ-…), `category` (A–J), `text`, `proposedText`, `claimId`, `turns`, `operation`, `dimension`, `proposalReason`, `expected`, `guidance`, `status` (proposed \| approved \| rejected), `origin` (template \| instructor \| ai_assisted), `template`, `order`, `edited`.

## Research configuration

`enabled`, `studyTitle`, `ethicsAcknowledged`, `ethicsReference`, `notes`, `conditions` and `occasions` and `assessors` (`id`, `label`), `participants` by student (`code` P-…, `condition`, `consent` not_recorded \| consented \| declined \| withdrawn, `excluded`, `exclusionReason`), `codings` (`id`, `studentId`, `activityId`, `occasion`, `source`, `dimension`, `assessor`, `level`, `rubricVersion`, `at`), `adjudications` (`key`, `level`, `rationale`, `at`), `interventions` (`id`, `occasion`, `condition`, `text`, `at`).

## Research dataset columns

`participant`, `condition`, `consent`, `activity`, `occasion`, `source`, `dimension`, `assessor`, `level`, `rubric_version`, `adjudicated_level`, `coded_at`. Definitions are written into every dataset export (`…-data-dictionary.csv`).
