# Scholarly Prompt Lab — Research Companion

*The prompt as method.*

Open-source scholarly software (a Chrome extension, Manifest V3) for documenting AI-assisted inquiry and preserving its research provenance, for examination in Scholarly Prompt Lab. Researchers paste an entire conversation they copied, or choose a conversation file they saved, and import every turn with one confirmation; import conversations from an official ChatGPT or Claude export, or add individual turns. Nothing is captured automatically. It documents; the Lab examines. Free; local-first.

| Document | Contents |
|---|---|
| [STATUS.md](STATUS.md) | What is done, what is outstanding, decisions for the author |
| [REPAIR.md](REPAIR.md) | Missing messages and their restoration, provenance, navigation, material from elsewhere; the discontinued supplementary import |
| [PDF-IMPORT.md](PDF-IMPORT.md) | PDF conversation import: the genuine diagnosis, how it works, PDF.js security review, limits |
| [SHARED-LINKS.md](SHARED-LINKS.md) | Import from Shared Link: providers' permissions (none permits it), and the saved-file import implemented instead |
| [COMPATIBILITY.md](COMPATIBILITY.md) | AI services, their terms on automated extraction, and why capture is deliberate |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Components, data flow, versioning, storage |
| [PERMISSIONS.md](PERMISSIONS.md) | Each permission and its justification |
| [PRIVACY.md](PRIVACY.md) | Privacy policy |
| [THREAT-MODEL.md](THREAT-MODEL.md) | Privacy threats and mitigations |
| [DATA-SCHEMA.md](DATA-SCHEMA.md) | Session, transfer file, record and backup formats |
| [INTEGRATION.md](INTEGRATION.md) | Into Research Mode and Teaching Mode |
| [TESTING.md](TESTING.md) | Tests and results, and what was not tested |
| [ACCEPTANCE-TEST.md](ACCEPTANCE-TEST.md) | Windows acceptance test checklist |
| [GUIDES.md](GUIDES.md) | Installing on Windows (direct download of the test package); Import Entire Conversation; workflows with ChatGPT and Claude; guides for researchers, instructors and students; troubleshooting |
| [SUBMISSION-GUIDE.md](SUBMISSION-GUIDE.md) | Step-by-step Chrome Web Store submission |
| [HOSTING.md](HOSTING.md) | Why GitHub Pages is sufficient, and what it costs |
| [provider-requests/](provider-requests/README.md) | Draft requests to OpenAI and Anthropic (not sent) |
| [VALIDATION.md](VALIDATION.md) | Limits of capture, reproducibility, pilots and ethics review |
| [ANALYTICS.md](ANALYTICS.md) | Visit counts, opt-in feature counts, store statistics |
| [PUBLICATION-CHECKLIST.md](PUBLICATION-CHECKLIST.md) | Chrome Web Store requirements, listing text and privacy answers |
| [CHANGELOG.md](CHANGELOG.md) | Version history |

Store images: [store/](store/). Package: `node tools/package-extension.mjs --store`. Source: [`extension/`](../../extension/).
