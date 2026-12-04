---
title: "Batch PX1.4"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### PX1.4: intent

A more professional Export window in the Workbench, over the PX1.2 project writer (Blake's note: "We need a more professional looking export window."). Plan: `proposals/px1-project-import-export-plan.md` section 4.

### PX1.4: status 2026-12-04

In review on `px1-4`, not merged.

- New `tools/schematic-editor/src/export-dialog.js`: a generic window (targets by Up and Down, Contents, Options, a Files tree, a size line, Cancel and Export). `app.js` supplies the provider (describe, files, run). Pure helpers (`formatSize`, `summaryLine`, `fileTree`, `nextTarget`, `targetList`, `rememberedAuthor`) are DOM-free and tested.
- Targets: Project (the PX1.2 ZIP), Figures, Hardware, Data. Frames mode shows Figures only, titled "Export frames".
- The old export and project dialogs and their listeners are removed from `app.js`. `export` and `framesexport` without a format, `projectzip` and `exportwindow` open the window. `openproject` (PX1.3) is unchanged.
- The Files tree is read from `readZip` of the bytes that Export would write, with one build shared by the preview and the click, so the tree equals the written ZIP names by construction.
- Ctrl+Enter exports from anywhere in the window; Enter alone in a field does not. Focus returns to the Export button after Export or Esc. Narrow screens (640 px and below) get a full-screen sheet, targets as a 44 px tab row, and Files as a disclosure.
- Styles: `.fe-xw*` block in `editor.css`, roles only, square corners, hairlines, no shadows. The old `.fe-export-*` rules stay, because the PX1.3 import window uses them.
- Two Keys lines added: "Ctrl+Enter" and "Export window: Up, Down". Tour text unchanged.
- Fixed while testing: the `el` helper rendered a null child as the text "null" next to each item size. Null and false children are now skipped, and the scenario checks for it.
- Tests: `exportdialog.test.js` (7). Suites: shared 214, schematic-editor 492, figure-editor 96, timing 131, all passing. Scenario `exportwin` (light 1280, dark 375: targets by arrows, tab semantics, no horizontal scroll, 44 px tabs, tree equals ZIP names, Ctrl+Enter, focus return, Enter alone, author remembered only when ticked, Hardware lists the `.sv`, no stray "null") passes. The three older export and project-zip checks were updated to the new DOM. Privacy scan clean.
- Full browser run (port 4466): all pass except baseline `fnbuild` light 1280; `marks` (cla-chevron) was a load flake and passes alone. It also found two real breaks, now fixed: scenario `projectZip` clicked a button inside the removed dialog, and the tab-bar ⋯ menu (`tools/figure-editor/src/menus.js`, Function items) clicked buttons in the removed dialog. The menu now runs a new `exportfunction` command in `app.js`. After the fix `menus`, `projectZip`, `exportwin`, `exports`, `wbmachine`, `frames` pass; suites and privacy scan re-run clean (figure-editor 96, schematic-editor 492).
- Commits on `px1-4`: 7594f24, 9c2d1f1.

Behaviour change (the plan's "to approve"; taken as approved by default, Steward to log): the author name is remembered only when the person ticks "Remember on this device". Before, it was saved silently. Unticked, it is not stored and any stored value is removed.

Deviations:

- E2 `ui.css` is not loaded on editor pages, so the window is styled in `editor.css`.
- The Figures, Hardware and Data trees list names; sizes are shown for text files only, and Figures shows no sizes. The thumbnail shows only the project's svg or png files.

Not done: the plan's format and frame options and an "include deck" option for Project, because the writer does not support them yet.

Unapproved strings: "Export", "Export frames", "What", "Contents", "Options", "Files", "Files (n, size)", "Project", "Figures", "Hardware", "Data", "Select all", "Select none", "Remember on this device", "Include layout and view settings", "Include earlier saves", "Format", "SVG", "PNG, 300 dpi", "This view (Schematic/Slide/Timing diagram)", "All frames (n)", "No frames yet.", "The Slide section is not on this page.", "Writing...", "Writing the project...", "Working out the files...", "Could not list the files ({reason}).", "Wrote {name}.zip, {n} files; not included: {list}.", "{n} files, about {size}", "No files", "Not included: ...", the option labels "Title", "Author", "Course", "Date", "Description", "Close", and the two Keys lines above.

Choice for Blake: the author name is now remembered only if ticked (previously silent). Keep that default, or restore silent saving?
