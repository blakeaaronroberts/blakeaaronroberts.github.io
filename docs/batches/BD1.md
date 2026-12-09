# BD1: Block Diagram

Status: review stop reached on branch `bd1`; not merged.

## Unapproved on-screen strings
Toolbar: Select, Add port, Connect, Undo, Redo, Delete, Scale all, Open, Save project, Save file; shape names Square, Circle, Triangle, Rounded box, Diamond.
Sidebar: Name (inside), Tag (outside), Description (under the name), Link to child diagram, Arrows (Arrow at end / Arrow at start / Arrows at both ends / No arrows), Label, Label is (Text / LaTeX), Label position along the edge (%), Remove, Port ... side ...
Hints and status: all `STRINGS` in `tools/block-diagram/src/app.js`, plus "Port added.", "Edge added.", "Block removed.", "Edge removed.", "Cleared.", "Downloaded ...", "Opened ...", "Could not open ...".

## Skipped
- Workbench tab (`viewblocks`), not done.
- LaTeX edge labels are stored and drawn as `$..$` source, not typeset.
- No browser run (no screenshots allowed).
