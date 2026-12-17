# Chrome Web Store: publication checklist and listing

**Status: prepared for the author's inspection. Not submitted.** Requirements below were read from Google's documentation on 15 December 2026. Each is followed by its source.

## Developer registration (the author's action)

- Registration is done in the developer dashboard: agree to the developer agreement and policies, then **pay a one-time registration fee**. Source: https://developer.chrome.com/docs/webstore/register. The page does not state the amount; the dashboard shows it at registration. Please confirm it there before paying.
- The account email cannot be changed later. Google suggests a separate email used only for publishing. Source: same page.
- Registration is available in a listed set of countries; **Canada, Nigeria, the United Kingdom and the United States are listed**. Source: same page.
- Recommended: two-factor authentication on the publishing account (THREAT-MODEL.md, item 8).
- No paid service or dependency is needed apart from the registration fee.

## Package

- [x] Manifest V3 (`extension/manifest.json`); `minimum_chrome_version` 116. The side panel API needs Chrome 114+, and `sidePanel.open()` was introduced in Chrome 116. Source: https://developer.chrome.com/docs/extensions/reference/api/sidePanel
- [x] Package: `node tools/package-extension.mjs --store` → `dist/spl-research-companion-0.4.1-store.zip` (reproducible; prints SHA-256). The store build allows only `https://thefrankonuh.github.io/scholarly-prompt-lab/*` in `externally_connectable`.
- [x] Verified with `node tools/verify-extension-package.mjs dist/spl-research-companion-0.4.1-store.zip`. It checks for: no host permissions of any kind (including optional ones), no content scripts or web-accessible resources, no inactive capture logic, tests or documentation; one third-party library, PDF.js 6.5.438 (legacy build, Apache 2.0), unmodified and checked against its published SHA-256, without its scripting sandbox, viewer or WebAssembly decoders; no `eval`, no code built from strings, no remote scripts, no network requests and no injection into pages.
- [x] 128×128 icon in the package, with artwork 96×96 and 16 px transparent padding. Source: https://developer.chrome.com/docs/webstore/images
- [x] No remote code: no `eval`, no remote scripts, CSP `script-src 'self'`; checked by `tests/companion.test.js`. Policy: https://developer.chrome.com/docs/webstore/program-policies/policies (remote hosted code).
- [x] Narrowest permissions (PERMISSIONS.md). Same policy page: "Request access to the narrowest permissions necessary…".
- [x] `incognito: "not_allowed"`. Source: https://developer.chrome.com/docs/extensions/reference/manifest/incognito
- [ ] Before submitting: run the full test list in TESTING.md on the store package, and test once by hand in Chrome on Windows or macOS (only headless Chromium on Linux was used here).

## Store images (`docs/extension/store/`)

- [x] Store icon 128×128 (`store-icon-128.png`).
- [x] Screenshots 1280×800: "at least 1—and preferably the maximum allowed 5". Four provided, all synthetic content: `screenshot-1-import-conversation.png`, `-2-import.png`, `-3-claims.png`, `-4-review.png` (made by `tools/companion-store-assets.mjs` from the real extension). Source: images page above.
- [x] Small promotional image 440×280 (`promo-small-440x280.png`); marquee 1400×560 (`promo-marquee-1400x560.png`). Only "the store icon and at least one screenshot are mandatory". Source: images page above.
- No AI provider's interface or logo appears in any image.

## Listing text

**Name:** Scholarly Prompt Lab — Research Companion

**Summary (manifest description, 127 of 132 characters):** Document AI-assisted inquiry for Scholarly Prompt Lab: add turns yourself or import official exports. Local-first; open-source.

**Description:**

