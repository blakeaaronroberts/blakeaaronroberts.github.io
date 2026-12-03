---
title: "Batch SV3"
doc-type: batch
repo: blakeaaronroberts.github.io
---

Moved from docs/STEWARD_HANDOFF.md on 2026-12-03 (handoff slimming). The text below is verbatim from the Batches row. Builders write detail here and keep one line in the row.

### SV3: intent (row, verbatim)

SystemVerilog view marks lines that have a problem (error line marks, Blake's choice 2026-12-03)

### SV3: status as recorded 2026-12-03 (row, verbatim)

In review on `sv3` (not merged). Each problem the import reports (file and line) is marked in the Workbench SystemVerilog view: a square "!" button in the gutter (message as tooltip and as accessible name, `Line 3: ...`), a tint and dotted underline on the line, and a hidden summary the textarea is described by (colour is not the only cue). Focusing or clicking a mark puts the caret at the start of that line (click also focuses the text). Several problems on a line make one mark; a problem past the end or with no line stays only in the existing problems list. Marks follow edits: a line added above moves them, typing in the marked line clears its mark. Textarea is still the editor (copy, undo unchanged). Logic DOM-free in `src/svmarks.js` (8 tests: line mapping, several per line, past the end, remap); view `src/codeview.js`; wiring `src/systemverilog.js` wraps the load function, no change to shared code; role `--role-problem` in `custom.scss`; CSS in `editor.css`. Load-back step verified in the browser (scenario `svmarks`: edit, Load module, circuit gate changes and_gate to or_gate). Scenario passes light and dark at 1280 and 375 px; no sideways page scroll. Headless Chrome has no page focus, so the focus check dispatches the focus event when needed. New on-screen strings (unapproved): none visible besides the "!" glyph; accessible text "Line N: message", "N line(s) has/have a problem: ...".

Approved by Blake: 2026-12-03
