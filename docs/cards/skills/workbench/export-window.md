---
id: skills/workbench/export-window
kind: skill
owner: builder-editor
covers:
  - tools/schematic-editor/src/export-dialog.js
  - tools/schematic-editor/src/projectfiles.js
  - tools/schematic-editor/src/projectimport.js
  - tools/schematic-editor/src/app.js
needs: [skills/shared/project-zip, skills/checks]
verified: 229276cf
---

# Export window

**What it is.** One window for every Workbench export: targets on the left (Project, Figures, Hardware, Data, Slides
(Markdown)), contents and options in the middle, the files that would be written on the right. Opening a project is the
separate PX1.3 window.

**Architecture.** `export-dialog.js`: `createExportWindow({ root, buttonClass, status, provider })` plus DOM-free helpers
(`formatSize`, `summaryLine`, `fileTree`, `nextTarget`, `targetList`, `rememberedAuthor`). `app.js` supplies the provider
(`targets`, `begin`, `describe`, `files`, `run`). `projectfiles.js`: `projectKeys`, `projectParts`, `projectZip`.
Styles: the `.fe-xw*` block in `editor.css`.

**Rules and gotchas.**
- The Files tree is read back from `readZip` of the bytes Export would write; the preview and the click share one build.
- Frames mode shows Figures only. Project and Slides show only where the host lends the ZIP.
- Author is remembered only when "Remember on this device" is ticked (Blake's default of PX1.4, to confirm).
- Figure files are named `<id>_schematic`, `<id>_slide`, `<id>_timing_03` etc. (`filenames.js`, NB1); ZIP names are unchanged.
- Ctrl+Enter exports; Enter in a field does not. Focus returns to the Export button.
- `ui.css` is not loaded on editor pages, so style in `editor.css`. Keep `.fe-export-*`: the import window uses it.
- Changing the DOM breaks old browser scenarios (`exportwin`, `projectZip`, `menus`, `exports`, `frames`): update them.
- Per-figure Copy and Export go through the shared `createExports` (SCH2); the window's provider is unchanged.
- New strings need no approval: put them in the module's strings.md, which Blake edits (STR1).

**Tests.** `quarto run tools/schematic-editor/test/run.js` (`exportdialog.test.js`, `projectfiles.test.js`,
`projectimport.test.js`); browser scenarios `exportwin`, `projectZip`.
