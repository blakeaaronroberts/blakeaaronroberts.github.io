# Logic tools: shared modules

Draft stub. Modules in `src/` that more than one logic page can use.

| Module | What it holds |
|---|---|
| `ui.js` | Page helpers and the MathJax loader |
| `handoff.js` | Sending a function from one tool to another |
| `rounding.js` | Exact rounding of integer ratios and exact decimal text |
| `fixedpoint.js` | Qm.n encode, decode, add, subtract, multiply (the sign bit of a signed format is counted in m) |
| `ieee754.js` | Half, single and double: encode, decode, add, subtract, multiply, with flags |
| `termforms.js` | Minterms, maxterms, canonical and minimal forms (from `../analyze/src/forms.js`) and their exports |

Tests: `quarto run tools/logic/common/test/run.js`
