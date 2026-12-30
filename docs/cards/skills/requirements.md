---
id: skills/requirements
kind: skill
owner: builder-editor
status: draft
covers:
  - tools/requirements
needs: [skills/checks, skills/logic/requirements]
verified: 229276cf
---

# Engineering Requirements tool

**What it is.** The page of the Engineering Requirements tool (v2 model): draft one requirement at a time with a sentence builder, check it live, export. The v1 model and trait checks are in `tools/logic/requirements` (card `skills/logic/requirements`).

**Architecture.** Tool interface 1: `src/index.js` (`meta.id` `requirements`, `reads`/`writes` empty; own JSON, version 2). `core.js` is the only import of the logic core. DOM-free: `model.js` (document, `PROPERTIES`: nine ISO/IEC/IEEE 29148:2018 rows), `migrate.js` (v1 or v2 in), `parts.js`, `units.js`, `check.js` with `rules.js`, `exports.js` (Markdown, LaTeX, JSON; no CSV). `state.js` session (undo, autosave key `<host prefix>requirements`). DOM: `view.js`, `parts-editor.js`. `export-provider.js` feeds the Export window.

**Rules and gotchas.**
- A failing property is marked in the checker and in exports; it never blocks.
- An ER may link to several CRs (`customerIds`); `customerId` stays the first, for older readers.
- Property names, rule wording and examples are unapproved: keep draft. No clause numbers until Blake confirms them on his copy of 29148.

**Tests.** `quarto run tools/requirements/test/run.js`.
