# Engineering Requirements tool

Page `index.qmd`; UI in `src/` (ER3). Model and trait checks live in `tools/logic/requirements/`.

- `src/exports.js` (pure, no DOM): `toMarkdown`, `toLatex` (longtable, customer as a spanning row), `toJson`, `fromJson`. Input: a v2 document. Output: a string. Grouped by customer requirement, ungrouped ERs last; flags are marked, never block. CSV is removed.
- `src/view.js`: one-page UI (customer box, opener and slots, editable sentence, live checker, collapsed `<details>`, grouped list). `createView(root, session, { actions })`.
- Tests: `quarto run tools/requirements/test/run.js`.
