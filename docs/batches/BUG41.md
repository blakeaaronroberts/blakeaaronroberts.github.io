# BUG41: canUndo/canRedo on the shared editor API

Status: In progress (dispatched 2026-12-17, builder-editor, sonnet/low). Blake approved 2026-12-17.
From BUG40: Block Diagram and FSM editors expose no canUndo/canRedo, so rail Undo/Redo stay enabled. Add getters in tools/shared/src/editor/editor.js and use them in historyFor (tools/schematic-editor/src/app.js) and rail sync. Tests first.
