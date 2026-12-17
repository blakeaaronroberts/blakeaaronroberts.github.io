# `view/` (Number Systems)

The DOM side of each task. A view builds the task's toolbar groups and its pane, reads the inputs, calls the matching `worked/` function, and draws the result. Steps become a virtual-node tree first (`vnode.js`), then DOM.

| File | Exports | Role |
|---|---|---|
| `convert.js` | `convertView(shell, { n, from, to })`, `sourceText` | Convert task |
| `signed.js` | `signedView(shell, init)`, `signedInit` | Signed task |
| `add.js` | `addView(shell, init)`, `addInit` | Add and subtract task |
| `bcd.js` | `bcdView(shell, init)`, `bcdInit` | BCD task |
| `codes.js` | `codesView(shell, init)` | Gray, excess-3, offset codes |
| `real.js` | `realView(kind, shell, params)` | Fixed point (`kind` fixed) and Floating point (`kind` float) |
| `reference.js` | `referenceNode`, `digitsTable`, `rangesTable`, `sameBitsTable` | Static reference tables |
| `steps.js` | `stepsNode(steps, shown)`, `stepItem`, `stepBody`, `answerNode`, `signedAnswerNode`, `addAnswerNode`, `drawRepeat` | Draws every step layout and answer strip |
| `vnode.js` | `h(tag, attrs, ...kids)`, `toHtml`, `toDom(n, doc)`, `textOf` | Virtual nodes. `toHtml` and `textOf` run under Deno, so tests need no DOM |

## Contract

```js
// each *View(shell, init)
const { groups, pane, draw, ...controls } = convertView(shell, { n, from, to });
// shell = { ...mountLogicShell result, group: shell.inputGroup }   (built in ../app.js)
// groups: toolbar/Inputs-pane groups the task owns (app.js hides them when another task shows)
// pane:   the task's results element
```

`realView` is built the first time its task is chosen. Typed text is always inserted as text, never as HTML. A "digit or term a step names" gets class `ns-hit` (accent, bold, underline), so colour is never the only cue; repeating fraction digits are marked with an overline.

## Imports

`../worked/*`, `../numbers.js`, `../real.js`, `../strings.js`, and `tools/shared/src/logic/` (`ui.js` `el`, `output.js` `mountStepOutputActions`, `positional.js`, `rounding.js`, `fixedpoint.js`, `ieee754.js`).

## Tests

`../../test/steps.test.js` (rendering through `toHtml`), `chrome.test.js` (mounting, panes, labels). `quarto run tools/logic/number-systems/test/run.js`.

## Extend

A new layout: add the layout name to the comment table at the top of `steps.js`, a branch in `stepBody`, a `numbers.css` rule, and a case in `steps.test.js`. A new task view follows the `*View(shell, init)` shape above and must be registered in `../app.js`.
