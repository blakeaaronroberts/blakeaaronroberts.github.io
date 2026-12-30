# Setup and hold timing (`tools/logic/setup-hold`)

Checks one path from a launching flip-flop to a capturing flip-flop: setup slack, hold slack, least clock period and highest clock rate. It shows the sums and a timing figure. Page: `index.qmd`. It reads and writes no format.

## Structure

```mermaid
flowchart LR
  PAGE["index.qmd"] --> APP["src/app.js: page"]
  HOST["a host, through src/index.js"] -->|"lazy import"| APP
  APP --> CALC["src/calc.js: timing, readNumbers, timingFigure"]
  APP --> STR["src/strings.js"]
  APP --> SH["shared/src/logic: page shell"]
```

| File | Role |
|---|---|
| `src/index.js` | `meta`, `formats`, `mount` (interface 1, [../README.md](../README.md)) |
| `src/app.js` | The page |
| `src/calc.js` | `timing`, `readNumbers`, `timingFigure`. No DOM. The figure is an SVG string that uses `var(--fig-*)` tokens only |
| `src/strings.js` | All text (unapproved, STR1; there is no `strings.md` yet) |

## Sums, as the code has them

| Quantity | Sum |
|---|---|
| Setup needs (least period) | t<sub>pcq</sub> + t<sub>pd</sub> + t<sub>setup</sub> + t<sub>skew</sub> |
| Setup slack | T<sub>c</sub> - setup needs |
| Hold slack | t<sub>ccq</sub> + t<sub>cd</sub> - t<sub>hold</sub> - t<sub>skew</sub> |
| Highest clock rate | 1 / setup needs |

t<sub>pcq</sub> and t<sub>ccq</sub> are the longest and shortest clock-to-Q delays; t<sub>pd</sub> and t<sub>cd</sub> are the longest and shortest logic delays. All times are in one unit; the page says ps.

**Open question: the sign of skew.** The setup sum counts skew against the path, which is the worst-case reading (skew as an uncertainty of unknown sign). The page and the figure define it as signed: positive when the capturing clock is late. With that definition a late capturing clock gives setup more time, and the sum should subtract it. See [the site review](../../../docs/SITE_REVIEW_2026-12-29.md).

## Input rules

`readNumbers` returns `{ error, field }` for an empty or non-numeric field, a negative time (skew may be negative), a period of zero, or a shortest delay above its longest.

## Tests

`quarto run tools/logic/setup-hold/test/run.js`: `calc.test.js` (sums, input errors, figure tokens) and `chrome.test.js` (shell wiring). In CI.
