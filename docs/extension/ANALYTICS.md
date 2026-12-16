# Adoption and engagement: what is measured, and how

## The existing visit counter (audit)

- `counter.js` counts one visit per page load through **GoatCounter** (site code `scholarly-prompt-lab`). The dashboard is at **https://scholarly-prompt-lab.goatcounter.com**. Whether it is public or needs a login is a setting in GoatCounter; please check that it is private.
- It sends only: the page path, the referring site's address (not the full address), the screen size, and a campaign label from the link (`ref` or `utm_*`). There are no cookies and no identifiers.
- It sends nothing when the browser asks sites not to track it (Do Not Track or Global Privacy Control), from a file, from localhost, over plain http, or offline.
- `tests/counter.test.js` guarantees that it reads nothing the researcher types, loads or stores.

## Feature counts (new, off by default)

- In the footer, under *Privacy and data storage*, there is a box: "Share anonymous counts of the features I use". It is unticked until the researcher ticks it (`usage.js`).
- When it is ticked, finishing one of these sends its name **once per visit**, as a GoatCounter event (`feature/<name>`), with nothing else:
  - `research-project-created`, `research-conversation-recorded`, `research-conversation-imported`, `claim-history-used`, `sensitivity-study-prepared`, `methods-report-exported`;
  - `teaching-activity-created`, `claim-defence-released`, `teaching-report-exported`;
  - `companion-record-imported`, `pdf-conversation-imported` (the name only: never the file, its name, its address, its text or its counts).
- Never sent: text, prompts, responses, questions, sources, project names, student identifiers, assessment content, or any identifier of the person or browser. No fingerprinting and no cross-site identifier.
- The same Do Not Track, offline and local-copy rules apply. `tests/counter.test.js` checks the names, the fields sent, consent and Do Not Track.

## The Research Companion

The Companion sends nothing anywhere. After publication, the Chrome Web Store dashboard gives the developer weekly users and installs. Those figures come from Google, need no code in the extension, and are visible only to the developer account.

## Reading the numbers

- A visit, an event or an installation is **not** a researcher. One person can make many visits, from several browsers. Several people can share one computer. Many people refuse tracking and are not counted at all.
- Report them as "visits", "visits that used Claim History" or "weekly users reported by the Chrome Web Store", never as numbers of researchers or institutions.
- No new paid service is used. GoatCounter's free plan is already in use, and no credentials are in the client code: the count endpoint needs none.
- **Private reporting:** the GoatCounter dashboard (with a login) and the Chrome Web Store dashboard. Nothing administrative is exposed in the public Lab.
