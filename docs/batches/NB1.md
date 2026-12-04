# NB1: Blake's "Other small tasks" (Schematic Editor)

Branch `nb1` (worktree `site-nb1`), not merged. Source: `docs/NOTES_FROM_BLAKE.md`, "Other small tasks".

## Status of each item (checked on main first)

| Item | On main | Now |
|---|---|---|
| `_schematic`, `_slide` and so on on every export | Missing: view `_slide` was `-slide`, schematic had no suffix, frames had none | Done for figure exports (see below) |
| E opens the Elements pane | Missing | Done (`hotkeys.js`, `commands.elements`, Keys list row) |
| Selecting a tag or port opens its Selection pane | Only elements opened it | Done for elements, ports and free labels ("tag" read as the free label; `edit.js` `opensSelectionPane`) |
| Connected port or element stays connected when moved | Wires on pins and ports: done (WIRE1). Missing: a port on a pin tip stayed behind when its element moved; a port tapped on a wire run was left off the run when the wire reshaped | Done (`moveSelection`, `followPortTaps` in `doc.js`) |
| Double-click a port or tag opens the edit pop-up | Missing | Done (text box on the canvas, `edit.js`) |
| Double-click an element opens a block-label pop-up | Missing | Done for plain elements and drawn blocks. A module's block still opens on double-click (F22.2) |
| Click the title to edit the project name; drop the Figure pane | Missing | Not built: see decision |

## File names

`<id>_schematic.svg|png`, `<id>_slide.svg|png`, frames `<id>_schematic_03.svg`, `<id>_slide_03`, `<id>_timing_03`,
all frames on one slide `<id>_frames_slide.svg|png`, slide region `<id>_slide_<region>`, `<id>_truth_table.tex`.
Not changed: the project ZIP `<id>.zip` and `<id>-slides.zip` (the browser scenarios pin them), the circuit `.json`,
SystemVerilog and data files (named by their modules), and the Timing view's own `timing-diagram.svg|png` (the name is set inside
`tools/timing`; it needs a file-name argument there).
Three assertions in `tools/figure-editor/test/browser/scenarios.js` (lines 2261, 2286, 2358) follow the new names.

## Decisions for Blake

1. Title edit: the top-left title is the shared shell's tool name, not the project name. Showing and editing the project there, and
   removing the Figure pane (`fe-id`, `fe-title`, which scenarios use), changes the shell for every tool. Build it as its own batch?
2. Should the ZIP names and the Timing view's file name also take the suffixes?
3. Does "tag" mean the free label, or the level tag?

## Tests

- `test/nb1.test.js`: 10 new tests, written first (failed on missing modules). Schematic Editor 513 pass; timing 131, figure-editor 96, shared 221.
- `sri.js --check` clean; one full render; privacy scan clean.
- Not run: the browser scenarios, and light/dark screenshots (no new visible controls; the E key, the box on double-click and the pane opening are untested in a browser).

## New strings (unapproved)

- Keys list: "E: Open the Elements pane".
- Status: "Elements: choose a part to place it."; "The Elements pane belongs to the Schematic view."
- Box names: "Port label", "Label", "Block label"; status "<name> changed."
