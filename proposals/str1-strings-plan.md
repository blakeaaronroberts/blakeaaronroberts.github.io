# STR1 plan: strings documents and /updatestrings
Status: plan only, 2026-12-13. Batch: `docs/batches/STR1.md`.
## Documents
- One per module: `strings/<module>.md`, top level. Quarto does not render or copy it.
- 17 documents: the 14 modules below plus doc-generator, requirements, number-systems.
- Runtime source stays `strings.js`. The document is Blake's editable copy.
- Format: title, a `##` heading per group, then one `### \`STEP.sum\`` heading per key with the text on the lines below.
- Key = export path (`S.undo`, `STEP.sum`). Never renamed for a wording change. Blake edits only the text lines.
- Slots are `{name}`. Function-valued strings become templates; plurals become `.one` and `.other`.
- Keys are generated from code. Blake does not add or delete keys; the script rejects that.
## Script: `scripts/strings.js`
- Reads only a manifest of module to `strings.js` paths, plus `strings/`.
- State: `strings/.state/<module>.json`, a hash per key of the text last in agreement. One file per module limits merge conflicts. No commit SHA: it breaks on rebases and uncommitted edits.
- Default run prints only changed keys, old and new text:
  - document differs from state: Blake's edit, to apply.
  - code differs from state: builder's change; `--write` refreshes the document.
  - both differ: conflict; print both and ask Blake.
- `--write`: builder adds or changes strings, then regenerates. Keeps Blake's pending edits.
- `--accept`: records state. Run only after edits are applied and tests pass.
## Skill: `/updatestrings` (Steward creates it under `.claude/skills/`)
Run script; edit the `strings.js` files; run the affected `test/run.js`; `--accept`; commit on a branch.
## Agreement test: `scripts/test/strings.test.js`, run in CI
- Key sets in code, document and state match.
- Code text matches state. So a builder cannot change a string and skip `--write`.
- A document-only edit passes: a pending edit never blocks a deploy.
- Left-out strings: in onboarded modules, fail on a literal assigned to `textContent`, `title`, `placeholder`, `label` or `aria-label` outside `strings.js`. Short allow list.
- Limit: this is a pattern check. Strings built another way can slip past it.
## Privacy
- Documents hold only on-screen text, already public in the repo and site. No notes, names or contacts.
- Script never reads `docs/`, inbox files or anything outside the manifest.
- Test fails on email or phone patterns in `strings/`, and if `strings/` enters `_quarto.yml` render or resources. `privacy-scan.js` covers it as tracked text.
## Modules without a `strings.js` (14)
Size is a grep for capitalised quoted literals in `src/`, `strings.js` excluded. It is an upper bound: it includes non-UI text.

| Module | Owner | Literals | Cost | Note |
|---|---|---|---|---|
| kmap, solver, truth-table | logic | 53, 92, 96 | S | |
| analyze | logic | 145 | M | |
| shared/src/logic | logic | part of 1505 | M | engine `model/` excluded |
| block, interface | editor | 98, 106 | S | partial `STRINGS` in `config.js` |
| fsm | editor | 220 | M | three partial tables |
| timing | editor | 286 | L | mostly `shell.js` |
| figure-editor (and Workbench) | editor | 232 | L | |
| schematic | editor | 853 | XL | two steps |
| shared editor and shell | editor | part of 1505 | L | some files have no owner; Steward assigns |
| simulator | sim | 140 | M | partial `STRINGS` |
| slides | slides | 74 | S | vendored Marp excluded |
## Steps (16)
| # | Owner | Paths | Work |
|---|---|---|---|
| 1 | site | `scripts/`, `.github/`, `strings/` | script, format, test, CI step |
| 2 | Steward | `.claude/skills/` | `/updatestrings` |
| 3 | logic | `tools/logic/number-systems` | pilot: onboard existing table |
| 4 | editor | `tools/doc-generator`, `tools/requirements` | onboard; convert function strings |
| 5 | logic | kmap, solver, truth-table | extract |
| 6 | logic | analyze | extract |
| 7 | logic | `tools/shared/src/logic` | extract |
| 8 | editor | block, interface | extract |
| 9 | editor | fsm | extract |
| 10 | editor | timing | extract |
| 11 | editor | figure-editor | extract |
| 12 | editor | schematic `app.js` | extract |
| 13 | editor | schematic, rest | extract |
| 14 | editor | shared editor and shell | extract |
| 15 | sim, slides | `tools/simulator`, `tools/slides` | extract; one dispatch each |
| 16 | Steward | cards, templates, `docs/STRINGS_TO_APPROVE.md` | retire approvals after step 4 |

- Extraction moves text unchanged; existing tests must pass. Unapproved strings enter the documents as written.
- After step 1, the manifest lists only onboarded modules, so steps land one at a time.
## Decisions for Blake (recommended default first)
1. Location: **`strings/` at top level**; or `docs/strings/` (Scribe's area).
2. Rollout: **steps 1-4 now, others when each module is next opened**; or all 16 now.
3. Who applies edits: **`/updatestrings` may edit any `strings.js`, whoever owns the module** (Steward adds the exception); or one owner builder per module.
4. Scope: **tools only**; or also toys and `assets/js` (toys builder, about 1 extra step). Page prose stays out either way.
5. Engine error messages (`shared/src/sv`, `model/`): **leave out for now**; or include.
