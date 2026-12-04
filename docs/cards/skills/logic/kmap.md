---
id: skills/logic/kmap
kind: skill
owner: builder-logic
covers:
  - tools/logic/kmap/index.qmd
  - tools/logic/kmap/src/index.js
  - tools/logic/kmap/src/kmap.js
  - tools/logic/kmap/src/app.js
  - tools/logic/kmap/src/kmap.css
  - tools/logic/kmap/test/run.js
needs: [skills/logic/library, skills/shared/tool-interface, skills/checks]
verified: fa696c6
---

# K-map

**What it is.** The Karnaugh map for 2 to 4 variables (1 also works): groups, minimal covers, don't cares, with the steps a student would write. Reads and writes `function`.

**Architecture.** `src/kmap.js` core, no DOM: groups and covers come from the pinned library (`kmap.mjs`, `qm.mjs`); the file adds which sides of a wrapped group are open and which X cells a cover uses, and checks every cover against the table. `app.js` the page, `index.js` `meta` and `mount`.

**Rules and gotchas.**
- No new minimiser. A 5 or 6 variable map needs circuit-model to add the layout first.
- Colour is never the only carrier of a group.
- The Workbench's K-map figure is `shared/src/logic/figures.js`.

**Tests.** `quarto run tools/logic/kmap/test/run.js` (`kmap.test.js`, `steps.test.js`)
