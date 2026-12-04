---
title: "Card matrix (pilot, by hand)"
doc-type: reference
updated: 2026-12-04
---

# Card matrix: editor and export pilot

Written by hand; `scripts/cards-matrix.js` will generate it later. Rows: suite part. Columns: roles. Cells: cards to
read, in order, after the role card. Every cell also gets `skills/checks`.

| Part (paths) | builder-editor | builder-editor/schematic | builder-editor/workbench | builder-slides |
|---|---|---|---|---|
| Schematic Editor core (`tools/schematic-editor/src/*.js`) | `roles/builder-editor` | `skills/schematic/architecture` | `skills/schematic/architecture` | none |
| Export window and project files (`export-dialog.js`, `projectfiles.js`, `projectimport*.js`) | `skills/workbench/export-window` | `skills/workbench/export-window` | `skills/workbench/export-window`, `skills/shared/project-zip` | none |
| Project ZIP (`tools/shared/src/project.js`, `zip-*.js`) | never touch | never touch | `skills/shared/project-zip` | `skills/shared/project-zip` |
| Workbench to Slides deck (`slidedeck.js`) | `skills/slides/deck-export` | `skills/slides/deck-export` | `skills/slides/deck-export` | `skills/slides/deck-export` |
| Slides bundle, layout, insert (`tools/slides/src/`) | never touch | never touch | never touch | `skills/slides/deck-export`, `skills/shared/project-zip` |
| Slide layouts and figure blocks (`tools/shared/src/slide-layout.js`, `figure-ref.js`) | `skills/slides/deck-export` | `skills/slides/deck-export` | `skills/slides/deck-export` | `skills/slides/deck-export` |
| Workbench shell (`tools/workbench`, `shell.js`, `tool.js`) | `roles/builder-editor/workbench` | none | `roles/builder-editor/workbench` | none |
| Simulator copy, symbol pack, themes | never touch | never touch | never touch | not covered (no card yet) |
| Tests, privacy scan, render | `skills/checks` | `skills/checks` | `skills/checks` | `skills/checks` |

Role cards: `roles/builder-editor` (parent), `roles/builder-editor/schematic`, `roles/builder-editor/workbench`.
`builder-slides` has no role card in this pilot; its column shows which skills it would read.

## Touching X, read these

| Touching | Read |
|---|---|
| `tools/schematic-editor/src/doc.js`, `export.js`, `app.js`, `simlevels.js`, `index.js` | `skills/schematic/architecture` |
| `tools/schematic-editor/src/export-dialog.js`, `projectfiles.js`, `projectimport.js`, `editor.css` (`.fe-xw*`) | `skills/workbench/export-window`, `skills/shared/project-zip` |
| `tools/shared/src/project.js`, `zip-read.js`, `zip-write.js` | `skills/shared/project-zip`; `docs/PROJECT_FORMAT.md` |
| `tools/schematic-editor/src/slidedeck.js` | `skills/slides/deck-export`, `skills/workbench/export-window` |
| `tools/slides/src/bundle.js`, `layout.js`, `insert.js` | `skills/slides/deck-export`, `skills/shared/project-zip` |
| `tools/shared/src/slide-layout.js`, `figure-ref.js` | `skills/slides/deck-export` |
| `tools/workbench/`, `tools/shared/src/shell.js` | `roles/builder-editor/workbench` |
| `.claude/agents/builder-editor.md` | `roles/builder-editor` |
| `scripts/privacy-scan.js`, `scripts/sri.js`, browser `check.js` | `skills/checks` |
