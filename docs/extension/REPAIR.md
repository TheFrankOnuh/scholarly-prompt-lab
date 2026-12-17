# Conversation repair, provenance and material from elsewhere (Companion 0.4.1, updated for 0.4.2)

**Prepared on 17 December 2026, on `feature/research-companion`. Not merged, not published.** Capture methods are unchanged: PDF import, whole-conversation paste and official exports. No shared-link retrieval.

## 1. Missing messages, in their places

- A conversation imported from a printed PDF (or a saved page or paste) keeps **one gap per missing message**, with its position in the source, its page, its speaker, and whether the PDF showed an empty image or attachment box there. (0.4.0 merged consecutive missing messages into one gap; such sessions still work and can be repaired one message at a time.)
- The conversation is listed in source order, with each missing message shown where it was.
- **Restore by pasting:** a missing message's card has *Restore this message*. The pasted text becomes a message marked **restored by you**, with the date it was supplied and the method ("pasted into the gap by the researcher"). It gets **no interaction timestamp**. The gap is kept, marked resolved, with the message that restored it.
- Duplicates: the same text as the message beside the gap is refused; the same text elsewhere in the conversation needs confirmation (a conversation may repeat a prompt).
- Removing a restored message reopens its gap. Removing any message keeps the gaps around it in place. Message identifiers are never reused.
- The completeness line updates after each repair: missing messages by speaker; how many restored, and how. When none is missing, it says so and that completeness still cannot be established from the sources. The record's coverage stays `partial` while any message is missing and becomes `unknown` (never `complete`) afterwards.

## 2. Supplementing from another copy: discontinued in 0.4.2

0.4.1 could align another copy of the conversation with an imported one and propose missing messages from it. **The author discontinued this in 0.4.2.** The panel no longer offers it, and the service worker has no handler that adds messages from another source to a session. The implementation, its tests and this section's earlier description are kept on the Git branch `archive/supplementary-import-0.4.1` for possible future consideration.

- Messages from different files are never combined automatically. A more complete source (such as the official data export) is imported as a separate session; in Scholarly Prompt Lab a printed PDF is always a new conversation, even when Import is opened from inside an existing one.
- **Sessions supplemented with 0.4.1** stay readable: their messages keep their place and their source ("From a pasted copy (SUP-01), confirmed by you on …"), and records built from them stay valid. A notice offers *Remove the messages from SUP-01*: it removes exactly the messages that copy added and the differences it recorded, reopens the gaps those messages filled, leaves every message from the original source and every message the researcher restored by pasting unchanged, keeps the copy listed as withdrawn, and records the withdrawal as an event.

## 3. Provenance of each message

The card of each message says how it reached the record and whether a time is known:

| Source | Line shown |
|---|---|
| Printed PDF | From the printed PDF, page 7 · no time in a PDF |
| Saved page or file | From the saved HTML · no time in the file |
| Pasted conversation | From the pasted copy · no time in a copy |
| Restored by pasting | Restored by you on 17 Dec 2026, pasted into the gap (page 7 of the source) · no interaction time |
| Supplementary copy (sessions from 0.4.1 only) | From a pasted copy (SUP-01), confirmed by you on 17 Dec 2026 · fills a missing message (page 7) · no interaction time |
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

## 6. Genuine acceptance

The author's 28-page printed ChatGPT conversation (31 missing messages) imports as a partial record with every missing message in its place; a manual restoration by pasting updates the counts as described (TESTING.md). The 0.4.1 supplementary-copy test on the author's files is recorded on the archive branch.

## 7. What did not change

PDF reading (`pdf-conversation.js`) and its performance; capture methods; permissions (none added); the Lab's Research and Teaching capabilities; fonts and identity. The Lab's own PDF import (without the Companion) always creates a new conversation. The Lab's established checkpoint-and-transcript import into an existing conversation (for records written by the AI system under the SPL protocol) is unchanged: it shows the alignment for review and adds nothing until the researcher saves.
