# BUG41: canUndo/canRedo on the shared editor API

Status: Done on branch bug41, awaiting merge.
From BUG40: Block Diagram and FSM editors expose no canUndo/canRedo, so rail Undo/Redo stay enabled. Add getters in tools/shared/src/editor/editor.js and use them in historyFor (tools/schematic-editor/src/app.js) and rail sync. Tests first.
