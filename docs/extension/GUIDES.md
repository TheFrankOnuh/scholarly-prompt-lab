# SPL Research Companion: guides

## Installation

**From the Chrome Web Store** (once published): open the listing, choose *Add to Chrome*, then pin the Companion from the extensions menu, so the recording indicator is always visible.

**For testing, unpacked** (before publication):
1. Get the branch `feature/research-companion` of https://github.com/TheFrankOnuh/scholarly-prompt-lab.
2. In Chrome (116 or later), open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked**, and select the repository's `extension` folder.
3. The explanation page opens. Pin the Companion, then click its icon to open the side panel.
4. To try a transfer into a local copy of the Lab, serve the repository on this computer and enter its address under *Transfer to a copy of the Lab on this computer*:

```bash
python3 -m http.server 8765
```

The published Lab must be at version 1.12.0 or later to receive transfers; before the merge, use the local copy.

## Researchers

1. **Accept** how the Companion works (once).
2. **Start a session**: name it, and optionally give your Scholarly Prompt Lab project.
3. **Record as you go.** After you submit a prompt in your AI service, select it, right-click, and choose *SPL Research Companion → Add selection as my prompt*. When the response is complete, select it and choose *Add selection as the AI's response*. Or paste either into *Add by pasting*. For an edited prompt or a regenerated response, paste it and choose "An edited version of…" or "A regenerated version of…", so it is kept as a branch.
   - **A whole conversation at once:** in the AI service, select the conversation and copy it (or use its own copy feature), then paste it under *Add a whole conversation*. Check the preview of the turns, then add them. Pasting the same conversation again adds nothing.
   - **From the service's data export:** if you download your data from ChatGPT or Claude, choose *Or start from the AI service's data export*, select the ZIP file (or its `conversations.json`) and the conversation. The session keeps the service's own times, models and every branch.
4. **Pause** when you are not recording. Nothing can be added while paused. **Stop** at the end.
5. **Mark claims.** In a recorded response, select the passage and choose *Mark* (with a comparable label if you will compare it across conversations). Record later developments: challenged, evidence added, narrowed, qualified, retracted and so on.
6. **Declare** the model only if you know it, for example from the service's model menu. Add notes and annotations.
7. **Redact.** Use *Suggest terms to check*, and add names or other details yourself.
8. **Approve**, then **Download the research record** or **Transfer to Scholarly Prompt Lab**. In the Lab, review the record and add it to your project.
9. **Back up all sessions** regularly. Delete sessions you no longer need.

Ethics: record only conversations you are entitled to record, and follow your ethics approval for any personal data or third parties' words. A record documents what you added. It is not a complete or verified copy of the service's conversation. Say so in your methods; the record's notes and coverage already do.

## Instructors

- The Companion is a student's tool for documenting their own AI-assisted inquiry. It gives you no access to students' browsers or conversations, and it is not a monitoring tool.
- Ask students to choose *A teaching activity* and enter your activity identifier. They submit the downloaded record themselves, through Teaching Mode.
- In Teaching Mode, the imported record supports claim analysis, Independent Claim Defence questions grounded in it, and your feedback. It does not show who wrote a prompt. Prompt authorship is the student's declaration, and competence is shown in the baseline, the defence and the transfer exercise.
- Tell students which AI services they may use, and that their terms apply.

## Students

- Start a session with *A teaching activity*, the activity identifier from your activity package, and the identifier your instructor gave you.
- Add your prompts and the complete responses as you work. Remove anything you added by mistake.
- Before submitting: review, redact personal details, approve, and **download** the record. In Teaching Mode (Student view): My research interaction → Research interaction → *Import a Research Session Record file*. Then export your submission as your instructor asks.
- Nothing reaches your instructor unless you submit it.

## Troubleshooting

| Problem | What to do |
|---|---|
| The right-click item does not appear | Select text first. The item appears only for a selection. Check that the Companion is enabled at `chrome://extensions`. |
| "Selected text waiting" appears instead of adding | No session was recording. Start or resume a session, then choose *Add it to this session*. |
| "Already recorded as T00x" | The same text with the same role is already in the session. Nothing is wrong. |
| Recording shows "Paused" after reopening Chrome | After a browser restart recording pauses, and the interruption is recorded. Choose Resume. |
| The page address is missing for a turn | Pasted turns carry the address of the active tab only if Chrome lets the Companion see it. Name the source in a note or annotation. |
| Transfer: "The Research Companion did not answer" | Check that the Companion is enabled, that the session is approved, and that you chose Transfer less than ten minutes ago. Then choose Transfer again, or download the record and import the file. |
| Transfer opens the Lab but nothing happens | The Lab must be version 1.12.0 or later. Import the downloaded file instead. |
| "A newer version of the Research Companion" in the Lab | Update the Lab, or import into a Lab of the same or a newer version. |
| In a private window | The Companion does not run there, by design. |
