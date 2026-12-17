# Data schema: SPL Research Companion 0.4.2

## 1. Session (inside the extension; `session.SCHEMA` = 1)

| Field | Meaning |
|---|---|
| `id` | `RC-…`, the Companion's own identifier |
| `sessionId` | `SPL-S-YYYYMMDD-XXXX`, in the Lab's format, used as the record's `session_id` |
| `createdAt`, `updatedAt` | ISO times |
| `conversation` | `{ id, title, url }`: title as named by the researcher; url of the first page text was added from |
| `purpose` | `research` or `teaching` |
| `project` | `{ label, splProjectId }` |
| `teaching` | `{ activityId, studentIdentifier }` (teaching only) |
| `status` | `recording` (shown as "open": the session accepts what the researcher adds), `paused` or `stopped` (shown as "closed", or "imported") |
| `turns[]` | `{ turnId (T001…), key, parentKey, role (researcher, ai), text, fp, via (selection, paste, paste-conversation, export), pageUrl, pageTitle, observedAt, providerTime (export), onActivePath (export), model (export), status, editedFrom, regeneratedFrom, citations[], revisionOf, partialTexts[] }` |
| `source` | For a session from a data export: `{ kind: provider_export, provider, created, updated }`. For an entire conversation pasted by the researcher (0.2.0): `{ kind: pasted_conversation, platform, platformBasis (markers, labels or declared), method, original (the paste, unchanged), fingerprint (to refuse the same paste twice), flagged, corrected, notes[], input (paste or file, 0.3.0), fileName, fileType (HTML, MHTML, plain text, Markdown), link: { url, host, kind (shared link or conversation page), basis (file or researcher) } or null, incomplete (the saved page held only part of the conversation), pdf: { pages, chars, markers, printedAt, parser, completeness, extractedAt } or null (0.4.0) }`. Turns from a PDF add `sourcePages: [first, last]`, `attachmentOnly` and `sourceNote`. A speaker marker with no text becomes a gap `{ id (G001…), after_turn, missing, reason (with its page), reported_by: lab_alignment, fromSource: true, count: 1, prompts, responses, seq (its position in the source), page, kind (missing_text or attachment_not_printed), filledBy[], resolved, resolved_by, resolvedAt }` (0.4.1: one per missing message; 0.4.0's shared gaps remain valid). Pasted and printed turns keep `seq`. A restored or supplementary turn has `via: repair | supplement`, `fillsGap`, and `supplied: { at, method, supplement, source, gapPage, gapKind }`. Any turn may carry `contentOrigins[]: { id (CO-01…), type (external_ai, quotation, source_material, other), from, excerpt, note, at, declaredBy: researcher }`. Sessions supplemented with 0.4.1 also hold `supplements[]: { id (SUP-01…), label, kind, fileName, fileType, at, incoming, matched, applied, withdrawnAt, withdrawn }` and `discrepancies[]: { turnId, status: conflict, text, supplement, at, resolved }`; 0.4.2 reads them and can withdraw a copy's messages (`withdrawnAt` set, event `supplement_withdrawn`), but never adds new ones. The session keeps `turnCounter` so identifiers are never reused. Its turns have `via: paste-conversation` and no time of their own. |
| `gaps[]` | `{ after_turn, missing, reason, reported_by, resolved }` |
| `events[]` | `conversation_imported` (0.2.0), `recording_started`, `recording_paused`, `recording_resumed`, `recording_stopped`, `recording_interrupted`, `turn_removed_by_researcher`, `transferred`, … |
| `marks[]` | Claims: `{ id (CL-001…), turnId, text, exact, key, note, at, developments[{ type, turnId, note }] }` |
| `annotations[]` | `{ id (AN-001…), turnId, text, at }` |
| `declared` | `{ model, product, notes }`, as stated by the researcher |
| `redaction.terms[]` | `{ text, reason }` |
| `reviewed`, `approvedAt` | Approval for export and transfer; any change withdraws it |
| `transfers[]` | `{ at, to (origin), result }` |

## 2. Transfer file (`spl-companion-transfer`, version 1.0 for one session; 1.1 for several)

Version 1.1 replaces `record` and the per-session fields with `sessions[]` (purpose, project label, redacted, reviewed, approved) and `records[]` (one Research Session Record each). The Lab reads both.


```json
{
  "format": "spl-companion-transfer", "format_version": "1.0",
  "companion_version": "0.4.2", "record_schema": "0.2", "exported_at": "…",
  "purpose": "research | teaching", "project_label": "…", "spl_project_id": "…",
  "teaching": { "activity_id": "…", "student_identifier": "…" } | null,
  "redacted": true, "reviewed_by_researcher": true, "approved_at": "…",
  "record": { …an SPL Research Session Record… }
}
```

## 3. The Research Session Record inside (schema 0.2, `schemas/spl-research-session-record.schema.json`)

| Record field | From the session |
|---|---|
| `record_type` | `transcript` (a copy of the conversation as the researcher added or pasted it), or `provider_export` for a session from a data export: then turns carry the service's timestamps and `provenance.origin: provider_recorded`, `model_name` is the export's model names, and `coverage.basis` is `provider_export` |
| `protocol_version` | `null` (the SPL protocol is not assumed) |
| `turns[]` | `turn_id`, `position`, `parent_id`, `role`, `kind: substantive`, `text` (redacted where accepted), `text_status: original`, `timestamp` (time added), `edited_from`, `regenerated_from`, `references`; `provenance: { origin: system_recorded, verification: unreviewed, source_ref: "SPL Research Companion 0.3.0; selected on the page and added by the researcher; <page>" }` (for a pasted conversation: "from a copy of the conversation pasted by the researcher", and `timestamp: null`) |
| `metadata.ai_provider`, `ai_product` | From the page address (`system_recorded`), or `unknown` with a reason. For a pasted conversation: `ai_product` from the copy's speaker markers or labels (`system_recorded`), or as declared by the researcher (`researcher_reported`, `confirmation_required`); `ai_provider` is `unknown` |
| `metadata.model_name` | Declared: `researcher_reported`, `confirmation_required`. Otherwise `unknown`: "never infers it" |
| `turns[].content_origins` | 0.4.1, only where declared: `{ id, type, source, excerpt, note, declared_by: researcher, declared_at }`. The turn's `role` records who submitted it, not who wrote material in it |
| `turns[].provenance` for supplied messages | `origin: researcher_reported`; `source_ref` says it was pasted into a gap or taken from a supplementary copy, with the date, the page of the missing message, and that no interaction time is known; `timestamp: null` |
| `gaps[]` | Every gap, in place: `resolved` and `resolved_by` once restored; `position_in_source` and `page` where known |
| `discrepancies[]` | A different wording found in a supplementary copy: `{ turn_id, status: conflict, imported_text, artefact (SUP-01…), resolved }` |
| `metadata.shared_link` | 0.3.0, only when a link was given or found in the saved file: the address of the conversation, as provenance only (`researcher_reported` when typed, `system_recorded` when taken from the file); `source_ref` says it was not opened or retrieved |
| `metadata.message_timestamps` | States that times are when turns were added, not the service's own. For a pasted conversation: `unknown`, status `not_exposed` (a copy has none, and none are invented) |
| `metadata.access_method`, `session_start`, `session_end` | Recorded by the Companion |
| `gaps[]` | From pauses during which new turns appeared |
| `coverage` | `partial` after a pause or interruption, otherwise `unknown`; basis `none`. Never `complete`. |
| `claims[]` | `status: confirmed` (marked by the researcher); events `introduced` and the researcher's developments, origin `researcher_reported` |
| `events[]` | The session's events and annotations, prefixed `companion_`: `session_opened`, `session_paused`, `session_resumed`, `session_closed`, `session_interrupted`, `conversation_pasted`, `conversation_imported`, `imported_from_export`, `order_assumed`, `transferred`, … |
| `notes` | How the record was made, what it does not establish, redactions, the teaching activity |

`tests/companion.test.js` checks that every record built this way passes the Lab's own `validateRecord`.

## 4. Backup (`spl-companion-backup` 1.0)

`{ format, format_version, companion_version, exported_at, sessions: [session…] }`. Restoring adds sessions whose `id` is not present, never overwrites, and pauses any session that was recording.
