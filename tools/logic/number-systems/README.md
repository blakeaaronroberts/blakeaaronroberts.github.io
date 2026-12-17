# Number Systems (`tools/logic/number-systems`)

Worked, step-by-step number-system exercises: base conversion (2 to 16, with fractions), signed integers (unsigned, sign-magnitude, ones' and two's complement, up to 32 bits), add and subtract, BCD, fixed point (Qm.n), IEEE 754 floating point (half, single, double, custom widths) and Gray, excess-3 and offset-binary codes. Every number in a worked step comes from the arithmetic, never typed in, and every answer is checked by a second path. Page: `tools/logic/number-systems/` (`index.qmd`). Listed in the Tools menu.

It reads and writes no shared format. It shows no design.

## Position in the hierarchy

```mermaid
flowchart TD
  FE["figure-editor (Workbench) tab"] --> IDX
  PAGE["index.qmd"] --> IDX
  subgraph NS["tools/logic/number-systems/src"]
    IDX["index.js: meta, formats (none), mount"]
    APP["app.js: task tabs, panes"]
    PRM["params.js: readParams(URLSearchParams)"]
    NUM["numbers.js: encode, decode, convert (BigInt)"]
    REAL["real.js: fixedCompute, floatCompute"]
    STR["strings.js: STEP, UI, TEXT, ERRORS, samples"]
    WORKED["worked/ (no DOM): *Worked(input) -> steps"]
    VIEW["view/ (DOM): *View(shell, init) -> { groups, pane }"]
  end
  IDX -->|lazy| APP
  APP --> PRM & VIEW
  VIEW --> WORKED
  WORKED --> NUM & REAL & STR
  REAL --> SHARED["shared/logic: fixedpoint.js, ieee754.js, rounding.js, positional.js"]
  APP --> CH["shared/logic/chrome.js: mountLogicShell"]
  VIEW --> OUT["shared/logic/output.js: mountStepOutputActions"]
```

Layering rule: `worked/` and `numbers.js`/`real.js` have no DOM and are fully tested under Deno. `view/` turns steps into a virtual-node tree (`view/vnode.js`, `h`) and then DOM (`toDom`). Only `view/*View` functions and `app.js` touch the DOM. The pure arithmetic is in `tools/shared/src/logic/` (`positional.js`, `fixedpoint.js`, `ieee754.js`, `rounding.js`), shared with other tools.

## Public interface

```js
export const meta = {
  id: "number-systems", name: UI.name, interface: 1,
  reads: [], writes: [],
  options: ["params", "links", "chrome", "embedded", "storage"],
  cannotShow: [],
};
export const formats = { read(format) { requireFormat(meta, "load", format); }, write(format) { requireFormat(meta, "save", format); } };
const tool = await mount(element, { params });   // params: URLSearchParams; none by default
```

`load` and `save` always throw (no formats). No `change` events. No commands. No storage keys.

URL parameters (`src/params.js`, `readParams(q)` returns `{ task, legacy, codes, convert, add, bcd }`):

| Parameter | Meaning |
|---|---|
| `task` | `convert` (default), `signed`, `add`, `bcd`, `fixed`, `float`, `codes` |
| Convert: `n`, `from`, `to` | The number and bases 2 to 16 (defaults from 10, to 2) |
| Signed: `n`, `base`, `w`, `sys` | Old Integers addresses; any of them with no `task` opens Signed (`legacy: true`) |
| Add: `a`, `b`, `radix` (2 to 16, default 2), `w` (binary only), `op` (`add` or `sub`) | |
| BCD: `mode` (`encode`, `decode`, `add`), `a`, `b` | |
| Codes: `code` (`gray`, `ungray`, `xs3`, `unxs3`, `offset`, `unoffset`), `a`, `w` | |
| `mode=fixed`, `mode=ieee`, `mode=float` | Old addresses; open Fixed point or Floating point |

The object returned by `mount` has `app` with `setTask(task)`, `task()`, and the panes `convert`, `signed`, `add`, `bcd`, `codes` (each `{ groups, pane, draw, ... }`) for the page and tests.

### Worked-step contract

Every `worked/*.js` function returns `{ error }`, `{ empty }` or a result with `steps`, `answer` and `check`:

```js
convertWorked(text, from, to, maxFrac = DEFAULT_MAX_FRAC)   // worked/convert.js
signedWorked({ text, base, width, system = "twos", extend = null })
addWorked({ a, b, base, width, op = "add" })
bcdWorked({ mode = "encode", a, b } = {})
codesWorked({ mode = "gray", a = "", w } = {})
fixedWorked(input)    floatWorked(input)                    // via real.js fixedCompute / floatCompute
```

A step is `{ key, params, layout, rows, result }`: `key` names a string in `strings.js` (`STEP`), `params` fill its slots, `rows` are the working as data, `layout` is one of `expansion`, `ladder`, `multiply`, `groups`, `range`, `bits`, `sums`, `nibbles`, `bcdcols`, `fields`, `lines`. `view/steps.js` knows these layouts. A step with no rows shows only its label and result.

## Data flow

```mermaid
flowchart LR
  IN["typed text + base/width/system (inputs)"] --> W["worked/*Worked"]
  W -->|"steps, answer, check"| V["view/steps.js: stepsNode, answerNode"]
  V -->|"h() vnodes"| D["toDom"]
  D --> PANE["task pane"]
  W -.->|"cross-check"| N["numbers.js / shared logic arithmetic"]
  PANE --> EXP["mountStepOutputActions: copy / export steps"]
```

## Files

| File or folder | Role |
|---|---|
| `src/index.js` | `meta`, `formats`, `mount` |
| `src/app.js` | Task tabs, each task's toolbar groups and pane; Fixed and Floating build on first use |
| `src/params.js` | `TASKS`, `readParams` |
| `src/numbers.js`, `src/real.js` | Pure arithmetic and fixed/float compute (no DOM) |
| `src/strings.js`, `strings.md`, `strings.json`, `strings.state.json` | All text; edit `strings.md` (1100 lines) |
| `src/numbers.css` | Page CSS |
| `src/worked/` | [worked/README.md](src/worked/README.md) |
| `src/view/` | [view/README.md](src/view/README.md) |

## Tests

`quarto run tools/logic/number-systems/test/run.js` (12 files; largest suite in this folder). Per task: `convert`, `signed`, `add`, `bcd`, `codes`, `real` and `realsteps` (fixed, float), `steps` (step rendering), `numbers`, `formats`, `params`, `chrome` (shell wiring, embed cut-off). Tests compare worked results with `numbers.js` for every pattern. In CI.

## Extend

New task: add a `worked/<task>.js` returning the step contract, a `view/<task>.js` exporting `<task>View(shell, init)`, add the task name to `TASKS` and `TASK_NAMES`, build it in `app.js` `views`, add its URL parameters to `params.js`, strings to `strings.md`, and tests for both layers. A new step layout needs a branch in `view/steps.js` `stepBody`.
