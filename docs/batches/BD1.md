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

## Why a separate model
Facts are from the code at BD1. Blocks as schematic elements is the alternative.

- Coupling. Separate: `block-diagram` imports only `route` from the schematic `index.js` plus `tools/shared`. Elements: blocks would live in the schematic `doc.js`, which imports geometry, pack, hierarchy and annotation code; every change to those could break diagrams.
- Size of app.js. The schematic `app.js` is 3,803 lines with 55 imports and about 95 mentions of circuit or parts. The new `app.js` is 256 lines and `doc.js` 272. Elements would add block gestures to the 3,803-line file.
- Shapes and ports. The schematic already has a "block" element (`block.js`: rect, chevron, triangle, circle; pins in whole-module steps, centred per side, `w`/`h` raised to a minimum). It has no rounded box or diamond, and its pins are fixed by a rule, not free on any edge. The separate model puts ports at any place on any outline, in 272 lines. Elements would reuse pins, symbol packs and the netlist, which a block diagram does not need.
- Labels. The schematic `labels.js` typesets TeX with MathJax 4 as outlined paths. The new tool does not: LaTeX labels are drawn as `$..$` source (skipped, listed above). This is the main thing elements would give for free, and it must be closed before this tool is final.
- Future interface tool. Separate: `fillFields(doc, patch)` writes name, tag, description, link and edge labels by id, and the format is its own `block-diagram/0.1`. Elements: it would write circuit params and risk the circuit format and its migrations.
- Exports. Separate: `draw.js` is 91 lines and gives SVG with no literal colours, plus PNG, LaTeX and Markdown image references. Elements: reuse `export.js` and the export dialog, with circuit-oriented options.
- Cost of separation. Two documents, two history uses, two sets of hit-testing and drag code; the shared `route` is the only common logic. A block in the schematic cannot be placed in a Block Diagram and the reverse.
- Revisit if: a diagram must contain real circuit elements or pins that a netlist reads; the second tool needs `block.js` pin rules; hit-testing or drag code is copied a third time; or typesetting labels needs the schematic `labels.js`, in which case import it through its `index.js` rather than merge models.
