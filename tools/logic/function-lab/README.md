# Function Lab

One Boolean function, shown as a truth table, Karnaugh map, gate circuit and algebra steps.

- Run: `index.qmd` (site page). Tests: `quarto run tools/logic/function-lab/test/run.js`.
- In: expressions typed once, or a `function` or `circuit` file. URL: `?expr=`, `?view=`.
- Out: `function` files, and each view's own exports (truth table and map: Results pane and Export window).
- One view alone: `mountView("kmap", element)` from `src/index.js` (`truth-table`, `kmap`, `circuit`, `steps`).
