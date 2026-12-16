# Platform compatibility and terms

**Research Companion 0.4.0. Printed PDFs: see PDF-IMPORT.md (ChatGPT verified with a genuine PDF; others unverified).  Shared links: see SHARED-LINKS.md (no provider permits automatic retrieval).  Terms checked on 15 December 2026; paste import added on 16 December 2026.**

## Summary

The Companion records conversation content that the researcher authorises and adds themselves. It never runs software that reads an AI service's pages. There are three compliant ways to record:

1. **Turn by turn:** the researcher selects a prompt or response and adds it from the right-click menu, or pastes it.
2. **Import Conversation (the main way), from a printed PDF, a saved page or a paste:** the researcher selects and copies the whole conversation, then pastes it once into the Companion's panel. The Companion's paste reader (`src/shared/paste-reader.js`) separates the turns on the researcher's device, shows a preview, and imports every turn with one confirmation. It reads only what was pasted into its own panel.
3. **The service's own data export:** the researcher downloads their data from the service and chooses a conversation. The record keeps the service's own timestamps, models and branches.

**Automatic capture adapters** (software that reads the displayed conversation from the page, whether continuously or on one click) are **not built**. Every provider whose current terms could be read prohibits that mechanism, or puts it at high risk (below).

## User-authorised recording and prohibited automated extraction

| Mechanism | Who acts | Software reads the service's page? | Status under the terms read |
|---|---|---|---|
| Select and add, or paste a turn (1) | The researcher, for each turn | No. Chrome passes only the selected text when the researcher uses the menu. | **Compliant**: the user copying their own displayed conversation, which the terms assign to them (see below) |
| Copy and paste a whole conversation (2) | The researcher | No. The researcher copies; the Companion reads only what is pasted into its own panel. | **Compliant**, as above |
| Official data export (3) | The researcher and the service | No. The file is supplied by the service. | **Compliant**: a provider-sanctioned feature |
| One-click "capture this conversation" adapter | The researcher starts it; a script reads the page | **Yes** | **Prohibited or high-risk**: OpenAI ("programmatically extract … Output"), Anthropic ("scrape, or otherwise harvest"), Perplexity ("software … that … extracts"), DeepSeek ("capturing, copying any content … using … automatic setups") |
| Continuous automatic recording | A script, after the researcher starts it | **Yes** | **Prohibited**, as above |

The line is drawn at **whether software extracts content from the service**, not at whether the user started it. A user's consent does not change what the services' terms prohibit, so being user-initiated is not enough.

## Import Conversation: what a copy contains

The paste reader uses, in this order:

1. **Speaker markers in a formatted copy.** When the copied selection carries the page's formatting (Chrome puts it on the clipboard as HTML), the reader looks for role markers that identify a user or assistant message (for example `data-message-author-role`). It converts each turn to Markdown, keeping paragraphs, headings, lists, links, code blocks with their indentation, tables, and mathematics where the copy holds its TeX source (KaTeX and MathJax annotations).
2. **Speaker labels in the text,** such as "You said:" and "ChatGPT said:", "User:" and "Assistant:", or "Human:" and "Claude:". The strongest kind of label present is used, and only at the start of a line.
3. Anything it cannot attribute with confidence (text before the first speaker, two turns in a row from the same speaker, a copy with no labels) is **kept and flagged** for the researcher to mark, merge or leave out. It is never discarded silently.

| Service | What the reader expects in a copy | Tested with a real copy? |
|---|---|---|
| ChatGPT | "You said:" / "ChatGPT said:" labels in the text; `data-message-author-role` markers in a formatted copy | **No.** Synthetic copies in that structure only. |
| Claude | Markers for user messages and Claude's responses in a formatted copy; a plain-text copy may have **no speaker labels** | **No.** If no speakers are found, the preview says so and offers the official export. |
| Gemini | `user-query` / `model-response` elements in a formatted copy | **No.** Gemini has no conversation export, so pasting is the only way. |
| Copilot, Perplexity, DeepSeek, Grok, Le Chat and others | Text labels only, if the copy has them | **No.** |

**Not established.** No real copy from any service could be made or used in this environment (no accounts, and no automated reading of the services). The reader has been tested only with synthetic copies that imitate the structures listed above. Whether a given service's copy carries these markers or labels, today, is **not established** until a researcher tests it with their own conversation, with authorisation (ACCEPTANCE-TEST.md, part 3). Copy formats can change without notice. The preview always shows how the copy was read ("speaker markers" or "text labels") and every uncertain section, so a wrong reading is visible before import.

**What a copy cannot contain.** A copy shows only the version of each turn on screen: earlier versions of an edited prompt and other regenerated responses are not in it. It carries no timestamps and no model. The Companion records these as not established and never invents them. When a copy shows version indicators such as "2/2", the preview says so. For branches, timestamps and models, use the official data export (ChatGPT, Claude).

## Matrix

