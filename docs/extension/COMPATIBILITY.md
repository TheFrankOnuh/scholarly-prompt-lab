# Platform compatibility and terms

**Research Companion 0.1.0. Checked on 15 December 2026.**

## Summary

The Companion **works on any website**, including every AI service listed below, because the researcher adds each turn deliberately: they select it and use the right-click menu, or paste it into the side panel. It reads no page by itself. It has no host permissions, no content scripts and no platform adapters.

**Automatic recording from AI websites** (adapters that read the conversation from the page after the researcher starts a session) was designed but **not built**. The current terms of several services prohibit extracting their content by automated or programmatic means, as quoted below. Building and publishing such adapters is a decision for the author, ideally with legal advice or the providers' written permission (see "Decision" at the end).

## Matrix

| Service | Address | Deliberate capture (selection or paste) | Automatic adapter | Terms on automated extraction (checked 15 Dec 2026) |
|---|---|---|---|---|
| ChatGPT (OpenAI) | chatgpt.com | **Works**: tested with synthetic text in Chromium, through the context-menu path and by pasting | Not built | **Prohibited**: "Automatically or programmatically extract data or Output." |
| Claude (Anthropic) | claude.ai | **Works** (as above) | Not built | **Prohibited**: "To crawl, scrape, or otherwise harvest data or information from our Services…"; and access "through automated or non-human means, whether through a bot, script, or otherwise" except with an API key or explicit permission. |
| Gemini (Google) | gemini.google.com | **Works** (as above) | Not built | Google Terms: no "using automated means to access content from any of our services in violation of the machine-readable instructions on our web pages". The Gemini Apps help page was fetched, and no clause on automated extraction was found in the text extracted from it. |
| Perplexity | perplexity.ai | **Works** (as above) | Not built | **Prohibited**: "use any robot, spider, crawler, scraper, or other automatic device, process, software or query that intercepts, 'mines,' scrapes, extracts, or otherwise accesses the Services to monitor, extract, copy or collect information or data…" |
| Microsoft Copilot | copilot.microsoft.com | **Works** (as above) | Not built | Not verified here: microsoft.com refused automated requests (HTTP 403). An earlier reading found "Don't circumvent any restrictions on access to, usage, or availability of the Services", with "impermissible scraping" as an example. |
| DeepSeek | chat.deepseek.com | **Works** (as above) | Not built | The terms read describe the robots exclusion protocol and protection of shared links against crawlers. No clause on extensions was found in the part read. Not reviewed in full. |
| Grok (xAI) | grok.com | **Works** (as above) | Not built | Not verified: x.ai refused automated requests (HTTP 403). |
| Any other AI service or website | any | **Works** (as above) | — | Check that service's terms. |

"Works" means the Companion records the text the researcher adds, with the page's address and title, from any page. It was tested on synthetic pages. It does not mean the Companion has been tested on, or is endorsed by, these services.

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

## The adapter design, kept for the author's decision

If automatic recording is approved for a service, its adapter would be independent and would do the following:

- read only the conversation the researcher is viewing, only after they start a session in that tab, never the message box;
- record submitted prompts as they appear in the conversation, and responses only once the page shows them complete;
- send snapshots to the session logic that already exists and is tested: `extension/src/shared/session.js`, function `merge`. It avoids duplicates on reload, waits for streaming to finish, recovers interrupted responses, keeps edited prompts and regenerated responses as branches, never overwrites a recorded turn, and records a model only when the page names it;
- be requested as an optional host permission for that one service only, granted by the researcher;
- not be listed as supported until it passes browser integration tests on the live service with an authorised account.

`tests/companion.test.js` already tests the merge logic with synthetic snapshots.

## Decision for the author

1. **Keep deliberate capture only** (recommended for the first publication). No automatic reading of any service.
2. **Seek written permission** from a provider for automatic recording for research, and build that adapter only after it is granted.
3. **Build adapters despite the terms.** Not recommended: users' accounts could be suspended for breaching the terms, and the Web Store listing could be challenged.
