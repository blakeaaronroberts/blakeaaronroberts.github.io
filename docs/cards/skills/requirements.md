---
id: skills/requirements
kind: skill
owner: builder-editor
status: draft
covers:
  - tools/requirements
needs: [skills/checks, skills/logic/requirements]
verified: 894a480
---

# Engineering Requirements tool

**What it is.** The page and UI of the Engineering Requirement tool (ER6, v2 model): draft one requirement at a time with a sentence builder, check it with a live checker, and export. Model and trait checks are not here; they live in `tools/logic/requirements` (card `skills/logic/requirements`). Not a duplicate mount: a separate UI on that core.

**Architecture.** Tool interface 1: `src/index.js` (`meta.id` `requirements`, `reads`/`writes` empty; own JSON, document version 2; `load`/`save`). `core.js` is the only import of the logic core. `model.js` (DOM-free) holds the v2 document, `VERSION` 2, and `PROPERTIES`: nine ISO/IEC/IEEE 29148:2018 rows (Necessary, Appropriate, Unambiguous, Complete, Singular, Feasible, Verifiable, Correct, Conforming); IEEE Std 1233-1998 is cited as predecessor only. `migrate.js` reads v1 or v2 JSON and migrates v1 through the core's `migrateToV2`. `state.js` session (draft, undo, autosave; storage name `requirements`, key = the host's storage prefix plus `requirements`). `view.js` DOM: customer box, opener and slots, editable sentence, live checker (`check.js`, `rules.js`), collapsed `<details>`, grouped list. `strings.js` UI text. `exports.js` pure: `toMarkdown`, `toLatex`, `toJson`, `fromJson`; no CSV. `exports-loader.js` lazy-loads it. Page: `index.qmd`.

**Rules and gotchas.**
- `core.js` re-exports the core's `src/index.js`; the doc-generator reads the same core directly.
- `flaws.js` is deleted (ER6). The checker's rules (`rules.js`) follow 29148 property ids and the old "spot the flaw" pairs as examples only; they are unapproved wording.
- Failing properties are marked in exports and in the checker, never block.
- The Export menu has no entries for this tool: `view.js` mounts Copy with TeX and MD only (`exports: []`). No SVG, PNG or ZIP.
- Property names and examples are unapproved until Blake confirms them: keep draft. No clause numbers until Blake confirms them on the OSU copy of 29148.

**Tests.** `quarto run tools/requirements/test/run.js` (exports, state, check, migrate, view; `view.test.js` asserts `flaws.js` is gone).
