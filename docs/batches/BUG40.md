# BUG40: Rail Undo/Redo routing for the other Workbench tabs

Status: In progress (dispatched 2026-12-17, builder-editor, sonnet/low). Blake approved 2026-12-17.
Follow-up to BUG38 (Timing only). Block Diagram, FSM, Interface Definition, Requirements, Doc-generator and Simulator tabs still route rail Undo/Redo (click and enabled state) to the schematic history.
Plan: add historyFor(view) in tools/schematic-editor/src/app.js, read by commands.undo/redo and syncRailHistory. Check Block Diagram and Interface Definition share one document. Tabs with no history of their own: disable the buttons.
Do not change the Timing behaviour from BUG38. Add tests first.
