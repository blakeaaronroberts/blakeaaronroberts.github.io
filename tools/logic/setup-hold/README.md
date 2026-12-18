# Setup and hold timing (`tools/logic/setup-hold`)

Checks a flip-flop to flip-flop path: setup and hold slack, least clock period, highest clock rate, with the sums shown and a timing figure (SVG, `var(--fig-*)` tokens only). Page: `index.qmd`. Reads and writes no format.

- `src/calc.js`: `timing`, `readNumbers`, `timingFigure` (no DOM). `src/strings.js`: all text (unapproved, STR1). `src/app.js`: page. `src/index.js`: `meta`, `formats`, `mount`.
- Tests: `quarto run tools/logic/setup-hold/test/run.js`.
