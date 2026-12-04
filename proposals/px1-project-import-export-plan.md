# PX1 plan: import a whole project, a professional export window

Plan only, 2026-12-04, branch `px1-plan`. Nothing here is built or approved. Read: Blake's notes (lines 9 and 10), the core and editor
cards, `workbench-ui.md`, the M2 plan (deck folder and ZIP, M2.6), the WB2 plan, and the code: `schematic-editor/src/app.js`
(storage keys, `projectDialog`, `downloadProject`), `figure-editor/src/zip.js`, `slides/src/app.js`. All UI strings are unapproved.

## 1. What a project is

One circuit and everything the Workbench holds about it. Today these are separate browser-storage keys under the host prefix
`figure-editor/` (the Schematic Editor page uses `schematic-editor/`; an embed uses `embed/...` and is never exported).

| Part | Storage key or source | In a project | File in the ZIP |
|---|---|---|---|
| Circuit, with frames and slide (`groups.slide`) | `autosave` (`circuit/0.4`) | yes | `circuit.json` |
| Timing diagram | `timing-diagram/source` (WaveDrom JSON) | yes | `timing.json` |
| Timing diagram as sent to the schematic | `timing-diagram/send` | no: rebuilt from `timing.json` | none |
| Truth table as entered by hand (INT2) | `truth-table` | yes, if present | `truth-table.json` |
| Simulator setup | `simulator/...` | yes, after PX1.1 reads its keys | `simulator.json` |
| Layout and view settings (tab, panes, split) | `options` | yes, optional | `settings.json` |
| Earlier saves (last 20 versions) | `saves` | no by default; a checkbox | `history/` |
| Slides deck, sources and images | `slides-draft-v1` plus the M2.6 deck folder | yes, if a deck is open | `deck/deck.md`, `deck/sources/`, `deck/images/` (exactly M2.6's layout) |
| Figures, report, SystemVerilog, CSV | made by Export | for reading only | `figures/`, `report.tex`, `code/`, `data/` |
| Author name | `report-author` | only if typed in the window and ticked | in `project.json` |
| Tour seen, private theme, embed keys | various | never | none |

The Toys and logic pages (Number systems, K-map, Analyzer) keep their state in the page address, not in a project; out of scope.
Derived files (SVG, PNG, LaTeX, SV, CSV) are never read back: import rebuilds them from the data files.

## 2. Format: recommendation

**A ZIP holding `project.json` (a manifest) and the files above. Open it zipped; never unpack it to disk.** The Workbench already
writes a ZIP ("Download project", `zip.js`); PX1 makes that ZIP the project and adds a reader.

`project.json`: `{"format": "project/0.1", "tool": "workbench", "name", "files": [{"path", "role", "bytes", "sha256"}], "author"?, "date"?}`.
Roles: `circuit`, `timing`, `truth`, `simulator`, `settings`, `history`, `deck`, `source`, `image`, `derived`. Each data file keeps
its own format and version (`circuit/0.4`, WaveDrom), so no module's format changes.

| | ZIP with manifest (recommended) | One `project.json` linking files | One `project.json`, contents inline |
|---|---|---|---|
| Browser can open it | yes: one file picked | no: a page cannot resolve names beside a picked file; needs a multi-select or a folder picker (not in Firefox or Safari) | yes |
| Reads in a text editor, diffs in git | the folder form does; the ZIP does not | yes | yes, but one large file; images need base64 |
| One file to email or attach to a course page | yes | no | yes |
| Figures and report beside the data | yes | no | no |
| New code | ZIP reader (inflate via `DecompressionStream`), manifest check | folder reader, relative links | JSON check only |
| Fits M2.6 deck ZIP | same container | no | no |

Also accepted, no extra format: a bare `circuit.json` (today's Open), and the same files as a folder through the multi-select
picker (the reader treats picked files as a ZIP's entries). Stored (uncompressed) entries are written, as `zip.js` does; the reader
also inflates deflated entries so a ZIP made by an archiver opens.

## 3. Import flow

Entry: File menu "Open project" and a drop on the Workbench (the Slides "Open deck" uses the same reader).

1. **Read, no side effects.** Limits: 50 MB file, 500 entries, 20 MB per entry, 100 MB expanded, expanded size at most 100 times the
   packed size per entry. Refuse names that are absolute, contain `..`, a drive letter or a NUL, duplicate names, nested ZIPs, and
   encrypted or multi-disk archives. Nothing is executed or inserted as HTML; names are shown as text.
2. **Check.** `project.json` present and parseable; `format` major known; every listed file present with matching `sha256` and size;
   every file with a role is parsed by its own loader (circuit by the `circuit/0.4` reader, pack pin compatible; WaveDrom by the
   timing parser; deck as text). An older minor or `circuit` version is migrated by the tool's existing path; a newer one is refused.
3. **Review window** (same shell as Export, section 4): the contents as a list, one row per part (circuit "full-adder, 5 parts", timing,
   deck "17 slides", settings) with a check box and a status: ready, migrated from an older version, or refused with a reason.
4. **Conflicts.** Compared with what is open now (autosave non-empty and different, an open deck, timing source):
   - *Replace current:* the current circuit is first written to `saves` (one Undo-able step, "Restore" lists it).
   - *Keep current, open the project as a new figure:* current goes to `saves`; the project becomes the open one.
   - *Choose per part:* e.g. take the project's timing diagram only.
   - *Cancel:* nothing changes. Default focus is Cancel when something would be replaced.
5. **Apply, all or nothing.** Values are staged, the old values kept in memory, then written; any storage error (quota, blocked) restores
   the old values and shows the reason. The Workbench then loads through its normal `load` path, so Undo history starts clean and the
   frame, tab and pane state come from `settings.json` if ticked.

**Refusal path.** A `role="alert"` message in the window, plain and specific, one reason per line, no part loaded, a "Choose another
file" button: not a ZIP; not a project (no `project.json`, shown with the names found); format "{x}" is newer than this tool reads;
file "{name}" changed since it was written (hash); unsafe name "{name}"; over the size limits; circuit file not readable ("{reason}").
A project with one bad optional part (e.g. timing) opens the rest and lists that part as skipped, never silently.

## 4. Export window

Replaces the dialog of `app.js` (`.fe-export-dialog` plus the separate `.fe-project-dialog`) with one window, built from E2 parts
(`.ui-panel`, `.ui-tabs`, `.ui-btn`, `.ui-kbd`) and roles only (`--role-surface`, `--role-rule`, `--role-ink`, `--role-accent`,
`--role-muted`), square corners, hairline rules, no shadow, light and dark by role. Title "Export" (or "Export frames").

- **Left, "What":** a vertical list (`role="tablist"`): Project, Figures, Hardware, Data. Project is first and the default.
- **Middle, "Contents":** for the chosen target, grouped check lists with each item's size and, when unavailable, the reason in text
  (as today: "A K-map shows 2 to 4 inputs; this design has 6."). "Select all", "Select none".
- **Options (Project):** formats SVG and PNG (300 dpi); frames: current or all; include settings; include earlier saves (off);
  include deck (on, if open). Details: title, course, date, description, author with "Remember on this device" (off).
- **Right, "Files":** a tree built from the manifest as it would be written, with sizes and a total, and a thumbnail of the selected
  figure (the circuit at the current frame, in `--fig-*` roles). Built when the window opens; thumbnails drawn on selection.
- **Foot:** one summary line ("14 files, about 310 kB"), Cancel, Export. Export is a primary `.ui-btn`; busy state "Writing..." with
  a progress line; result goes to the status line ("Wrote full-adder.zip, 14 files; not included: SystemVerilog").
- **Keyboard:** native `showModal` (focus held, Esc closes, focus returns to the Export button). Up/Down move in the target list and
  choose on focus; Tab walks Contents, Options, Files, foot; Space toggles; Ctrl+Enter exports from any field (Enter alone exports only
  from the foot, never inside the description). All new keys go in Keys, checked against `KEYS`.
- **375 px:** full-screen sheet; targets become a row of tabs (44 px, scrolls sideways); Contents then Options in one column;
  the Files tree collapses to a disclosure "Files (14, 310 kB)"; the foot is fixed with 44 px buttons; no horizontal scroll.
- **Import reuses the shell:** the same frame, with "Contents" showing parts and status (section 3).

## 5. Privacy checks

- Project files hold no local paths, machine names, time zones or usernames; the date is only what the person typed; `tool` is a name
  and version. Test: build a ZIP from each example and from a circuit with a timing diagram, then run the repository's privacy scan
  (phone, email, `C:\`, `/Users/`, institution words) over every entry, including inside JSON and `report.tex`.
- The author name is written only if typed and, for next time, remembered only if ticked (today's `report-author` is saved
  silently; PX1.4 changes that: **behaviour change to approve**).
- Other tools' keys (`embed/`, tour, theme) are never read. The project is built from a named list of keys, not a sweep of storage.
- No network: the file is read in the page; nothing is uploaded.
- No student data (core rule): not written by any tool, so none to remove; the review window shows exactly what a ZIP holds.
- Import: text is set by `textContent`, SVG and PNG inside a ZIP are ignored, nothing is evaluated, limits in section 3.

## 6. Batches

| ID | Role | Contents | Tests (first) | Files touched |
|---|---|---|---|---|
| PX1.1 | editor | `shared/src/project.js` (manifest, build, check), `zip-read.js` (inflate, limits); the Simulator's keys listed | Round trip; hash mismatch; zip-slip, duplicate, encrypted, bomb, truncated; stored and deflated entries (fixture from an archiver); newer and older version; boundary test | new shared files and tests only |
| PX1.2 | editor | `downloadProject` writes the project (today's files plus `project.json`, `settings.json`, `simulator.json`, `truth-table.json`); adds empty hooks for Open project and the new window | ZIP of `full-adder` equals today's files plus manifest; privacy scan over the ZIP; no `report-author` unless ticked | `schematic-editor/src/app.js` (export region, hooks) |
| PX1.3 | editor | Import: reader wired to the Workbench, review window, conflicts, staged apply, refusal path, drop target | Each refusal reason; replace puts the old circuit in `saves`; storage failure restores; export then import equals the same state; browser scenario `projectimport` (light 1280, dark 375, keyboard only) | new `import.js`, `import.css`; File menu entry in `figure-editor/src/menus.js` |
| PX1.4 | editor | The Export window (section 4) over the PX1.2 writer; Keys lines; tour text unchanged | Window scenario `exportwin`: targets by arrows, Ctrl+Enter, focus return, no horizontal scroll at 375, file tree equals the written ZIP names; light and dark screenshots | new `export-dialog.js`, `editor.css` export block; replaces the dialog markup in `app.js` |
| PX1.5 | slides | "Open deck" and "Save deck" read and write the `deck/` part with the same reader; a Workbench project with a deck opens Slides on it | Deck in a project round trips byte for byte; deck ZIP from M2.6 opens as a project | `tools/slides/src/*` |
| PX1.6 | reviewer-security, then scribe | Report-only review of the reader and limits; Scribe writes the format page and README stubs | Review findings; fuzz list kept in the batch file | none (report), `docs/` |

**Order.** PX1.1 first (no shared files; can run now). PX1.2 next. Then PX1.3 and PX1.4 in parallel: disjoint files once PX1.2 has
left the two hooks in `app.js`; each keeps its edits out of `app.js`. PX1.5 after M2.6 and PX1.1, parallel with PX1.3 and PX1.4
(Slides files only). PX1.6 last. Against other work: `app.js` and `editor.css` are also edited by WB2.2 to WB2.4, E2.5 and E3;
run PX1.2 and PX1.4 in sequence with them (as D5 does), and build PX1.4 on E2's `ui.css` so the window is restyled once.

## 7. Unapproved strings (proposed)

"Open project", "Export", "What", "Contents", "Files", "Project", "Figures", "Hardware", "Data", "Select all", "Select none",
"Remember on this device", "Include earlier saves", "Replace current", "Keep current, open as new", "Choose per part", "Choose another file",
"{n} files, about {size}", "Writing...", "Not a project: no project.json (found: {names}).", "Format {x} is newer than this tool reads.",
"File {name} changed since it was written.", "Unsafe file name: {name}.", "Skipped: {part} ({reason})."

## 8. Risks

- The deflate reader leans on `DecompressionStream("deflate-raw")` (current Chrome, Firefox, Safari); older browsers read only stored entries and say so.
- The Simulator's saved keys are not yet inventoried; PX1.1 lists them before the manifest is frozen.
- Saved view settings refer to WB2 panes and tabs; a project from before WB2 maps through WB2's migration or is skipped.
- A deck in a project depends on M2.6's folder layout staying as planned.

## 9. Decision for Blake

**Container.** A ZIP holding `project.json` plus the files, opened zipped (recommended: one file, works in every browser, the Workbench
already writes it, same as the deck ZIP); or a single self-contained `project.json` with everything inline (easiest to read and diff,
but no figures or report beside it, and images become base64)?
