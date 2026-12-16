# Import from Shared Link: investigation, and the alternative implemented

**Research Companion 0.3.0. Investigated on 16 December 2026.** Not legal advice. Terms change: check them again before any decision.

## The question

A researcher gives the Companion the address of a conversation they shared (for example `chatgpt.com/share/…`, `claude.ai/share/…` or `g.co/gemini/share/…`). Could the Companion, or Scholarly Prompt Lab, retrieve the whole conversation from that address automatically, and is that permitted?

Public accessibility was not treated as permission. The test applied was: **does the provider explicitly permit programmatic retrieval**, through an official API, a documented integration or a data-portability mechanism?

## Two kinds of address

| | Public shared link | Private conversation page |
|---|---|---|
| Examples | `chatgpt.com/share/…`, `claude.ai/share/…`, `g.co/gemini/share/…` | `chatgpt.com/c/…`, `claude.ai/chat/…`, `gemini.google.com/app/…` |
| Who can open it | Anyone with the link, without signing in (consumer plans). A snapshot at the time of sharing. Work and school plans restrict it to signed-in members. | Only the signed-in account holder |
| Automatic retrieval | Not permitted by any provider read (below) | Would use the researcher's signed-in session to read the service: the automated extraction the terms prohibit, and outside the approved architecture |

The Companion tells the two apart (`paste-reader.describeLink`) and records which kind a link is.

## Provider by provider

| Provider | Shared links | Official API or documented integration for retrieving them | Terms on automated access | Permitted automatic retrieval? |
|---|---|---|---|---|
| ChatGPT (OpenAI) | `chatgpt.com/share/…`; anyone with the link can view; Business, Enterprise and Edu links only for workspace members | **None found.** Public developer-forum threads ask for one and have no official answer. The official data export reportedly lists shared links' metadata (`shared_conversations.json`), not their content (search result; the help page itself could not be read from here) | Terms of Use (effective 1 January 2026): you may not "Automatically or programmatically extract data or Output" | **No** |
| Claude (Anthropic) | `claude.ai/share/…`; "anyone who has the link can view a snapshot of that chat"; every shared page carries "noindex"; no public links on Team and Enterprise | **None found.** The help pages on public links do not mention APIs, automated access or importing | Consumer Terms (effective 8 October 2025): not "To crawl, scrape, or otherwise harvest data or information from our Services", nor "access the Services through automated or non-human means, whether through a bot, script, or otherwise", except with an API key or where Anthropic permits it. The Claude API does not give access to consumer chats | **No** |
| Gemini (Google) | `g.co/gemini/share/…`; "Anyone with the link can read the chat"; not available to work or school accounts | **None found.** Gemini Apps has no conversation export (COMPATIBILITY.md); the help page on public links mentions no API | Google Terms (effective 30 July 2026): no "using automated means to access content … in violation of the machine-readable instructions" (robots.txt). gemini.google.com's robots.txt could not be read from here | **No** |
| Microsoft Copilot | Share links exist | Not found; the Microsoft support page could not be read from here | Services Agreement: "Don't circumvent any restrictions on access to, usage, or availability of the Services", with "impermissible scraping" as an example | **No** (not established) |
| Perplexity | Threads can be shared | None found | Terms (version effective 1 January 2027): not "use any robot, spider, crawler, scraper, or other automatic device" | **No** |
| DeepSeek | Shared links ("Anyone who has access to a shared link can view the linked Dialogues"); DeepSeek uses "anti-crawling mechanisms (the robots exclusion protocol)" | None found | Terms (27 March 2026) §3.5(3): no "capturing, copying any content of the Services, including … using any robots, spiders" | **No** |
| Grok (xAI) | Share links exist | Not found | Not verifiable: x.ai refused automated requests (HTTP 403), and that refusal was not bypassed | **No** (not established) |
| Le Chat (Mistral) and others | Not investigated | — | — | **No** (not established) |

**claude.ai/robots.txt** (read on 16 December 2026) disallows `/share/` for some named crawlers (AdsBot-Google, adidxbot) and disallows everything for GPTBot, OAI-SearchBot, ChatGPT-User and Google-Extended. It has no `/share/` rule for other agents. A robots.txt is not a grant of permission, and the Consumer Terms above apply regardless.

Sources: openai.com/policies/terms-of-use; www.anthropic.com/legal/consumer-terms; support.claude.com articles 16762437 and 10593882; claude.ai/robots.txt; support.google.com/gemini/answer/13743730 and 13594961; policies.google.com/terms; www.microsoft.com/en-us/servicesagreement; www.perplexity.ai/hub/legal/terms-of-service; cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html. Not readable from this environment: help.openai.com, chatgpt.com, gemini.google.com, support.microsoft.com, platform.openai.com, x.ai.

