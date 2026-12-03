---
title: "Batch SV4"
doc-type: batch
repo: blakeaaronroberts.github.io
---

Moved from docs/STEWARD_HANDOFF.md on 2026-12-03 (handoff slimming). The text below is verbatim from the Batches row. Builders write detail here and keep one line in the row.

### SV4: intent (row, verbatim)

SystemVerilog view matches brackets and block words at the caret (bracket matching, Blake's choice 2026-12-03)

### SV4: status as recorded 2026-12-03 (row, verbatim)

In review on `sv4` (a2fb1fd, not merged). Caret next to ( ) [ ] { } or begin/end, case/casez/casex-endcase, module-endmodule (only while the text has focus; not for a selection): both partners get `.svc-pair` (accent tint and hairline box); an unmatched or wrong-kind one gets `.svc-unmatched` (problem role tint, hairline box, dotted underline) and a hidden status line. Comments and strings skipped via the tokeniser. Logic `src/svmatch.js`, view `src/codeview.js`, CSS `editor.css`; no new role. Browser scenario `svmatch`. New on-screen strings (unapproved, hidden status only): "X pairs with Y on line N.", "X has no match."

Approved by Blake: 2026-12-03
