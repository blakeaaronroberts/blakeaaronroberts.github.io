# `worked/` (Number Systems)

The working for each task as data. No DOM, no storage. Each file exports one function that takes the user's input and returns the steps, the answer and an independent check. Rendering is in [../view/](../view/README.md).

| File | Function | Task | Result extras |
|---|---|---|---|
| `convert.js` | `convertWorked(text, from, to, maxFrac)` | Convert (bases 2 to 16, fractions, repeats) | `answer { numeral, text, overline }`, `neg`. Powers-of-2 bases use bit groups; otherwise place values then a division ladder and a multiplication ladder |
| `signed.js` | `signedWorked({ text, base, width, system, extend })` | Signed integers | `mode` `encode` (decimal in) or `decode` (pattern in), `n`, `source`. Also `grp`, `weighed` |
| `add.js` | `addWorked({ a, b, base, width, op })` | Add and subtract | Column carries; overflow |
| `bcd.js` | `bcdWorked({ mode, a, b })` | BCD | `encode { bcd, plain }`, `decode { value }`, `add { sum, bcd }` (correction by 0110) |
| `codes.js` | `codesWorked({ mode, a, w })`, `CODE_MODES` | Gray, excess-3, offset binary | |
| `fixed.js` | `fixedWorked(input)` | Fixed point Qm.n | Uses `fixedCompute` from `../real.js` |
| `float.js` | `floatWorked(input)`, `readBack(fmt, bits)` | IEEE 754 | Uses `floatCompute` from `../real.js`; flags `invalid`, `overflow`, `underflow`, `inexact` |

## Contract

```js
// every function
const r = xxxWorked(input);
// r is one of
{ error: "message" }                                  // text from strings.js ERRORS, filled with fill()
{ empty: true }                                       // nothing typed
{ steps: [Step], answer: {...}, check: {...}, ... }
// Step
{ key, params, layout, rows, result }
```

- `key` names a string in `../strings.js` (`STEP`); `params` fill its `{slots}`.
- `layout`: `expansion`, `ladder`, `multiply`, `groups`, `range`, `bits`, `sums`, `nibbles`, `bcdcols`, `fields`, `lines`. The renderer in `../view/steps.js` must know it.
- Every number in `rows` and `result` comes from arithmetic (BigInt or exact rationals), never typed text.
- `check` reaches the answer by a different path from the steps (reads digits back as an exact value, adds weights, or `parseInt` in base 2).

Limits: width up to 32 bits (`MAX_WIDTH` in `../numbers.js`); add up to 64 digits (`add.js` `MAX_DIGITS`); BCD up to 32 digits.

## Imports

Only `../numbers.js`, `../real.js`, `../strings.js` and `tools/shared/src/logic/` (`positional.js`, `rounding.js`, `fixedpoint.js`, `ieee754.js`). No other tool.

## Tests

One test file per function in `../../test/` (`convert`, `signed`, `add`, `bcd`, `codes`, `real`, `realsteps`). `quarto run tools/logic/number-systems/test/run.js`.

## Extend

Add a file here exporting `<task>Worked`, keep the contract, add its step strings to `strings.md`, and a test that checks the answer against `numbers.js` or an independent computation.
