# Notes from Blake

This is a list of features (to add), bugs (to fix), and small tasks that must be done this session. These should be integrated into the main workflow with each items appropriate builder. Features and other small tasks should get placed in strategic positions in the workflow. Features can float past this session. Small tasks should get fixed this session. Bugs should be placed at top priority and pause other work to resolve. Always ask questions if there is any clarification needed. Delete images once you're done using them as reference.

## Updates:

### Features

- We need to be able to import an entire project. It would be great if we could just leave it zipped, but suggest a best alternative if you have one. Maybe just a project json file that links everything?
- We need a more professional looking export window.

### Bugs

- Make a rule that your sub agents are not allowed to deploy their own subagents. 
  - That is what took so much usage last time. 
  - We need to halt all production. 
  - Instruct subagents to never spawn their own subagents. 
  - Never use Opus on High Effort without authorization from me. 
  - Once these changes are in place, resume with the plan. 

This circuit render like this when I generated from the function tool as and AND-OR implementation
(image removed after use; copies for builders in the session scratchpad)
But I want it to render in a logic array configuration like this
(image removed after use; copies for builders in the session scratchpad)
Use bigger gates when possible. This is rendering for academic figures, not actual synthesis.

#### Wires

Something changed with the wiring.

- When a wire is grabbed from the middle it should move the whole section horizontally or vertically. Non-vertical and-or horizontal wires should only be available from a hotkey.
-  Corners and ports should not come unconnected when moving an element or wire.
- Wires should automatically extend or shrink when a connection moves.
- Three way junctions don't seem to be consistently attaching and functioning.
- There is some strange net highlighting happening in the editor. See below
(image removed after use; copies for builders in the session scratchpad)

## Other small tasks

- When exporting schematic view, append '_schematic' to the end of the filename
  - In slide view, '_slide'
  - And so on for every export.
  - In the schematic editor, when you press E, it should open the elements pane
- In the schematic editor, when you press E, it should open the elements pane
- Selecting a tag or a port should open it's selection pane
- A connected port or element should stay connected to any wires when moved
- double clicking a port or a tag opens the edit pop up
- double clicking an element opens a popup to enter a block label for the element
- Clicking the title in the top left should allow you to edit the project name and generate the lowercase_underscore string name automatically for filenames. This will allow us to get rid of the figure section in the left pane.

## Triaged

(The Steward moves notes here, with the batch id, and deletes them once the batch is merged.)

- WB2: Workbench tabs under the navbar and a slimmer side pane. Plan merged 2026-12-03 (`proposals/wb2-workbench-layout-plan.md`); build after E2.2.

## Triaged (2026-12-03)

- Wiring bugs (5 items): WIRE1, running, top priority.
- AND-OR generated as a logic array with wide gates: ARR1, running, top priority.
- Features, floating past this session: project import (project file) and a more professional export window: queued after the paused work; plan first (ux-designer) when a slot is free.

## Decisions (2026-12-03, Blake)
- Register file with no addr_bits: default addr_bits (FX5, queued).
- Constant output: tie to VDD or ground (INT6, queued).
