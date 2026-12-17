# SEL2 (builder-editor)
Approved (autonomous mode) 2026-12-17. UXREV2 checklist in docs/ux/UX_ER8_IF5_RAIL1_UXREV2.md section 4: replace native selects with tools/shared/src/editor/ui-select.js in schematic-editor, timing, slides, block-diagram, figure-editor (function-cases.js); glyph controls to icons. Schematic last, byte-identical test for pane.js choice must be updated deliberately.

SEL2b: schematic-editor leftovers (app.js ~229-257, 1238, 3010-3011; svpanel.js:24-25). New aria labels to approve: From node, To node, Arrow shape, Cycle.

SEL2b done (branch sel2b): new aria labels, schematic-editor: Canvas, Slide size, Layout, Arrangement, Cycle being edited (kept), Export each frame as, Level for <node> (kept), Kind (kept), Levels shown (kept), File, Top module. Cycle select now [data-nl-cycle] (no class: root class is ui-select-root).
