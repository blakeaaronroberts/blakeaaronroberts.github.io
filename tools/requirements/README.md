# Engineering Requirements tool

Page `index.qmd`; UI in `src/` (ER3). Model and trait checks live in `tools/logic/requirements/`.

- `src/exports.js` (pure, no DOM): `toMarkdown`, `toLatex`, `toCsv`, `toJson`, `fromJson`. Input: a requirements document. Output: a string. Failing traits are marked, never block.
- Tests: `quarto run tools/requirements/test/run.js`.
