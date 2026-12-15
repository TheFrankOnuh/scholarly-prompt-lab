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
- [x] Package: `node tools/package-extension.mjs --store` → `dist/spl-research-companion-0.1.0-store.zip` (reproducible; prints SHA-256). The store build allows only `https://thefrankonuh.github.io/scholarly-prompt-lab/*` in `externally_connectable`.
- [x] 128×128 icon in the package, with artwork 96×96 and 16 px transparent padding. Source: https://developer.chrome.com/docs/webstore/images
- [x] No remote code: no `eval`, no remote scripts, CSP `script-src 'self'`; checked by `tests/companion.test.js`. Policy: https://developer.chrome.com/docs/webstore/program-policies/policies (remote hosted code).
- [x] Narrowest permissions (PERMISSIONS.md). Same policy page: "Request access to the narrowest permissions necessary…".
- [x] `incognito: "not_allowed"`. Source: https://developer.chrome.com/docs/extensions/reference/manifest/incognito
- [ ] Before submitting: run the full test list in TESTING.md on the store package, and test once by hand in Chrome on Windows or macOS (only headless Chromium on Linux was used here).

## Store images (`docs/extension/store/`)

- [x] Store icon 128×128 (`store-icon-128.png`).
- [x] Screenshots 1280×800: "at least 1—and preferably the maximum allowed 5". Three provided, all synthetic content (`screenshot-1-record.png`, `-2-claims.png`, `-3-review.png`). Source: images page above.
- [x] Small promotional image 440×280 (`promo-small-440x280.png`); marquee 1400×560 (`promo-marquee-1400x560.png`). Only "the store icon and at least one screenshot are mandatory". Source: images page above.
- No AI provider's interface or logo appears in any image.

## Listing text

**Name:** Scholarly Prompt Lab — Research Companion

**Summary (short description):** Document AI conversations you choose to record, as research records for Scholarly Prompt Lab. Local-first; nothing is sent anywhere.

**Description:**

> Scholarly Prompt Lab Research Companion documents authorised conversations with generative AI and prepares structured research records for use in Scholarly Prompt Lab. It supports the examination of how knowledge claims develop through human–AI interaction and provides a record for methodological analysis and independent assessment.
>
> It is designed for researchers, educators and students in the humanities and social sciences.
>
> How it works
> • Start a recording session in the side panel. While it records, the toolbar shows REC.
> • Add each prompt and each complete response deliberately: select it and choose "Add selection" from the right-click menu, or paste it. Or paste a whole conversation you have copied, or choose one from the data export the AI service lets you download. The Companion does not read web pages by itself.
> • Mark knowledge claims for Claim History and record how they were challenged, revised or supported. The Companion never marks a claim as accepted, rejected or verified.
> • Add annotations, declare the AI model if you know it (it is never guessed), and redact sensitive terms.
> • Review and approve a session, then download it as an SPL Research Session Record or transfer it to Scholarly Prompt Lab, where you review it again before it is added.
>
> Privacy
> Your sessions stay in this browser. There is no server, account, analytics or advertising. Nothing leaves your browser unless you export it or transfer an approved session. It does not run in private windows. Browser storage is not encrypted: on shared computers, export and delete your sessions.
>
> It is not an AI detector, plagiarism detector, authorship verification system or student surveillance tool. A recorded conversation does not establish who wrote a prompt, or the reasoning competence of its author.
>
> Free and open-source (MIT). Not affiliated with or endorsed by Google, OpenAI, Anthropic, Microsoft or any other AI provider, or by any university. Check that recording is allowed by the AI service's terms and your institution.

**Category:** Education (alternative: Productivity).
**Language:** English.

## Privacy practices tab

Fields from https://developer.chrome.com/docs/webstore/cws-dashboard-privacy:

- **Single purpose:** "Documents AI-assisted scholarly inquiry that the user chooses to record, for use within Scholarly Prompt Lab: the user adds prompts and responses to a local research session, then reviews and exports or transfers it to Scholarly Prompt Lab." Policy: "An extension must have a single purpose that is narrow and easy to understand."
- **Permission justifications:** PERMISSIONS.md.
- **Remote code:** "No, I am not using remote code." (The page: "If your extension doesn't need to execute remote code, make sure that it does not and select 'No, I am not using remote code.'")
- **Data usage disclosure:** the dashboard asks you to tick the kinds of user data handled, and to certify the statements below. The documentation page names the field but does not list the kinds, so match these to the wording the dashboard shows. The extension handles **website content** (the text the user adds and the address and title of its page) and **personally identifiable information only if the user adds it** (for example names in a conversation, a student identifier). It does not collect authentication information, financial or payment information, health information, location, web history, user activity (keystrokes, clicks), or personal communications beyond what the user adds. All of it stays on the device.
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
4. Upload `dist/spl-research-companion-0.1.0-store.zip`, the listing text, the images and the privacy answers above.
5. After publication, add the store's extension identifier to the documentation. The Lab does not need it: the Companion passes its identifier when it opens the Lab.
