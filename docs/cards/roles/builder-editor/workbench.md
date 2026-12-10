---
id: roles/builder-editor/workbench
kind: role
parent: roles/builder-editor
owner: steward
model: sonnet
effort: low
paths:
  - tools/workbench
  - tools/shared/src/shell.js
covers:
  - tools/workbench
  - tools/schematic-editor/src/export-dialog.js
  - tools/schematic-editor/src/projectfiles.js
  - tools/schematic-editor/src/projectimport.js
  - tools/schematic-editor/src/slidedeck.js
  - tools/shared/src/shell.js
needs: [roles/builder-editor, skills/workbench/export-window, skills/shared/project-zip, skills/checks, skills/report]
verified: 2420a0e
---

# Builder: editor, Workbench

**Job.** Work in the Workbench host and its Export and Open windows: sections over one shared circuit, one Export menu,
project ZIP, Slides (Markdown) export.

**Owns.** `tools/workbench/`, `tools/shared/src/shell.js`, the export and project files of `tools/schematic-editor/src/`
(see `covers`), and the Workbench parts of `tools/figure-editor/`.

**Never touch.** `tools/shared/src/project.js`, `zip-read.js`, `zip-write.js`: the project format is shared. Propose a
change to the Steward. `tools/slides/` belongs to the slides builder.

**Rules.** The host never copies a module's logic. The window's text is set with `textContent` only. Add a part to a
project only by a new `STORAGE_KEYS` row agreed with the Steward.

**Model.** sonnet, medium. Never spawn subagents.

**Read.** `roles/builder-editor`, `skills/workbench/export-window`, `skills/shared/project-zip`, `skills/checks`; for a
deck export also `skills/slides/deck-export`.
