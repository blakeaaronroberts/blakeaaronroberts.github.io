---
title: "Batch PX1.3"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### PX1.3: intent

The Workbench opens a project ZIP (written by PX1.2) safely: a review window, a choice per part, staged apply, a refusal path and a drop target. Plan: `proposals/px1-project-import-export-plan.md`.

### PX1.3: status 2026-12-04

In review on `px1-3`, not merged.

- DOM-free: `tools/schematic-editor/src/projectimport.js` (`reviewProject`, `applyProject`, `circuitChecker`). Reading is the shared `project.js` and `zip-read.js` (limits, names, hashes).
- UI: `src/projectimport-ui.js` (window, drop target), wired in `app.js` (Open project button, `commands.openproject`, hidden file input; removed outside the Workbench). Styles in `editor.css` (roles only).
- Fixed: shared `project.js` `toBytes` turned a Blob into empty bytes. It now reads a Blob, ArrayBuffer and typed-array view (test added); the workaround in `projectfiles.js` is gone.
- Refusals: not a ZIP, no `project.json`, newer major, unknown format, hash mismatch, unsafe name, size limits, truncated, circuit missing or unreadable. A newer minor opens with a note. A bad optional part is skipped with its reason; nothing is silently dropped.
- Apply: the chosen parts are written all or none; a storage failure puts every key back. The replaced circuit (the one on screen) goes to the top of `saves` (at most 20), so Restore finds it. The circuit is then loaded with a clean Undo history; timing, truth table, simulator scenario and the simple view settings are applied live.
- Tests: `projectimport.test.js` (21: each refusal reason, replace puts the old circuit in `saves`, storage failure restores for `false` and throw at each write, export then import equals the same state, review writes nothing); shared 214, schematic-editor 485, figure-editor 96, timing 131, all passing. Browser scenario `projectimport` (light 1280, dark 375, keyboard only: refusal, review, Cancel focus, drop, Replace current, old circuit in `saves`) passes.
- Privacy scan clean.
- Not done: Deck, source and image files are listed as skipped (Slides opens decks in PX1.5). Settings apply live only for view, grid, canvas, export theme and the level and timing marker options; other keys are saved and take effect on the next open.

Unapproved strings: "Open project" (title), "Open project…" (toolbar button and its tip "Open a project ZIP written by Download project"), "Replace current", "Open", "Cancel", "Choose another file", "{file} was not opened. Nothing was changed.", "Replaces: {parts}. The earlier circuit is kept in Restore.", "Skipped: {reason}", "Skipped: {part} ({reason}).", "Circuit file not readable ({reason}).", "The project holds no circuit file (circuit.json).", "Format {x} is newer than this tool reads; the parts it knows are opened.", "Could not store {part} in this browser (storage may be unavailable or full). Nothing was changed.", "Could not read the file ({reason}).", "Opened project {name}: {parts}. The earlier circuit is in Restore.", part titles (Circuit, Timing diagram, Truth table, Simulator setup, Layout and view settings, Earlier saves, Slides deck), "not opened by the Workbench yet", "not a file this tool reads", "entered by hand", "view settings", "WaveDrom source", "scenario", "{n} earlier save(s)", "opened from an older circuit version", "replaces what is open". Strings from `project.js` (e.g. "Not a ZIP file.", "File {name} changed since it was written.", "Unsafe file name: {name}.", "Over the size limits.") are also unapproved.

Choice for Blake: the plan's "Keep current, open as new" is dropped. With one circuit it equals Replace current (the old one goes to Restore), and the per-part boxes cover "Choose per part". Keep it so, or say what else it should mean.
