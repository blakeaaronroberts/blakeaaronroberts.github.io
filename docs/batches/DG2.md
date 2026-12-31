# DG2

Status: DG2.1 to DG2.3 merged. DG2.4 to DG2.6 done on branch dg2-4 (merged). Browser-checked 2026-12-31 on branch dg2check: checks 49 and 83 to 85 pass; fixed missing Undo, Redo, Open buttons. New UI strings, unapproved: the `DG2.4 to DG2.6` block in `tools/doc-generator/src/strings.js`, `customOutline`, and the library/import error messages in `library.js` and `outline-io.js`.

Intent: Doc Generator users edit the outline (add, rename, reorder, nest, remove sections; hints; reset to default) and save, reuse and share their own outlines. Default outline (system-doc) applies to every document; no per-class outlines.

Plan: [proposals/dg2-outline-plan.md](../../proposals/dg2-outline-plan.md) (6 steps DG2.1 to DG2.6, 7 decisions for Blake).

Inputs: DG1 ([DG1.md](DG1.md)), `tools/doc-generator`. Persistence: browser autosave plus project zip, no server.

- Decision (Blake, 2026-12-11): DG2 plan decisions accepted as recommended (library plus export/import, per-doc outline copy, edits copy the default). DG2.1 and DG2.2 (pure logic) dispatch when an agent slot frees; DG2.3 UI holds until Blake reviews DG1.

- Decision (Blake, 2026-12-11): DG2.1 and 2.2 merged. Reset to default leaves orphaned text orphaned; restore via the Removed-text panel in DG2.3. README and skill-card notes owed to Scribe.
