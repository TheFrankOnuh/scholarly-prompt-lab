# Hosting and costs

**The existing GitHub Pages hosting is sufficient.** No cPanel access, additional hosting subscription, server, database or paid API is needed.

| Need | Provided by | Cost |
|---|---|---|
| Scholarly Prompt Lab (the web app the Companion transfers to) | GitHub Pages, from `main`, as now | Free (existing) |
| Privacy policy URL required by the Chrome Web Store | `docs/extension/PRIVACY.md` on GitHub (a public URL) | Free |
| Support and issue reporting | GitHub Issues | Free |
| Distribution of the extension | Chrome Web Store | **One-time developer registration fee** (the only cost; the dashboard shows the amount) |
| Storage of sessions | Each user's own browser (IndexedDB) | None |
| AI services | None: the Companion calls no AI service or API | None |
| Visit counts | GoatCounter, already used by the Lab (the Companion sends nothing) | Free (existing) |

Why nothing else is needed: the Companion and the Lab both run entirely in the user's browser. The transfer between them is a message inside the browser (`chrome.runtime.sendMessage`), not a network request to a server. Imports read the user's own export file on their computer.

If a custom domain is wanted later (for example to separate the Lab's browser storage from other GitHub Pages sites; see `docs/storage.md`), GitHub Pages supports one at no cost beyond the domain itself. The Companion's `externally_connectable` address and the Lab's transfer address would then need updating in a new version.
