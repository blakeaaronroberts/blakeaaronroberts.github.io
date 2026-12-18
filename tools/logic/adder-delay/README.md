# Adder delay and critical path (`tools/logic/adder-delay`)

Compares ripple-carry, block-lookahead and prefix adder delays for N bits (with a sweep over widths), and finds the longest and shortest path through a small gate network (`name delay: inputs`, one per line). Page: `index.qmd`. Reads and writes no format.

- `src/calc.js`: pure maths, no DOM. `src/strings.js`: all text (unapproved, STR1). `src/app.js`: page. `src/index.js`: `meta`, `formats`, `mount`.
- Tests: `quarto run tools/logic/adder-delay/test/run.js`.
