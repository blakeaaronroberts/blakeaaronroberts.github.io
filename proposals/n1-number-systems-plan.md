# N1 plan: Number Systems with worked steps

Plan only, no code. Against `main` 87d9f9d (branch `n1-plan`). Read: `tools/logic/number-systems/` (39 tests pass),
`tools/shared/src/logic/{fixedpoint,ieee754,rounding}.js`, vision cards core and logic, checks card, `docs/REVIEW_L2.md`,
`docs/batches/{L2,HF}.md`. Everything here is a draft.

**Sources.** Found: Blake's brief (`proposals/updates/UPDATE-2026-12-02.md`, "Number Systems"); the course scope,
Harris and Harris, *Digital Design and Computer Architecture*, chapters 1 to 5 (named in L1, L2, SIM1,
`decks/fpga-lab/resources.md`); HF4.1, Blake's request for fixed point and IEEE 754, so floating point stays.
Missing: the textbook, lecture slides or notes, homework, Blake's notation. No layout below was checked against them;
every example is our own (clean IP); edition page references are still to be added.

## What the user sees

- **Toolbar** (shared shell): `Task` tabs Convert, Signed, Add and subtract, BCD, Fixed point, Floating point (D1);
  then only that task's inputs (Convert: Number, From base 2 to 16, To base 2 to 16); Sample menu last.
- **Answer strip**: the result in mono with base subscripts, e.g. `2D.4₁₆ = 101101.01₂`, and a check line computed
  another way ("Converted back: 45.25").
- **Worked steps**: a numbered list; each step has a one-line label, a working block in one of six layouts, and its
  intermediate result. All shown by default; optional step-through (D4).
- **Reference** (closed disclosure): ranges per system, the same value in each system, hex and BCD digit tables.
- **Roles only, light and dark**: working text `--role-ink` on `--role-surface`; labels and padding zeros
  `--role-muted`; rules `--role-rule`; the digit or carry a step names `--role-accent` plus bold and underline;
  overflow `--role-problem` with the "!" mark and the word. At 375 px a wide table scrolls inside its own box.

**Six layouts**: `expansion` (digit times place value, TeX); `ladder` (division, read upward); `multiply` (fraction
times base, read downward, repeat marked); `groups` (bit groups, one digit each); `columns` (carry row, operands,
sum); `bits` (one labelled row per transform). Ladders and columns are HTML tables, not TeX: fast and readable aloud.

## Worked-step format, one example each (all recomputed by script)

| Operation | Layout | Example |
|---|---|---|
| Base b to decimal | expansion | 2A.C₁₆ = 2·16¹ + 10·16⁰ + 12·16⁻¹ = 32 + 10 + 0.75 = 42.75 |
| Decimal to base b, whole part | ladder | 156 ÷ 16 = 9 r 12 (C); 9 ÷ 16 = 0 r 9; read upward: 9C₁₆. Check 9·16 + 12 = 156 |
| Fraction part | multiply | 0.3·2 = 0.6 → 0; 0.6·2 = 1.2 → 1; 0.2 → 0.4 → 0; 0.4 → 0.8 → 0; 0.8 → 1.6 → 1; 0.6 seen at row 2, so 0.0(1001)₂ repeating; exact check 3/10 |
| Base to base, both powers of 2 | groups | 10110110.1₂: fours from the point 1011 0110 . 1000 = B6.8₁₆; threes 010 110 110 . 100 = 266.4₈; all 182.5. Otherwise via decimal (rows 1 to 3) |
| Signed encode, 8 bits | bits | −45: range −128 to 127 holds it; 45 = 0010 1101; sign-magnitude 1010 1101; invert (ones') 1101 0010; add 1 (two's) 1101 0011; check −128 + 64 + 16 + 2 + 1 = −45 |
| Signed decode, sign extend | bits | 1011 0100 two's: sign bit 1; invert 0100 1011; add 1 0100 1100 = 76, so −76; check −128 + 32 + 16 + 4. 4-bit 1011 to 8 bits: 1111 1011 |
| Add, binary | columns | 0110 + 0101: carries into columns 3..0 are 1 0 0 0; sum 1011, carry out 0. Unsigned 11 fits. Two's: carry into sign column 1, out 0, so overflow (6 + 5 > 7) |
| Add, both overflows | columns | 1001 + 1100 = 0101, carry out 1: unsigned overflow (21 > 15); carry in 0, out 1: two's overflow (−11 < −8) |
| Add, any base | columns | 3A₁₆ + 2F₁₆: A + F = 25 = 1·16 + 9, write 9 carry 1; 3 + 2 + 1 = 6; 69₁₆ (58 + 47 = 105) |
| Subtract | bits, columns | 0011 − 0101 = 0011 + 1010 + 1 = 1110, carry out 0: two's −2, no overflow (in = out = 0); unsigned: carry out 0 means a borrow, 3 − 5 does not fit |
| BCD (D3) | bits, columns | 395 = 0011 1001 0101 (binary 1 1000 1011). 58 + 27: 1000 + 0111 = 1111 > 1001, add 0110: 1 0101 (5, carry 1); 0101 + 0010 + 1 = 1000; 85 |
| Fixed point Q4.4 | bits | −2.75 · 2⁴ = −44; 44 = 0010 1100; invert 1101 0011; add 1: 1101.0100 |
| Floating point, single | expansion, bits | −6.25: 110.01₂ = 1.1001₂ · 2²; sign 1; exponent 2 + 127 = 129 = 1000 0001; fraction 1001 then 19 zeros; C0C8 0000₁₆; check −1.5625 · 4 |

