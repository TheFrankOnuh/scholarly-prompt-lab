# Submitting the SPL Research Companion to the Chrome Web Store

**For the author. Do these steps only after approving the final package.** Facts marked † were read on 15 December 2026 in Google's documentation (links in PUBLICATION-CHECKLIST.md). Dashboard labels may change slightly; follow the dashboard's wording.

## Before you start

1. **Merge** `feature/research-companion` into `main` (it contains Lab 1.12.0's transfer support, and the privacy policy at the URL below). Check that https://github.com/TheFrankOnuh/scholarly-prompt-lab/blob/main/docs/extension/PRIVACY.md opens.
2. **Build and verify** the package on any computer with Node.js and `zip`:

```bash
node tools/package-extension.mjs --store
```

```bash
node tools/verify-extension-package.mjs dist/spl-research-companion-0.2.0-store.zip
```

   Keep the SHA-256 printed; record it in the release notes.
3. Have ready: the four screenshots and two promotional images in `docs/extension/store/`, and the texts in PUBLICATION-CHECKLIST.md.

## 1. Register as a Chrome Web Store developer (once)

1. Go to the Chrome Web Store Developer Dashboard (https://chrome.google.com/webstore/devconsole) and sign in with the Google account you will publish with. † Its email cannot be changed later; Google suggests an account used only for publishing.
2. † Agree to the developer agreement and policies, and **pay the one-time registration fee**. The amount is shown on the screen. † Registration is available in Canada, Nigeria, the United Kingdom and the United States, among other countries.
3. Complete the account details the dashboard asks for (publisher name, contact email, and any verification or trader declaration it requests). Use the publisher name "Scholarly Prompt Lab" or your own name.
4. Turn on two-step verification for this Google account.

## 2. Create the item

1. In the dashboard: **Add new item** → upload `dist/spl-research-companion-0.2.0-store.zip`.
2. If the upload is refused, note the message and do not change the package by hand. Fix the source, then rebuild and verify it (step 2 above).

## 3. Store listing tab

| Field | Enter |
|---|---|
| Description | The long description in PUBLICATION-CHECKLIST.md |
| Category | Education |
| Language | English |
| Store icon | `docs/extension/store/store-icon-128.png` |
| Screenshots († at least 1, up to 5, 1280×800) | `screenshot-1-import-conversation.png`, `screenshot-2-import.png`, `screenshot-3-claims.png`, `screenshot-4-review.png` |
| Small promo tile († 440×280) | `promo-small-440x280.png` |
| Marquee († 1400×560, optional) | `promo-marquee-1400x560.png` |
| Official URL / homepage | https://thefrankonuh.github.io/scholarly-prompt-lab/ |
| Support URL | https://github.com/TheFrankOnuh/scholarly-prompt-lab/issues |

## 4. Privacy practices tab

| Field | Enter |
|---|---|
| † Single purpose | The single-purpose text in PUBLICATION-CHECKLIST.md |
| † Permission justifications | One for each of `sidePanel`, `storage`, `contextMenus`, `activeTab` (PERMISSIONS.md) |
| † Remote code | "No, I am not using remote code" |
| † Data usage | Tick the kinds of data the dashboard lists that match PUBLICATION-CHECKLIST.md: website content the user adds, and personal information only if the user adds it. Leave the others unticked. Tick the three certifications. |
| † Privacy policy URL | https://github.com/TheFrankOnuh/scholarly-prompt-lab/blob/main/docs/extension/PRIVACY.md |

## 5. Distribution tab

- Visibility: **Public** (or **Unlisted** for a quiet first release: installable by link, not shown in search).
- Regions: all regions.
- Pricing: free (the Companion has no in-app payments).

## 6. Submit

1. Choose **Submit for review**. Google reviews it; the time varies.
2. If Google asks questions, answer from PERMISSIONS.md, PRIVACY.md and COMPATIBILITY.md. The key points are: no host permissions, no content scripts, nothing captured automatically, and no remote code.
3. When it is published, note the extension's identifier and store address. Add them to `docs/extension/README.md` and the Lab's README. The Lab itself needs nothing: the Companion passes its identifier when it opens the Lab.

## 7. Updating later

Change `extension/manifest.json` → `version` (for example 0.1.1), record the change in `docs/extension/CHANGELOG.md`, rebuild, verify, and upload the new ZIP to the same item (**Package → Upload new package**). Any new permission needs a new justification, and users would be asked to accept it.
