---
title: "Batch PX1.5"
doc-type: batch
repo: blakeaaronroberts.github.io
---

### PX1.5: intent

Slides "Open deck" and "Save deck" read and write the `deck/` part of a project ZIP with the shared reader. Plan: `proposals/px1-project-import-export-plan.md`.

### PX1.5: status 2026-12-04

In review on `px1-5` (95d32fe), not merged.

- `tools/slides/src/bundle.js`: `openDeckZip` reads with shared `readZip` and `checkProject` (hashes, names, versions). A ZIP with `project.json` opens its `deck/` part; one without (M2.6) opens as before. `buildDeckZip` now writes a project (`project.json`, then `deck/...`, tool `slides`, name `deck`).
- An opened project keeps its other files, role and order, its name, tool, author and date; Save writes them back unchanged (`deck.project`, before and after the deck). Unread `deck/` files are kept too.
- Refusals: a bad ZIP throws the shared `ZipError` (code and message from `zip-read.js`); a bad project throws the project reader's code (`hash-mismatch`, `unsafe-name`, `no-manifest`...) or `no-deck`. Limits are the shared ones, unchanged.
- Tests: new `px15.test.js` (7: project round trip byte for byte, other files untouched on a changed save, author/date kept, deck ZIP opens as a project, M2.6 ZIP opens, refusal codes, bomb and entry limits). Slides 67, shared 213 pass; privacy scan clean. Browser (port 4376): project opened, saved bytes equal the original; bad ZIP shows the refusal at 375 dark; no horizontal scroll.
- Not done: M2.6 deck ZIPs (no `project.json`) are not opened as a project by the Workbench (shared `openProject` needs the manifest); files in a project that are unlisted or have an unknown role are not written back; unknown manifest fields are dropped on save. Full browser scenario run not made (Slides-only change, no Workbench files touched).
- Unapproved UI strings: "The other {n} file(s) of the project are kept when you save."; "This project has no deck: there is no deck/deck.md in it."; "The project is format {x}, newer than this tool reads; saving writes the current format and may drop what it does not know."; "Not kept: {n} file(s) not listed in project.json."; plus the shared reader's refusal texts, shown as "Could not open the ZIP: {msg}".
