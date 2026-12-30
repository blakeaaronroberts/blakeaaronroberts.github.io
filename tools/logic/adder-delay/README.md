# Adder delay and critical path (`tools/logic/adder-delay`)

Two calculators on one page. The first compares the delay of ripple-carry, block-lookahead and prefix adders of N bits, with a sweep over widths. The second finds the longest and shortest path through a small gate network. Page: `index.qmd`. It reads and writes no format.

## Structure

```mermaid
flowchart LR
  PAGE["index.qmd"] --> APP["src/app.js: page"]
  HOST["a host, through src/index.js"] -->|"lazy import"| APP
  APP --> CALC["src/calc.js: pure maths"]
  APP --> STR["src/strings.js"]
  APP --> SH["shared/src/logic: page shell"]
```

| File | Role |
|---|---|
| `src/index.js` | `meta`, `formats`, `mount` (interface 1, [../README.md](../README.md)) |
| `src/app.js` | The page |
| `src/calc.js` | `compareAdders`, `sweep`, `readNumbers`, `criticalPath`. No DOM |
| `src/strings.js` | All text (unapproved, STR1; there is no `strings.md` yet) |

## Formulas

All delays are in one unit; the page says ps. N is the width, k the block size.

| Adder | Delay |
|---|---|
| Ripple carry | N t<sub>FA</sub> |
| Block lookahead | t<sub>pg</sub> + t<sub>pg,block</sub> + (⌈N/k⌉ - 1) t<sub>AO</sub> + k t<sub>FA</sub> |
| Prefix | t<sub>pg</sub> + ⌈log<sub>2</sub> N⌉ t<sub>prefix</sub> + t<sub>XOR</sub> |

## Gate network text

One gate per line: `name delay: input input ...`. A name that is not a gate is a primary input and arrives at time 0. Lines that start with `#` are comments. The output is the gate with the latest arrival, the first one on a tie.

```text
n1 20: A B
n2 30: n1 C
Y  15: n2 A
```

`criticalPath(text)` returns `{ nodes, inputs, output, longest, shortest, path }`, `{ empty: true }`, or `{ error, line? }` with `badLine`, `badDelay`, `duplicate`, `noInputs` or `cycle`.

## Tests

`quarto run tools/logic/adder-delay/test/run.js`: `calc.test.js` (formulas, input errors, paths) and `chrome.test.js` (shell wiring). In CI.
