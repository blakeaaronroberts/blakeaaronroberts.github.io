# FX7: annotation reader filters by owner

Blake 2026-12-11: "Filter by owner" (from FX6 hand-back).
Goal: `editorDataOf` (tools/schematic-editor/src/annotations.js:25) merges every annotations object, so a slide under the wrong key is still read. Read only the owning key per field; add tests (wrong key ignored, real key honoured).
Status: dispatched to builder-editor (sonnet/low), branch `fx7`.