## Where the steps come from

Computed, never hand-typed. Each operation is a DOM-free function returning
`{ answer, steps: [{ key, params, layout, rows, result }], check }`. `key` names a string in one table; `params`
and `rows` come from the arithmetic. Arithmetic is exact (BigInt and rationals from `rounding.js`); a fraction
repeats when a remainder recurs (remembered per row). `check` takes an independent path (BigInt `toString(b)`, or
re-evaluating the digits), and tests assert it equals `answer` everywhere.

## Data and module boundaries

- `tools/shared/src/logic/positional.js` (new): numeral in base 2 to 16 with a point to exact rational, and back with
  repeat detection. In shared because fixed and floating point steps reuse it.
- `number-systems/src/worked/{convert,signed,arith,bcd}.js` (new): build the step objects. `signed.js` wraps
  `numbers.js` (kept; its `steps` feed it). `worked/{fixed,float}.js` map the existing `steps` of `fixedpoint.js` and
  `ieee754.js` into the same shape; no change to their arithmetic.
- `src/strings.js` (new): every on-screen string, so Blake approves one list.
- `src/view/steps.js` (new): renders the six layouts; with `app.js`, the only DOM code. `realview.js` is retired by N1.6.
- `index.js` meta unchanged (reads and writes no format). URL `n, base, w, sys, mode` still honoured; new `task, from, to, op`.
- `numbers.css`: roles only; no change to `themes/`.

## Batches (each one builder session, tests first, checks card at the end)

| Step | What | Tests |
|---|---|---|
| N1.1 | `positional.js`, step model, Convert steps (expansion, ladder, multiply, groups), `strings.js`. No visible change | Rows 1 to 4; every base pair 2 to 16 for 0 to 4095; fractions k/2^j, k/10, k/7; repeats |
| N1.2 | New frame: task tabs, answer strip, `view/steps.js`, Reference; Convert live; other tasks show today's views | Params old and new; renderer output; screenshots light and dark, 1280 and 375 |
| N1.3 | Signed: range check, three systems, decode, sign extension, weights check; Integers view retired | Rows 5, 6; all 8-bit patterns in 4 systems agree with `numbers.js` |
| N1.4 | Add and subtract: columns in any base; binary carry, unsigned and two's overflow; subtract by invert and add 1 | Rows 7 to 10; all 4- and 6-bit pairs: overflow flag equals the range test |
| N1.5 | BCD encode, decode, add with 0110 correction (only if D3 says so) | Row 11; all pairs 00 to 99; nibbles 1010 to 1111 refused |
| N1.6 | Fixed and floating point in the step format; review stop, Blake tries the page | Rows 12, 13; today's 39 tests unchanged |

## Unapproved strings (proposed labels; "approved as built" for L2.1 lapses where a string changes)

Task names above; "Number", "From base", "To base", "Answer", "Converted back", "Worked steps", "Reference",
"Step through", "Next step", "Previous step"; step keys: "Write each digit times its place value", "Add the terms",
"Divide by {b}; keep the remainder", "Read the remainders from bottom to top", "Multiply the fraction by {b}; keep
the whole part", "Read the whole parts from top to bottom", "The fraction repeats from row {k}", "Stopped after {k}
digits", "Group the bits in {k}s from the point", "Pad with zeros", "Check the range", "Invert every bit", "Add 1",
"Set the sign bit", "Copy the sign bit to {n} bits", "Carries", "Carry into the sign column", "Carry out",
"Overflow", "Add 0110 to correct the digit", "Not a BCD digit".

## Risks

- No course material in the repo: layouts follow common conventions and may differ from Blake's lectures.
- Long work: a 32-bit ladder is 32 rows and a base-7 repeat can be long; cap rows (D5), keep TeX out of tables.
- Carry out 0 after a subtraction means a borrow; the step says so in words. Phone width: wide columns scroll in
  their box, never the page (a 64-bit fixed sum widens it today). Workbench mount and old URLs: tested in N1.2.

## Decisions for Blake

1. **D1 Page structure**: six task tabs (recommended), or keep Integers, Fixed point, IEEE 754 with steps added.
2. **D2 Notation in steps**: base subscripts, 2D₁₆ (recommended), or prefixes 0x2D, 0b1011 (input accepts both).
3. **D3 Scope**: are BCD addition and ones' complement in the course? Keep or drop each.
4. **D4 Step-through**: offer a mode that hides the answer until the last step, or always show everything.
5. **D5 Fraction stop**: stop when the fraction ends or repeats (marked with an overline), else after 16 digits.

## Blake's decisions (2026-12-03)

1. D1: six task tabs. 2. D2: base subscripts in steps (input also accepts 0x and 0b prefixes).
3. D3: keep both BCD addition and ones' complement. 4. D4: step-through mode that hides the answer until the last step.
5. D5: a fraction stops when it ends or repeats (overline), else after 16 digits.
