# Permissions inventory and justifications

Verified against https://developer.chrome.com/docs/extensions/reference/permissions-list (15 December 2026). Chrome Web Store policy: "Request access to the narrowest permissions necessary to implement your Product's features or services" (https://developer.chrome.com/docs/webstore/program-policies/policies).

| Manifest entry | Why it is needed | Justification text for the Web Store dashboard | Install warning |
|---|---|---|---|
| `sidePanel` | The Companion's interface is a Chrome side panel | "The extension's interface, where the researcher opens, pauses and closes a session, imports conversations from an official export, and reviews them, is a side panel." | None listed |
| `storage` | Remembers consent, the open session, a selection waiting to be added and a pending transfer code. Also detects a browser restart, after which an open session is paused. | "Stores the user's settings and the state of their recording session locally." | None listed |
| `contextMenus` | The menu item "Add selection as my prompt / as the AI's response" | "Lets the user add text they have selected on a page to their own research session, from the right-click menu (\"Add selection to my session\"). Nothing is added without this action." | None listed |
| `activeTab` | When the researcher uses that menu item, gives the selected text and the page's address and title, for that one action | "When the user chooses to add a selection, records the address and title of the page it came from, so the research record shows its source. No page is read otherwise." | None |
| `externally_connectable.matches`: `https://thefrankonuh.github.io/scholarly-prompt-lab/*` (the store build; test builds also allow localhost) | Lets the Scholarly Prompt Lab page collect a session that the researcher has approved and asked to transfer | Not a permission. Explain in the single-purpose description. | None |
| `incognito: "not_allowed"` | The Companion does not run in private windows | — | — |
| `content_security_policy`: `script-src 'self'` | No remote or inline code | — | — |

**Not requested:** host permissions, `tabs`, `scripting`, `history`, `cookies`, `webRequest`, `unlimitedStorage`, `identity`, `clipboardRead`, notifications, content scripts.

**Chrome Web Store fields:** single purpose, permission justifications (above), data usage (PUBLICATION-CHECKLIST.md), and privacy policy URL (PRIVACY.md).
