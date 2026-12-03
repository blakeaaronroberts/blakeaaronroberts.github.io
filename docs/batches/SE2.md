---
title: "Batch SE2"
doc-type: batch
repo: blakeaaronroberts.github.io
---

Moved from docs/STEWARD_HANDOFF.md on 2026-12-03 (handoff slimming). The text below is verbatim from the Batches row. Builders write detail here and keep one line in the row.

### SE2: intent (row, verbatim)

Elements pane: sections closed by default, opening one closes the others (absorbs the pane part of E1); tags read as LaTeX without typed `$`

### SE2: status as recorded 2026-12-03 (row, verbatim)

In review on `se1-schematic` (598fb98). Elements sections all closed by default and an accordion (native `name` group plus `toggled` and `openSection` in categories.js; those helper tests were written alongside, not before). Label rule for text with no `$` (labels.js `readsAsMaths`, test failed first): it is TeX maths unless it has `%`, `&`, `#` or `~`, an unbalanced brace, a trailing `_`, `^` or `\`, is a plain number, or holds a word (two letters in a row once TeX commands and braced groups are removed). So `A_0`, `C_{out}`, `\overline{A}`, `A+B`, `Y` are maths; `Clk`, `Carry out`, `bit_0_fa`, `4-bit adder` stay upright words. Typed `$...$` unchanged. New on-screen strings: none.

Approved by Blake: 2026-12-02
