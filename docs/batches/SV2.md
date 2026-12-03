---
title: "Batch SV2"
doc-type: batch
repo: blakeaaronroberts.github.io
---

Moved from docs/STEWARD_HANDOFF.md on 2026-12-03 (handoff slimming). The text below is verbatim from the Batches row. Builders write detail here and keep one line in the row.

### SV2: intent (row, verbatim)

SystemVerilog editor looks like an IDE: syntax colouring, line numbers, alternating line shading; suggested further aids listed for Blake

### SV2: status as recorded 2026-12-03 (row, verbatim)

In review on `sv2` (not merged). The Workbench SystemVerilog view (Module and Testbench) now reads as an editor: syntax colour (keyword, type, number, string, comment, operator, directive and system task), line-number gutter, alternating line shading, current line marked (shaded, with a bar and a bold number), IBM Plex Mono at the role size, code scrolls inside its box (no page overflow at 375 px). The textarea is still the editor, so copy, undo and the load round trip are unchanged. Tokeniser `tools/figure-editor/src/svtokens.js` (tests: each token class, multi-line comments, based numbers); view `src/codeview.js`; roles `--role-syn-*` in `custom.scss`; CSS in `editor.css`. Contrast 4.4:1 or better in light and dark. No new on-screen strings. Browser scenarios (`check.js`) not run. Unapproved suggested further aids, for Blake: (1) error line marks from the import's problems, shown in the gutter; (2) bracket matching and indent guides; (3) find within the source (Ctrl+F style bar); (4) fold begin/end and module blocks; (5) a minimap or an outline list of modules and ports.

Approved by Blake: 2026-12-03
