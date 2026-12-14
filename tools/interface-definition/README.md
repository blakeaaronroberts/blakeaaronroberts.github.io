# Interface Definition

Block/Interface Definition tool (batch IF1, Blake's Feature 2). A configuration of the shared editor core on the Block Diagram's document. Page: `tools/interface-definition/`. Draft.

- Run: `quarto preview`, open the Interface Definition page. Tests: `quarto run tools/interface-definition/test/run.js`.
- Input and output: the `block-diagram` format (JSON or project ZIP with `diagram.json`). No format of its own; the saved file opens in the Block Diagram.
- Naming rule: an interface edge's label is `from_to_type`: the two block names (blanks and `_` become `-`; a blank name uses the block id), then the type, which is free text and may hold `_`. Editing the Type field or renaming a block rewrites the names (one Undo step).
- Three views, each a projection of the one model (`src/views.js`, nothing copied or stored):
  - System: one block (the document title) and the blocks tagged `external`; only the edges that cross the boundary, ending on ports of the system block. Structure edits are refused here.
  - Architecture: all blocks and interfaces.
  - Block: the selected block, the blocks it joins to, and their edges (button enabled with one block selected).
- Pane option "Interface names": full (`from_to_type`) or abbreviated (type only). It is a view option, not in the file.
- Files: `src/views.js` (naming and views, pure), `src/config.js` (`createConfig()`), `src/index.js` (tool interface 1; `meta.id` `interface-definition`). Imports the Block Diagram only through its `src/index.js`.
- Not done: "Send to block diagram" through `handoff.js`; its formats are `circuit` and `function` and the Workbench reads them. Types are free text until Blake's list.
- Export window (SHELL1.5): Export button or Ctrl+Enter; Figures (`<id>_interfaces.svg|png`, slide frame `_slide`) and Project (ZIP). Provider: shared `editor/shell/export-provider.js`; test `test/export.test.js`.
- Polish (SHELL1.12): empty-state text from `config.shell.empty`; chrome look is `tools/shared/editor-shell.css` (roles only).
- Strings: `src/strings.js`; editable copy `strings/interface-definition.md` (`scripts/strings.js`).
