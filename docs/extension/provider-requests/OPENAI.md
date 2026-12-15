**To:** OpenAI (see README.md for the channel)
**Subject:** Request for clarification and permission: user-authorised, browser-based documentation of a user's own ChatGPT conversations for scholarly research

Dear OpenAI team,

I am writing on behalf of Scholarly Prompt Lab, free and open-source research software (MIT licence) for the humanities and social sciences: https://thefrankonuh.github.io/scholarly-prompt-lab/ (source: https://github.com/TheFrankOnuh/scholarly-prompt-lab). Scholarly Prompt Lab helps researchers design, document and examine how knowledge claims develop through human–AI interaction, so that AI-assisted inquiry can be reported with the provenance scholarly methods require. Its archived releases carry a DOI (10.5281/zenodo.24521711).

We have prepared a companion browser extension, the SPL Research Companion. To comply with OpenAI's Terms of Use (effective 1 January 2026), under which users may not "Automatically or programmatically extract data or Output", the extension currently reads no chatgpt.com page. Researchers add each prompt and response themselves (by selecting, pasting or using ChatGPT's own copy button), or import conversations they choose from ChatGPT's official data export.

We would be grateful for written clarification on one question, and, if needed, permission:

**Would the following be permitted?** After a signed-in user explicitly opens a documentation session for one conversation, and each time they click a "capture this conversation" button, the extension reads that conversation as it is displayed in the user's own browser tab. That is the user's Input and the Output shown to them, which the Terms say the user owns. It stores the conversation only on the user's device, for the user's own research records.

The safeguards we would apply:
- **No autonomous access.** Nothing is read without the user's explicit action in that tab. No background or scheduled access, no access to other users' content, no use of private or undocumented APIs, no circumvention of rate limits or protective measures, and no bulk extraction.
- **Local only.** No server, account or analytics. Records leave the device only when the user exports a file or transfers an approved record to Scholarly Prompt Lab, which also runs locally in the browser.
- **No competing models, training or resale.** The content is never used to develop models, is never sold, and is never shared with third parties.
- **Transparency.** Consent before first use, a visible indicator, review and redaction before export, and documented provenance in every record. A record never presents Output as human-generated, and never claims a model unless the user or an official export states it.
- **Minimal permissions.** Access would be requested for chatgpt.com only, as an optional permission the user grants; private windows are excluded.
- **Not a monitoring tool.** Students document their own work; instructors receive nothing unless the student submits it.

If such a capture is not permitted, we will keep the current design: selection, pasting and the official export. We would also welcome guidance on any officially supported way for a user to export a single conversation with its timestamps and model information.

Thank you for considering this request. I would be glad to provide the source code, a demonstration or further detail.

With best regards,

[Name]
[Title and affiliation]
Scholarly Prompt Lab
[Email address]
[Date]
