# BUG25: Workbench Systems tabs: Interface Definition, Block Diagram and Doc Generator are the new tools, on screen.

Status: approved 2026-12-16, after BUG24. Role: builder-editor.

## Request (Blake, 2026-12-16)
- Interface Definition in the workbench still shows a block-diagram-like view. It should be the new tool. Its left rail buttons do nothing.
- Block Diagram in the workbench is off screen at the top. Bring the editor into the main pane.
- Doc Generator in the workbench is nothing. It should be the new tool.

## Folded in 2026-12-16 (BUG18 follow-ups, Blake approved)
- Interface cards: "Open requirement" link per ER id (tools/shared/src/design/nav.js).
- Doc Generator: hash handler so Systems tools can open it.
- Retire browser scenario `ifviews` (old canvas editor).
