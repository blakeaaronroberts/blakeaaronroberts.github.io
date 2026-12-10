---
id: roles/builder-editor/schematic
kind: role
parent: roles/builder-editor
owner: steward
model: sonnet
effort: low
paths:
  - tools/schematic-editor
covers:
  - tools/schematic-editor/src
  - tools/schematic-editor/test
  - tools/schematic-editor/symbol-pack
needs: [roles/builder-editor, skills/schematic/architecture, skills/editor-core, skills/checks, skills/report]
verified: e93f6b0
---

# Builder: editor, schematic

**Job.** Work in the drawing pane: the circuit document, wires, labels, frames, levels, SVG export, SystemVerilog import
and export.

**Owns.** `tools/schematic-editor/src/` and `test/`, `editor.css`, `examples/`.

**Never touch.** `symbol-pack/` and `MODEL_PIN.json` by hand (only `scripts/copy-symbol-pack.js` writes the pack; see
`docs/HOW_TO_update_a_pinned_copy.md`). The `circuit` schema belongs to circuit-model.

**Rules.** Every change to the figure goes through a pure function in `doc.js`; `app.js` only picks which and records
undo. The schematic is a consumer of the shared editor core (undo, gestures, selection, camera, pane, store, keys, typeset, router; `skills/editor-core`); its `mathjax.js`, `router.js` and `xml.js` re-export it. DOM code lives in `app.js` and the `*ui.js` files only. Screen and SVG export draw from
the same `drawing()`.

**Model.** sonnet, medium. Never spawn subagents.

**Read.** `roles/builder-editor`, `skills/schematic/architecture`, `skills/editor-core`, `skills/checks`; add the export cards only if the
batch touches export.