> Scholarly Prompt Lab Research Companion is open-source scholarly software for documenting AI-assisted inquiry and preserving its research provenance. It prepares structured records of your conversations with generative AI for examination in Scholarly Prompt Lab, where you can follow how knowledge claims develop through human–AI interaction and report your methods.
>
> It is designed for researchers, educators and students in the humanities and social sciences.
>
> Three ways to document a conversation
> 1. Import a conversation: print it to PDF, save the page, or copy it, then drop the file (PDF, HTML, MHTML, text or Markdown) or paste, check the preview, and import every recoverable prompt and response with one click. Speaker markers and recovered messages are counted separately; messages the file does not contain are reported as missing, never filled in. The wording, links, lists, code and tables are kept as in the source, and the source text is kept for comparison. Timestamps and models are never invented. Files are read on your computer by the bundled PDF.js; nothing in them runs.
> 2. From an official export: choose the data export file that ChatGPT or Claude lets you download, search it on your computer, and import the conversations you select, or all of them. Each keeps the service's own timestamps, models where the export gives them, and every edited prompt and regenerated response.
> 3. Individual turns: open a session and add the prompts and responses you choose, from the right-click menu or by pasting them.
>
> Nothing is captured automatically, and the Companion never reads web pages: it reads only what you paste or the file you choose, on your computer. It is not a monitoring tool.
>
> Then
> • Mark knowledge claims for Claim History and record, in your own words, how they were challenged, revised or supported. The Companion never marks a claim as accepted, rejected or verified.
> • Add annotations, and declare the AI model if you know it (it is never guessed).
> • Review and redact, approve, then export a standard SPL Research Session Record or transfer it to Scholarly Prompt Lab, where you review it again before it is added. Every record states how it was obtained and what it cannot establish.
>
> Privacy
> Your sessions stay in this browser. There is no server, account, analytics or advertising. Nothing leaves your browser unless you export it or transfer sessions you have approved. It does not run in private windows. Browser storage is not encrypted: on shared computers, export and delete your sessions.
>
> It is not an AI detector, plagiarism detector, authorship verification system or student monitoring tool. A documented conversation does not establish who wrote a prompt, or the reasoning competence of its author.
>
> Free and open-source (MIT). Not affiliated with or endorsed by Google, OpenAI, Anthropic, Microsoft or any other AI provider, or by any university. Use it in line with the AI service's terms and your institution's policies.

**Category:** Education. **Language:** English.

## Privacy practices tab

Fields from https://developer.chrome.com/docs/webstore/cws-dashboard-privacy:

- **Single purpose:** "Documents AI-assisted scholarly inquiry for use within Scholarly Prompt Lab: the user imports a conversation they printed, saved or copied, adds prompts and responses to a local research session, or imports conversations they select from an AI service's official data export, then reviews and exports or transfers the record to Scholarly Prompt Lab. Nothing is captured automatically." Policy: "An extension must have a single purpose that is narrow and easy to understand."
- **Permission justifications:** PERMISSIONS.md.
- **Remote code:** "No, I am not using remote code." PDF.js is bundled in the package (a third-party library, Apache 2.0, unmodified), loaded only from the package. (The page: "If your extension doesn't need to execute remote code, make sure that it does not and select 'No, I am not using remote code.'")
- **Data usage disclosure:** the extension stores only what the user adds or imports. The dashboard asks you to tick the kinds of user data handled, and to certify the statements below. The documentation page names the field but does not list the kinds, so match these to the wording the dashboard shows. The extension handles **website content** (the text the user adds and the address and title of its page) and **personally identifiable information only if the user adds it** (for example names in a conversation, a student identifier). It does not collect authentication information, financial or payment information, health information, location, web history, user activity (keystrokes, clicks), or personal communications beyond what the user adds. All of it stays on the device.
- **Certifications:** not sold to third parties; not used or transferred for purposes unrelated to the single purpose; not used or transferred to determine creditworthiness or for lending.
- **Privacy policy URL:** https://github.com/TheFrankOnuh/scholarly-prompt-lab/blob/main/docs/extension/PRIVACY.md. Available once merged; until then, the branch URL.
- **Disclosure requirements** ("prior to installation, it must … Prominently disclose what user data will be collected … Obtain the user's affirmative and informed consent", https://developer.chrome.com/docs/webstore/program-policies/policies, User Data, Disclosure Requirements): met by the listing text, the first-run page (`welcome.html`) and the consent step that must be completed before any recording.

## Support

- **Support and issues:** https://github.com/TheFrankOnuh/scholarly-prompt-lab/issues
- **Homepage:** https://thefrankonuh.github.io/scholarly-prompt-lab/

## Before submission (the author's decisions)

1. Approve the platform approach (COMPATIBILITY.md: deliberate capture only, recommended).
2. Merge `feature/research-companion` (with `consolidation/audit`) so the privacy policy URL and the Lab's transfer support are live.
3. Register the developer account and pay the fee.
4. Upload `dist/spl-research-companion-0.4.1-store.zip`, the listing text, the images and the privacy answers above.
5. After publication, add the store's extension identifier to the documentation. The Lab does not need it: the Companion passes its identifier when it opens the Lab.
