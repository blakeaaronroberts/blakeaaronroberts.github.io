---
id: skills/logic/truth-table
kind: skill
owner: builder-logic
covers:
  - tools/logic/truth-table/index.qmd
  - tools/logic/truth-table/src/index.js
  - tools/logic/truth-table/src/app.js
  - tools/logic/truth-table/src/table.css
  - tools/logic/truth-table/test/run.js
needs: [skills/logic/library, skills/shared/tool-interface, skills/checks]
verified: 229276cf
---

# Truth table

**What it is.** The truth table generator: expressions in, or rows entered by hand, one table, and for every output its minterms, maxterms and forms, with copy and export (Markdown, LaTeX, CSV, `function` file).

**Architecture.** `src/index.js` `meta` (reads and writes `function`; `cannotShow: too-many-inputs`) and `mount`; `src/app.js` the page; the model is `shared/src/logic/table.js`. `table.css` roles only.

**Rules and gotchas.**
- Text from the person typing goes in with `textContent`, never HTML.
- Input count is capped (`CAP` in `table.js`); over it the tool says so through `cannotShow`.
- Equal on the page and in the Workbench section: one module, two mounts.
- Student wording is plain and kind; never "simply", "obviously" or "trivially".

**Tests.** `quarto run tools/logic/truth-table/test/run.js`
