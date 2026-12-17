# Conversation repair, supplementary copies, provenance and material from elsewhere (Companion 0.4.1)

**Prepared on 17 December 2026, on `feature/research-companion`. Not merged, not published.** Capture methods are unchanged: PDF import, whole-conversation paste and official exports. No shared-link retrieval.

## 1. Missing messages, in their places

- A conversation imported from a printed PDF (or a saved page or paste) keeps **one gap per missing message**, with its position in the source, its page, its speaker, and whether the PDF showed an empty image or attachment box there. (0.4.0 merged consecutive missing messages into one gap; such sessions still work and can be repaired one message at a time.)
- The conversation is listed in source order, with each missing message shown where it was.
- **Restore by pasting:** a missing message's card has *Restore this message*. The pasted text becomes a message marked **restored by you**, with the date it was supplied and the method ("pasted into the gap by the researcher"). It gets **no interaction timestamp**. The gap is kept, marked resolved, with the message that restored it.
- Duplicates: the same text as the message beside the gap is refused; the same text elsewhere in the conversation needs confirmation (a conversation may repeat a prompt).
- Removing a restored message reopens its gap. Removing any message keeps the gaps around it in place. Message identifiers are never reused.
- The completeness line updates after each repair: missing messages by speaker; how many restored, and how. When none is missing, it says so and that completeness still cannot be established from the sources. The record's coverage stays `partial` while any message is missing and becomes `unknown` (never `complete`) afterwards.

## 2. Supplementing from another copy

*Supplement from another copy* (in a session imported from a PDF, saved page or paste) takes a paste or a file (PDF, HTML, MHTML, TXT, Markdown), read on the device as for an import.

**Deterministic alignment** (`extension/src/shared/repair.js`, `align`):
1. Messages are compared by speaker and words, with formatting, punctuation and spacing set aside.
2. Identical messages are matches (the longest common subsequence of the two conversations; for very long ones, messages that occur once on each side). A match is never added again.
3. Between two matches, missing messages are paired in order with the other copy's messages. When the numbers and speakers agree on both sides, the proposal is **certain** and starts ticked. Otherwise (and at the very start or end of the conversation) it **needs the researcher's check** and starts unticked.
4. A message in the same place whose wording differs (at least half its words in common) is **never overwritten**: the proposal, unticked, is to record the other version as a difference; the existing wording stays.
5. A message the original source had no marker for is proposed, unticked, as an addition after the last message before it in the other copy.

Nothing changes until the researcher ticks proposals and chooses *Apply the ticked changes*. The service worker works out the proposals again from the same copy and refuses to apply them if the conversation changed in the meantime. Applying the same copy again proposes nothing that was already applied.

Each restored or added message records its source (`SUP-01`, "a pasted copy" or the file's name and type), the date and the method. Differences are kept as discrepancies (`conflict`) with their source.

**Known limit:** a plain-text copy whose messages quote a speaker label alone on a line ("You said:") is split at that line by the text reader, so the alignment around it is uncertain and every proposal there needs a check. A formatted copy (copy and paste from the browser, or a saved page) keeps the speakers apart.

## 3. Provenance of each message

The card of each message says how it reached the record and whether a time is known:

| Source | Line shown |
|---|---|
| Printed PDF | From the printed PDF, page 7 · no time in a PDF |
| Saved page or file | From the saved HTML · no time in the file |
| Pasted conversation | From the pasted copy · no time in a copy |
| Restored by pasting | Restored by you on 17 Dec 2026, pasted into the gap (page 7 of the source) · no interaction time |
| Supplementary copy | From a pasted copy (SUP-01), confirmed by you on 17 Dec 2026 · fills a missing message (page 7) · no interaction time |
| Official export | From the AI service's data export · its time |
| Selected or pasted turn | Selected by you · added at its time |

This replaces 0.4.0's "pasted conversation · no time in a copy" for PDF imports. In the Research Session Record each message's `provenance` carries the same information (`system_recorded` for what the source contained, `researcher_reported` for what the researcher supplied), `timestamp` stays `null`, positions follow the conversation order, and gaps keep `position_in_source`, `page`, `resolved` and `resolved_by`. Provenance survives export, transfer to the Lab, backup and restore (tested).

## 4. Navigation

Messages are cards, collapsed to a heading, the provenance line and a snippet; a card's tools are built only when it is opened. Local search (opens matching cards), a filter (all, prompts, AI responses, missing, with claims, supplied by you), *Expand all* and *Collapse all*. The list shows 50 items at a time. Measured with 3,000 turns: the panel shows the conversation in about 0.3 s and a search answers in under 1 s (headless Chromium, cloud container).

## 5. Who submitted a message, and where its material came from

- A prompt is labelled **Prompt**, and its card says "Speaker: submitted by the researcher. Who wrote material inside it is a separate question". An AI response says "Speaker: the AI system (as the source records it)". The role in the record (`researcher`, `ai`) records who submitted the message, nothing more.
- **Material from elsewhere** (optional, per message): the researcher may declare that a message contains output of another AI system, a quotation, supplied source material, or other material not written for it, optionally for an exact passage, with its origin and a note. Nothing is inferred; the speaker, the classification and the wording are unchanged; a declaration can be withdrawn (the withdrawal is recorded).
- In the record, `turns[].content_origins` (`type`, `source`, `excerpt`, `note`, `declared_by: researcher`, `declared_at`). The Lab keeps and shows them on the message.
- **Claim History** (Companion and Lab): a claim first appearing in such a message says so, adding that this "does not establish who originated" the claim.
- **Independent Claim Defence**: a claim first appearing in such material adds one proposed question (template J2) asking for the student's own reasoning from the evidence, with the guidance that explaining material from elsewhere is not the same as having produced it, and that producing it is not what is assessed. Like every question, it starts as *proposed*.

## 6. Genuine acceptance (the author's files, not committed)

The author's 28-page printed ChatGPT conversation (31 missing messages) was supplemented with the author's saved page of the same conversation (which holds only the first exchange):
- the first prompt was recognised as the same message despite different formatting;
- the first response was proposed for the first gap, as **needs check** (the saved page ends there), and placed correctly when accepted;
- the record stayed valid; coverage went from 3 prompts and 28 responses missing to 3 and 27; a further manual repair made it 26.

No complete genuine copy of that conversation was available, so a full repair with genuine text was not possible here.

## 7. What did not change

PDF reading (`pdf-conversation.js`) and its performance; capture methods; permissions (none added); the Lab's Research and Teaching capabilities; fonts and identity. The Lab's own PDF import (without the Companion) is unchanged; to supplement a conversation in the Lab, its existing *Import into this conversation* aligns a later transcript with the turns already recorded.
