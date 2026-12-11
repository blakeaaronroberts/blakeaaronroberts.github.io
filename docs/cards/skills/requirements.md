---
id: skills/requirements
kind: skill
owner: builder-editor
status: draft
covers:
  - tools/requirements
needs: [skills/checks, skills/logic/requirements]
verified: 3f18cc8
---

# Engineering Requirements tool

**What it is.** The page and UI of the Engineering Requirement tool: draft, check, refine and export requirements. Model and trait checks are not here; they live in `tools/logic/requirements` (card `skills/logic/requirements`). Not a duplicate mount: a separate UI on that core.

**Architecture.** Tool interface 1: `src/index.js` (`meta.id` `requirements`, `reads`/`writes` empty; own JSON, version 1; `load`/`save`). `core.js` is the only import of the logic core. `state.js` session (draft, undo, autosave key `requirements/requirements`); `view.js` DOM; `rules.js` and `check.js` (trait rules, "spot the flaw" pairs from Blake's document, no scoring); `strings.js` UI text. `exports.js` pure: `toMarkdown`, `toLatex`, `toCsv`, `toJson`, `fromJson`; `exports-loader.js` loads it lazily and stubs missing functions. Page: `index.qmd`.

**Rules and gotchas.**
- `core.js` re-exports the core's `src/index.js`; the doc-generator reads the same core directly.
- Failing traits are marked in exports, never block.
- Strings and flaw pairs come from Blake's document and are unapproved: keep draft.

**Tests.** `quarto run tools/requirements/test/run.js` (exports, state).
