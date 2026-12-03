---
title: "Batch SV5"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### SV5: intent

SystemVerilog view auto-closes brackets and quotes (Blake's choice 2026-12-03).

### SV5: status 2026-12-03

In review on `sv5`, not merged. No new on-screen strings, no new role, no CSS.

- Logic: `tools/figure-editor/src/svedit.js` (DOM-free): `typed(text, start, end, ch)` and `backspaced(text, start, end)` return an edit `{ from, to, insert, selStart, selEnd }` or `null` (browser default).
- View: `codeview.js` listens to `beforeinput` (so it also works with phone keyboards) and applies the edit through `document.execCommand` (`insertText` / `delete`), falling back to `setRangeText` plus an `input` event. Native Ctrl+Z undoes one logical step; SV3 marks (remapped on `input`) and SV4 matching are unchanged. Copy, paste and IME composition are not touched.
- Rules: ( [ { and " insert the pair with the caret between, only when the next character is the end, a space or one of `) ] } ; ,`. A closer typed before the same closer steps over it. Backspace between an empty pair deletes both. An opener or quote over a selection wraps it and keeps it selected. Nothing happens inside comments or strings (tokeniser), except stepping over a string's closing quote. The apostrophe is never a quote, so 4'b1010 and casts are plain.
- Tests: `tools/figure-editor/test/svedit.test.js` (8 tests); browser scenario `svedit` (real key events, undo, light and dark at 1280 and 375 px); `svmatch` still passes.
- Choice for Blake: the "only before a space, closer, `;` or `,`" rule (as in common editors) means typing `(` just before a word does not add `)`. Always pairing is a one-line change in `BOUNDARY`.