## Technical feasibility, apart from permission

- **In the extension:** fetching a provider's page needs a host permission for that provider. The approved architecture has none, and adding them was ruled out. Shared pages are also built by the provider's own scripts in the browser, so reading them reliably would mean running or imitating those scripts.
- **In Scholarly Prompt Lab:** the Lab is a static site; browsers block it from reading another site's pages (CORS). It would need a server to fetch pages on its behalf, which is additional hosting, and would send the researcher's links through that server.
- **Unofficial routes** (third-party scraping services, a provider's internal endpoints) are not documented or permitted integrations and were not considered.

## Decision

**Automatic shared-link retrieval is not implemented for any provider.** No provider read here permits it, and none offers an API or documented integration for it. It should be reconsidered only if a provider gives written permission or publishes such an interface (see provider-requests/; a request about shared links could be added to the drafts, which have not been sent).

**What the Companion does with a link:** in the import preview, *Link to the conversation (optional)* records the address as research provenance (`metadata.shared_link` in the record, with whether it is a public shared link or a private page, and who supplied it). The Companion never opens it, and it is not sent to any analytics service. The Lab's optional feature counts send only fixed feature names, never content or links.

## The alternative implemented: Import Saved Conversation File

Under *Import Entire Conversation*, the researcher can choose a conversation they saved themselves:

| File | How to make it | How it is read |
|---|---|---|
| HTML (`.html`, `.htm`) | In the AI service, Ctrl+S → **Webpage, Complete** | Speaker markers in the page; otherwise speaker labels in its text. Menus, headers, footers and side panels are left out. The address it was saved from ("saved from url" comment, canonical link) is offered as the link. |
| MHTML (`.mhtml`, `.mht`) | Ctrl+S → **Webpage, Single File** | The page inside the file is decoded (quoted-printable or base64), then read as above. Its saved address is offered as the link. |
| Text (`.txt`) and Markdown (`.md`) | Saved by the researcher or another tool | Speaker labels, including Markdown headings and bold labels ("## User", "**Assistant:**"). A shared link written in the file is offered as the link. |

Safety: files are read on the device. A saved page is parsed as inert data (`DOMParser`): its scripts never run, and nothing it refers to (styles, images, frames, fonts) is loaded; the panel never inserts its markup. Scripts, styles, frames, objects and media are ignored. The browser test checks that a saved page's script did not run and that none of its external resources were requested.

There is no limit on the length of a conversation or a turn; the only limit is 20,000 turns in one import (10,000 interactions), as a safeguard. Everything else is as for a paste: a preview, uncertain sections flagged and correctable, the text of the file kept locally for comparison, the same file refused twice, and no timestamps, models or branches invented.

## Do saved pages preserve speaker roles better than the clipboard?

**In principle, yes; not yet established with real pages.**

- A complete saved page keeps the page's structure, including the attributes that mark each message as the user's or the assistant's, whatever the researcher selected. A copy keeps them only in its formatted (HTML) part, only for the elements inside the selection, and the plain-text part keeps only whatever labels the service writes as visible text. Some copies, such as plain copies from Claude, may have no labels at all.
- But a saved page also contains everything else on the screen (for example a list of the researcher's other chats). The reader keeps only the part of the page that contains the marked turns, and the browser test checks that such a list is left out.
- A page saved as **HTML only** may not contain the conversation at all, because these services build it with scripts after the page loads. The reader says so and suggests saving it as a complete page.
- Shared pages and private pages may be built differently. Copy and page formats change without notice.

None of this has been verified with genuine pages: no account, no authorised real conversation, and no access to the services' sites were available in this environment. Every test uses synthetic files that imitate the structures the reader looks for. The author's acceptance test (ACCEPTANCE-TEST.md, part 3b) compares a paste and a saved page of the same real conversation for each service.

## Summary

| Provider | Permitted automatic shared-link retrieval | Manually supplied file or paste | Notes |
|---|---|---|---|
| ChatGPT | No | Yes: saved page, MHTML, TXT, Markdown, or paste; official export also supported | Reader expects `data-message-author-role` markers and "You said:" labels; not verified with real pages |
| Claude | No | Yes: as above; official export also supported | Reader expects user-message markers; plain copies may lack labels; not verified |
| Gemini | No | Yes: saved page, MHTML, TXT, Markdown, or paste (no official conversation export) | Reader expects `user-query` / `model-response` elements; not verified |
| Copilot, Perplexity, DeepSeek, Grok, Le Chat | No | Yes, where the file or copy has speaker labels | No markers known; not verified |
| Any provider, from a shared link alone | Unsupported | — | Open the link yourself, save the page or copy it, then import the file or paste |