| Service | Address | Compliant capture (1, 2) | Data export (3) | Automatic adapter | Terms on automated extraction (checked 15 Dec 2026) |
|---|---|---|---|---|---|
| ChatGPT (OpenAI) | chatgpt.com | **Works** (paste: synthetic copies only) | **Works**: reads ChatGPT export format (SPL's reader) | Not built: prohibited | **Prohibited**: "Automatically or programmatically extract data or Output." |
| Claude (Anthropic) | claude.ai | **Works** (paste: synthetic copies only; plain copies may lack labels) | **Works**: reads Claude export format (SPL's reader) | Not built: prohibited | **Prohibited**: "To crawl, scrape, or otherwise harvest data or information from our Services…"; and access "through automated or non-human means, whether through a bot, script, or otherwise" except with an API key or explicit permission. |
| Gemini (Google) | gemini.google.com | **Works** (paste: synthetic copies only) | Not read (Google Takeout format not supported yet) | Not built: depends on robots.txt and Gemini's own terms, not fully reviewed; cannot be tested on the live service from here | Google Terms: no "using automated means to access content from any of our services in violation of the machine-readable instructions on our web pages". The Gemini Apps help page was fetched, and no clause on automated extraction was found in the text extracted from it. |
| Perplexity | perplexity.ai | **Works** | No export format known to the Lab | Not built: prohibited | **Prohibited**: "use any robot, spider, crawler, scraper, or other automatic device, process, software or query that intercepts, 'mines,' scrapes, extracts, or otherwise accesses the Services to monitor, extract, copy or collect information or data…" |
| Microsoft Copilot | copilot.microsoft.com | **Works** | — | Not built: terms not verifiable here | Not verified: microsoft.com refuses automated requests (HTTP 403), and that refusal was not bypassed. An earlier reading found "Don't circumvent any restrictions on access to, usage, or availability of the Services", with "impermissible scraping" as an example. |
| DeepSeek | chat.deepseek.com | **Works** | — | Not built: prohibited | **Prohibited** (Terms of Use, last updated 27 March 2026, §3.5(3)): "capturing, copying any content of the Services, including but not limited to using any robots, spiders, or other automatic setups, setting mirrors." Users keep their Inputs; DeepSeek assigns its rights in Outputs to them. |
| Grok (xAI) | grok.com | **Works** | — | Not built: terms not verifiable here | Not verified: x.ai refuses automated requests (HTTP 403), and that refusal was not bypassed. |
| Any other AI service or website | any | **Works** | — | — | Check that service's terms. |

"Works" for (1) and (2) means the Companion records what the researcher adds or pastes; for (1), with the page's address and title. It was tested with synthetic text and synthetic formatted copies. It is not a claim that every service's copy is separated into turns correctly: see the section above. (3) was tested with a synthetic export in the ChatGPT format, read by SPL's own `readProviderExport`. It does not mean the Companion has been tested on, or is endorsed by, these services.

**What the researcher owns.** OpenAI's terms say that users "(a) retain your ownership rights in Input and (b) own the Output". Anthropic's say that users retain their rights in Inputs and that Anthropic assigns "all of our right, title, and interest—if any—in Outputs". A researcher copying their own conversation by hand for their records is ordinary use. Whether a browser extension that copies it **automatically** falls under the prohibitions above is a legal question, not a technical one.

## Sources (read on 15 December 2026)

- OpenAI Terms of Use, effective 1 January 2026: https://openai.com/policies/terms-of-use/
- Anthropic Consumer Terms, effective 8 October 2025: https://www.anthropic.com/legal/consumer-terms
- Google Terms of Service, effective 30 July 2026: https://policies.google.com/terms
- Perplexity Terms of Service, effective 1 January 2027: https://www.perplexity.ai/hub/legal/terms-of-service
- DeepSeek Terms of Use: https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html
- Microsoft Services Agreement: https://www.microsoft.com/en-us/servicesagreement (refused from this environment)
- xAI Terms of Service: https://x.ai/legal/terms-of-service (refused from this environment)

Terms change. Check them again before publication and before any decision on adapters.

## Gemini export (investigated, not implemented)

Google's help page "Manage & delete your history in Gemini Apps" (support.google.com/gemini/answer/13278892, read on 15 December 2026) describes Gemini history as activity kept in the user's Google Account, at myactivity.google.com/product/gemini. It describes no conversation-level export like those of ChatGPT and Claude. Such activity can be downloaded through Google Takeout as activity records, but no authentic Gemini export sample was available to build and test a reader against. A reader written from a guessed format could silently produce wrong records. So Gemini import is **not implemented**. For Gemini conversations, use Import Conversation (a printed PDF or a paste) or add individual turns.

Path forward: export your own Gemini activity through Google Takeout (JSON format), share its structure (not its content), and a reader can then be built and tested against it.

## Verifying a provider before any adapter

Before an adapter for a service is built:
- read its current terms, usage policies and robots.txt, and quote the relevant clauses here with the date;
- build it only if they permit software to read the displayed conversation for the user's own records, or if the provider gives written permission;
- never get around a site's refusal of automated access to its terms or pages, whether by disguising the client or by any other means;
- keep it within Chrome Web Store policy: an optional host permission for that service only, disclosed in the listing, with no remote code.

## The adapter design, kept for the author's decision

If automatic recording is approved for a service, its adapter would be independent and would do the following:

- read only the conversation the researcher is viewing, only after they start a session in that tab, never the message box;
- record submitted prompts as they appear in the conversation, and responses only once the page shows them complete;
- send snapshots to the merge logic that already exists and is tested: `extension/src/inactive/snapshot-merge.js`. It is **inactive**: no extension page loads it, and the package leaves it out (checked by `tools/verify-extension-package.mjs`). It avoids duplicates on reload, waits for streaming to finish, recovers interrupted responses, keeps edited prompts and regenerated responses as branches, never overwrites a recorded turn, and records a model only when the page names it;
- be requested as an optional host permission for that one service only, granted by the researcher;
- not be listed as supported until it passes browser integration tests on the live service with an authorised account.

`tests/companion.test.js` tests this inactive logic with synthetic snapshots, so that it stays usable if written permission is ever given.

## Decision for the author

1. **Keep deliberate capture only** (recommended for the first publication). No automatic reading of any service.
2. **Seek written permission** from a provider for automatic recording for research, and build that adapter only after it is granted.
3. **Build adapters despite the terms.** Not recommended: users' accounts could be suspended for breaching the terms, and the Web Store listing could be challenged.
