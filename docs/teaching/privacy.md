# Privacy and data in Teaching Mode

## Where teaching records are kept

Teaching records are kept only in the browser on your device, in an IndexedDB database called `spl-teaching`, separate from research projects (which use `spl.*` keys in local storage and the `spl-conversations` database). If IndexedDB is unavailable, Teaching Mode falls back to ordinary local storage under keys beginning `spl.teaching.` and says so.

There are two workspaces, stored separately: your genuine teaching workspace and the Spark 2027 demonstration. Resetting the demonstration never touches the genuine workspace or any research project.

## What is never done

- Nothing is sent to any server. Teaching Mode makes no network requests (an automated test checks the source files for network calls).
- No AI service is contacted. Optional AI-assisted question drafting works only by copying and pasting, which you do yourself.
- Nothing is published or shared automatically.
- Student information is never used to train any model.
- The Lab does **not** encrypt browser storage. Anyone with access to the browser profile can read the records.

The Lab's visit counter (see the README) receives only the page address, without the part after `#`, so it never learns that Teaching Mode was opened or which area was used.

## On shared devices

Back up your work and clear the site's data when you finish. Instructor and student perspectives are local views, not access control.

## Names and identifiers

- Students are identified by pseudonyms (S-001 …). Names are optional, hidden by default and stored only if entered.
- Roster import reads only the identifier, name and group columns. Any other column, such as an e-mail address, is ignored and never stored.
- Exports use pseudonyms unless you choose to include names (the gradebook asks for confirmation).
- Research participants have separate research pseudonyms (P-001 …); the research dataset never contains names or teaching identifiers.

## Redaction

Teaching reports can remove students' names wherever they appear and any other terms you list (whole words, Unicode-aware) before export.

## Student-facing files

Activity packages, defence packages and student learning reports are checked before they are written. They never contain instructor notes, instructor observations, assessment guidance, expected answers, unapproved questions, grades, other students' work or the research configuration. The student learning report includes the instructor's judgements and their reasons, and the feedback, only once the instructor has released the feedback.

## Conflicts and recovery

Each save checks that the stored workspace has not been changed in another tab or window since it was loaded. If it has, your change is not saved over it: you can download your version as a backup file or reload the saved version. If the page closes before a save completes, the unsaved work is kept and offered for restoration on the next visit. When storage is nearly full, Teaching Mode warns you; if a save fails because storage is full, it says so plainly.

## Backup, restore and retention

- **Download a backup** writes the whole workspace (`*.spl-teaching.json`). It may contain student information: store it securely.
- **Restore from a backup file** replaces the genuine workspace after confirmation, showing what is being replaced.
- **Retention**: set how many months to keep student records (default 24). The Lab lists workbooks older than this and never deletes anything by itself.
- **Delete every record** removes the teaching workspace after you type DELETE. Research projects are not affected.

## The system log

A short log records events such as imports and releases, with no student content.
