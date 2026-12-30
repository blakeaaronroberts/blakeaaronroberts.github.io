# Boolean Solver (`tools/logic/solver`)

Step-by-step algebra on a Boolean expression. Goals: minimal sum of products, minimal product of sums, NAND-only, NOR-only, or prove two expressions equal. A "your turn" mode lets the student choose each law. Every line is checked against the truth table of the original before it is shown; a line whose table differs is never returned. Page: `tools/logic/solver/` (`index.qmd`). Listed in the Tools menu.

## Position in the hierarchy

```mermaid
flowchart TD
  FE["figure-editor (Workbench)"] --> IDX
  FL["function-lab: steps view"] --> IDX
  subgraph SOL["tools/logic/solver/src"]
    IDX["index.js: meta, formats, mount"]
    APP["app.js: page"]
    CORE["solver.js: solve, prove, checkLines, checkChoice"]
    SHORT["shortest.js: shortestRoute"]
    MD["markdown.js: stepsMarkdown, latexText"]
    STR["strings.js: GOALS, S"]
  end
  IDX -->|lazy| APP
  APP --> CORE & MD
  CORE --> SHORT
  CORE --> MODEL["shared/logic/model/logic<br/>simplify, RULES, minimize, truthTable"]
  IDX --> HO["shared/logic/handoff.js<br/>expressionOfFunction"]
```

## Public interface

```js
export const meta = {
  id: "solver", name: S.name, interface: 1,
  reads: ["function"], writes: [],
  options: ["initial", "params", "schemaUrl", "features", "links", "chrome", "embedded", "storage"],
  cannotShow: ["too-many-inputs"],
};
```

- `load("function", text)`: takes the first output of an array. Sets the first expression to `name = <expression>` with goal `sop`. The expression is the function's own, else its smallest sum of products (`expressionOfFunction`); throws `S.noFormHere` if there is none. More than `CAP` (8) inputs: `cannotShow("too-many-inputs")`. The function is checked with the model's `checkFunction` against the schema (`schemaUrl`).
- `save(...)`: always throws (`writes` is empty).
- Events: `change` fires only when the feature `solver.input` is given: typing expressions (one per line, or separated by `;`) is a change in format `function`; invalid text changes nothing. With `solver.input`, `load` fills the box with every output, one per line.
- `tool.names({ id: { text, tex } })`: display names for variables.
- `params`: `?expr=`, `?expr2=` (second expression), `?goal=sop|pos|nand|nor|prove`, `?turn=1` (your-turn mode).
- `features`: module `solver`; names `expression`, `files`, `samples`, `goal`, `turn`, `export`.

Core (`src/solver.js`, no DOM):

```js
export function solve(text, goal = "sop")        // { lines, name, ... } or { error }
export function prove(textA, textB)              // two expressions equal? lines for each, or { error }
export function checkLines(lines, table, vars)   // every line against the original truth table
export function checkChoice(lines, index, choice) // your-turn: is this law applicable here?
export const outputNameOf = (text) => /^\s*([A-Za-z][A-Za-z0-9_]*)\s*=(?!=)/.exec(String(text))?.[1] ?? "F";
```

`src/markdown.js` turns lines into `$...$` Markdown, LaTeX `aligned` blocks and plain text (`stepsMarkdown`, `latexText`, `plainText`, `reductionsMarkdown`, `lawTex`).

## Data flow

```mermaid
flowchart LR
  TXT["expression text"] --> P["parse (model)"]
  P --> S["simplify: library lines, one named law each"]
  S --> G["goal-specific lines + De Morgan steps (solver.js, shortest.js)"]
  G --> V{"checkLines against truth table"}
  V -->|ok| UI["lines, changed part highlighted"]
  V -->|differs| ERR["error, no lines"]
  UI --> EXP["Markdown / LaTeX / text export"]
```

## Files

| File | Role |
|---|---|
| `src/index.js`, `src/app.js` | Mount interface and page |
| `src/solver.js`, `src/shortest.js`, `src/markdown.js` | Core (no DOM) |
| `src/strings.js`, `strings.md`, `strings.json`, `strings.state.json` | Strings (edit `strings.md`) |
| `src/solver.css` | Page CSS |

## Tests

`quarto run tools/logic/solver/test/run.js`: `solver.test.js`, `bug5.test.js`, `bug14.test.js`, `bug49.test.js` (regressions), `input.test.js` (`solver.input`), `markdown.test.js`, `handoff.test.js`, `chrome.test.js`. In CI.

## Extend

New goal: add it to `GOALS` in `strings.md`/`strings.js`, handle it in `solveTree` in `solver.js`, and keep the truth-table check on every produced line. New law names come from the pinned model's `RULES`; add a TeX entry in `markdown.js` `lawTex`.
