# SHELL1: one editor shell and symbol system for all editor tools (plan first)

Status: Proposed (Blake 2026-12-11, "plan first"). Plan-only; `proposals/shell1-plan.md` to be written, includes a ux-designer pass on layout before code. Not dispatched. Depends on SCH2 (at review) and relates to FSM2, IF1/BD1 tools and EMB1 domain split.

## Problem (Blake)
Block Diagram and Interface Definition look awful. All tools must feel the same. Block/Interface and FSM should feel like the schematic editor with different features: side panes, navbars, a good viewing window, symbols consistent with the schematic editor.

## Decisions (Blake, 2026-12-11)
- One shared editor shell (navbar, side panes, viewport, status line) extracted from the schematic editor, which is the reference. Schematic, Block, Interface and FSM all mount in it.
- Block Diagram and Interface Definition stay two tools sharing one shell and model.
- Block symbols: schematic-editor line weight and ports, and the same symbol-pack mechanism (resize and export identically).
- Pain points to fix: layout and chrome, symbols, interaction, typography and colour.
- Interaction parity with the schematic editor in everything: pan/zoom, grid, snap; select, box-select, move, copy/paste; wire/connection routing; undo/redo, key panel, export window.
- All three (Block, Interface, FSM) appear as Workbench modules (System workbench: Block, Interface; Digital: FSM) sharing project state.

## Plan decisions (Blake, 2026-12-11; plan proposals/shell1-plan.md on branch shell1, a9de923)
- D2: bump Block format to block-diagram/0.2 with migration. D8: new paths shared/src/editor/shell, shared/src/editor/symbols, tools/shared/editor-shell.css approved. D1: ux-designer pass before SHELL1.3. D3 to D7, D9: accept the plan's recommendations (stop at 1.12, then SHELL2).
