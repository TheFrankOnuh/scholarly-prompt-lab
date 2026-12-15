# Release reconciliation plan: GitHub, Zenodo and the deployed Lab

**Status:** a plan for the author's decision. Nothing here has been published. No tag, GitHub release or Zenodo record has been created or changed.
**Prepared:** 15 December 2026, on the branch `consolidation/audit`.

## 1. What exists now

Taken from the repository: git tags on GitHub, `CHANGELOG.md` and `release.js`.

| Version | In CHANGELOG | Git tag / GitHub release | Version DOI recorded in CHANGELOG | Deployed |
|---|---|---|---|---|
| 0.3.0 | yes | v0.3.0 | — | |
| 0.3.1 | yes | v0.3.1 | 10.5281/zenodo.24521712 | |
| 0.5.0 | yes | v0.5.0 | 10.5281/zenodo.24522303 | |
| 0.12.0 | yes | v0.12.0 | 10.5281/zenodo.24525460 | |
| 1.0.0 | yes | v1.0.0 | 10.5281/zenodo.24526790 | |
| 1.0.1 | yes | v1.0.1 | 10.5281/zenodo.24544927 | |
| 1.1.0, 1.2.1–1.2.4, 1.3.0, 1.3.1, 1.4.0, 1.4.1, 1.5.1, 1.6.0–1.8.0 | yes | **none** | none | |
| 1.2.0 | yes | v1.2.0 | 10.5281/zenodo.24569839 | |
| 1.5.0 | yes | v1.5.0 | 10.5281/zenodo.24575498 | |
| 1.9.0 | yes | v1.9.0 (`dc19672`) | 10.5281/zenodo.24592473 | |
| 1.9.1 | yes | **none** (`a662cf1`) | none | |
| 1.10.0 | yes | **none** (`fd935fe`) | none | |
| 1.10.1 | yes | **none** (`3653336`) | none | |
| 1.11.0 | yes | **none** (`841aef0`) | none | **yes**: GitHub Pages builds `main` at `841aef0` |
| 1.12.0 | (this branch, not merged) | — | — | no |

Concept DOI (always resolves to the latest Zenodo version): **10.5281/zenodo.24521711**.

## 2. Discrepancies

1. **The deployed Lab (1.11.0) is newer than the latest archived release (1.9.0).** A researcher who cites the concept DOI today reaches 1.9.0 on Zenodo, which has no Teaching Mode and no 1.10.x changes, while the website runs 1.11.0. A methods report made with 1.11.0 names version 1.11.0, but no archived copy of that version exists.
2. **Versions 1.9.1, 1.10.0, 1.10.1 and 1.11.0 have no tag, release or DOI.** Several earlier versions (1.1.0, 1.2.1–1.2.4, 1.3.0, 1.3.1, 1.4.0, 1.4.1, 1.5.1, 1.6.0–1.8.0) were also never archived. That was the earlier practice: archive the main steps, not every version.
3. **`.zenodo.json` named protocol version 0.1**, while the protocol is version 0.2 (`protocol.js`, `PROTOCOL_VERSION = "0.2"`, and `docs/research-session-protocol.md`). It is corrected on this branch. The correction reaches Zenodo only with the next archived release.
4. **`.zenodo.json` did not mention Teaching Mode** and did not say that the CONTEXT framework is proposed in the Lab. Both are corrected on this branch, with the same limitation.
5. **Not verified: the Zenodo records themselves.** zenodo.org refused automated requests from this environment (HTTP 403, "unusual traffic"). The DOIs above come from the CHANGELOG. Please confirm in Zenodo that each record exists, lists the right version, and that the GitHub–Zenodo integration is still switched on for this repository.

## 3. Options

**A. One consolidated archived release (recommended).** When the consolidation is approved and merged, publish **1.12.0** as a GitHub release. If the GitHub–Zenodo integration is on, Zenodo archives it, gives it a version DOI under the concept DOI, and reads the corrected `.zenodo.json`. Its release notes summarise 1.9.1 to 1.12.0. Earlier untagged versions stay as they are, described in the CHANGELOG.
- Advantages: one action. The archive catches up with the website. Citation of 1.12.0 is exact.
- Limitation: 1.10.x and 1.11.0 remain without their own DOI. Anyone who used 1.11.0 should cite 1.12.0, or the concept DOI with the version number and date, and say so.

**B. Archive 1.11.0 as well, retrospectively.** Tag `841aef0` as `v1.11.0` and publish a GitHub release for it before 1.12.0. Zenodo would archive it with a version DOI. Note that the `.zenodo.json` in that commit still says protocol version 0.1. Zenodo uses the file of the tagged commit, so that description would need correcting by hand in Zenodo after archiving.
- Advantage: work done with 1.11.0, including Teaching Mode, has an exact archived citation.
- Limitation: a second record whose description needs a manual edit.

**C. Tag only (no releases) for 1.9.1–1.11.0.** Lightweight tags give exact source references on GitHub without Zenodo records. Useful for reproducibility and cheap. It does not give DOIs.

Recommended: **C for 1.9.1, 1.10.0 and 1.10.1, B for 1.11.0 if Teaching Mode has already been used or presented with 1.11.0, then A for 1.12.0.**

## 4. Steps, once approved (none taken)

1. Confirm the Zenodo records and the integration (section 2, point 5).
2. Decide B (yes or no) and C.
3. Merge `consolidation/audit` into `main` with the author's approval. This deploys 1.12.0 to GitHub Pages.
4. Create the tags and releases decided in step 2, newest last, so that the concept DOI ends on 1.12.0.
5. Record each new version DOI in `release.js` (`versionDoi`), `CITATION.cff`, `codemeta.json`, `README.md` and the CHANGELOG with `tools/set-version.mjs`, and commit ("Record the Zenodo DOI of version 1.12.0"), as was done for 1.9.0.
6. Check that the in-app citation shows the version DOI.

## 5. Version-specific citation inside the Lab

- The Lab already prints its version in the footer and in every report and export. `release.js` carries `versionDoi`, which is empty until a version is archived.
- Until a version DOI exists, cite as: Onuh, F. (2026). *Scholarly Prompt Lab* (Version 1.12.0) [Computer software]. https://doi.org/10.5281/zenodo.24521711. Add the date of use, because the concept DOI resolves to the latest archived version, which may differ from the version used.
