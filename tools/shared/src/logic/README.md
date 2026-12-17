# tools/shared/src/logic

What more than one logic tool uses, moved here from `tools/logic/common/`, `tools/logic/analyze/` and `tools/logic/truth-table/` (W2) so that no logic module imports another's files. No DOM except where a row says so.

Parent: [tools/shared/src](../README.md). Child: [model/](model/README.md) (the pinned circuit-model copy). Consumers: the truth table, K-map, Boolean solver, circuit analyzer, number systems, Function Lab, and the Workbench.

## Position

```mermaid
flowchart TD
  subgraph tools["tools/logic/*"]
    TT[truth-table]
    KM[kmap]
    SOL[solver]
    AN[analyze]
    NS[number-systems]
    FL[function-lab]
  end
  subgraph here["shared/src/logic"]
    TABLE[table.js]
    FORMS[forms.js]
    EXPORT[export.js]
    TERMS[termforms.js]
    KMAP[kmapmap.js, kmaplatex.js]
    STEPS[steps.js, stepsview.js]
    FSM[machine.js, fsmdiagram.js, fsmview.js]
    NUM["positional, rounding, fixedpoint, ieee754"]
    PAGE["chrome.js, ui.js, output.js, blocks.js"]
    BUILD["build.js, array.js, handoff.js, functions.js"]
    MODEL["model/ (pinned)"]
  end
  tools --> here
  TABLE & FORMS & KMAP & STEPS & FSM & BUILD & TERMS --> MODEL
  EXPORT --> FORMS
  TERMS --> FORMS & EXPORT
  PAGE --> OA["../output-actions.js"]
```

## Files

| File | What it holds | DOM |
|---|---|---|
| `table.js` | The truth-table model: expressions or rows in (`{ variables, outputs: [{ name, table, expression? }] }`), function files out, Markdown, LaTeX and CSV tables | no |
| `forms.js` | One output's minterms, maxterms, canonical and minimal SOP and POS. Minimisation is the model's Quine-McCluskey then Petrick; every form shown is checked against the table | no |
| `termforms.js` | Minterms, maxterms, canonical and minimal forms and their exports (glue over `forms.js`) | no |
| `export.js` | Function files, LaTeX equations, Verilog `assign`, circuit files and tables, as text | no |
| `functions.js` | The `function` format as text: one `function/0.1` object or a JSON array (`functionsOf`) | no |
| `handoff.js` | A function as an expression and as a circuit (`circuitFor`) | no |
| `build.js` | Functions into one circuit (the Workbench's "Build circuit from function"): each output's smallest SOP (AND-OR or NAND-NAND) or POS, drawn as a logic array; several outputs share inputs and inverters | no |
| `array.js` | The logic-array drawing of a two-level function | no |
| `kmapmap.js` | K-map core: groups and minimal covers come from the model; adds open sides of wrapped groups and the X cells a cover uses; every cover is checked against the table | no |
| `kmaplatex.js` | K-map LaTeX (standalone TikZ: blank, filled, with groups, final answer) | no |
| `steps.js`, `stepsview.js` | The path from canonical to minimal form as data, and its drawing (text goes in with `textContent`) | view only |
| `machine.js` | A clocked circuit read as a state machine: refusal text, state table, equations, verdict sentences, downloads. Derivation is the model's `circuitToFsm` | no |
| `fsmdiagram.js`, `fsmview.js` | Layout of a state diagram from an `fsm/0.1` object (states on a circle in breadth-first order from the start state), and its SVG using figure roles only | no |
| `figures.js` | The truth table and K-map as figure SVG text, for exports and slides; glyphs come from a caller-supplied `glyph(tex)` | no |
| `positional.js` | Positional numerals in base 2 to 16, exact (BigInt ratios) | no |
| `rounding.js` | Exact rounding of integer ratios (`MODES`: nearest-even, nearest-away, toward-zero, up, down) and exact decimal text | no |
| `fixedpoint.js` | Qm.n encode, decode, add, subtract, multiply; the sign bit of a signed format is counted in m | no |
| `ieee754.js` | binary16, binary32, binary64: encode, decode, add, subtract, multiply, with rounding and the five exception flags | no |
| `wrap.js` | A long expression as TeX pieces so a line can wrap between terms | no |
| `blocks.js` | Reads a drawn logic output into blocks (headings, paragraphs, lists, tables) and writes LaTeX, Markdown or SVG (`blocksOf`, `blocksLatex`, `blocksMarkdown`, `blocksSvg`, `escapeLatex`) | reads DOM |
| `output.js` | The current logic result in four formats for `mountOutputActions` | yes |
| `chrome.js` | The logic tools' page: with `chrome: true`, the shared shell's Tier B chrome (`../editor/shell/form.js`): toolbar, Inputs and Results panes, status line, Keys and Export; without it, `mountShell`'s plain toolbar. No Undo or Redo | yes |
| `chrome-check.js` | `checkChrome(root, assert, opts)`: the assertions every logic page's chrome test makes (test helper) | test |
| `ui.js` | Small page helpers and the one MathJax loader the logic tools use; person-typed text goes in with `textContent` | yes |

## Interface notes

- Function format: `function/0.1` (schema in `model/schema/function.schema.json`). A list of them is one per output, sharing inputs.
- `table.js` state:

```js
{ variables: ["A", "B"], outputs: [{ name: "F", table: "0110", expression: "A ^ B" }] }
```

- Numbers are BigInt patterns; nothing passes through a JavaScript number except `value` in `ieee754.js`.
- Figures take their colours from roles (`--fig-*`); `fsmview.js` draws the start state as a double circle so the start is shape, not colour.

## Tests

`tools/shared/test/logic/`: `array`, `blocks`, `fixedpoint`, `handoff`, `ieee754`, `output`, `positional`, `rounding`, `termforms`. Run `quarto run tools/shared/test/run.js`. Tool-level tests live in each `tools/logic/*/test/`.

## How to extend

Put anything two logic tools need here, not in either tool. Reshape the model's output; do not add a second minimiser. A new exporter returns text and is tested without a DOM.
