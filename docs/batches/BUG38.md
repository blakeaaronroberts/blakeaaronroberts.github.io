# BUG38: Workbench rail Undo/Redo enabled state on the Timing tab

Status: noted 2026-12-17 (Blake: "make a note to figure out that timing quirk"). Not approved to build; investigate first.
Found by SHELL3: in the Workbench, the rail Undo/Redo enabled state follows the schematic's history even on the Timing tab, while the click goes to Timing's own undo. Figure out which history the buttons should reflect per active tab (likely: the active tool's) and fix in tools/shared/src/editor/shell/rail-controls.js and the Workbench host.
