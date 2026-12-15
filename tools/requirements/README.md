# Engineering Requirements tool

Page `index.qmd`; UI in `src/` (ER3). Model and trait checks live in `tools/logic/requirements/`.

- `src/exports.js` (pure, no DOM): `toMarkdown`, `toLatex` (longtable, customer as a spanning row), `toJson`, `fromJson`. Input: a v2 document. Output: a string. Grouped by customer requirement, ungrouped ERs last; flags are marked, never block. CSV is removed.
- `src/view.js`: the page on the shared shell (`formSpec`): Inputs pane (title, customers), work area (builder, checker, list), Results pane (requirements to fix). `createView(root, session, options)`.
- `src/export-provider.js`: the Export window's data target (Markdown, LaTeX, JSON). Input: the document. Output: three files.
- Tests: `quarto run tools/requirements/test/run.js`.
- `src/parts.js` (pure): ER parts (text, opener, action, object, measure, condition, time, environment, reference); `statementOf` derives the statement. `model.js`: many CR links (`customerIds`, `customerId` = first) and `approval {by, date}`; old files open unchanged. The Workbench tab and this page mount the same `src/index.js` (via `figure-editor/src/modules.js`): no second copy exists.
- Checker: `check(statement, { crCount })` returns `sections.site` (what the site checks) and `sections.student` (what you check).
