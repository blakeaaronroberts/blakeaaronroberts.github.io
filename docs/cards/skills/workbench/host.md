---
id: skills/workbench/host
kind: skill
owner: builder-editor
covers:
  - tools/workbench/index.qmd
  - tools/figure-editor/src/index.js
  - tools/figure-editor/src/workbench.js
  - tools/figure-editor/src/domains.js
  - tools/shared/src/handoff.js
  - tools/shared/src/openurl.js
  - tools/figure-editor/src/tofsm.js
needs: [skills/editor-core, skills/checks]
verified: wb3d
---

# Workbench host

**What it is.** The page that mounts the Figure Editor's code as one Workbench: one page, one tab bar, one set of saved work. Circuit tabs: Schematic, Timing, Simulator, Function, State machine, SystemVerilog, Solver, Number systems, Slide. System tabs: Requirements, Interface, Block Diagram, Document, Slide. A Circuits/Systems switch shows one tab set and hides the other. Each section is its own module instance; the host never copies logic.

**Architecture.** `tools/workbench/index.qmd` loads each tool's CSS and calls `mount` from `tools/figure-editor/src/index.js`. `?open=` takes a file of this site (`openurl.js` refuses other origins and schemes); `?open=sim-examples/<id>` opens a Simulator example. `handoff.js` carries a standalone tool's state into the Workbench through one localStorage entry, read once.

**Rules and gotchas.**
- Tab sets (BUG13): `WORKBENCHES` in `domains.js` holds the two lists. Circuits: figure, timing, sim, function, fsm, sv, spice, waveforms, solver, numbers, slide. Systems: requirements, interface, blocks, document, slide (Slide is in both). `workbench.js` builds the switch (two buttons, `fe-wb` group, first in the tab bar) and only hides the other set's tabs. Storage is the same for both.
- The switch follows the tab in view: `?view=`, a saved layout, Alt+PageDown, an opened project or a layout preset on a Systems tab switches to Systems.
- Opened project: `workbenchForProject` picks the set. Any circuit, timing or FSM part means Circuits; a diagram, requirements or document-generator part alone means Systems; no part keeps the current set. The host calls `choose` (`index.js`, `onProject`).
- Placeholders: `PLACEHOLDERS` in `domains.js` lists SPICE and Waveforms (`kindOf`). `shell()` takes only the real sections (`REAL`, `index.js` line 37), so placeholder tabs are not in the tab bar. Delete a placeholder's entry when its tool ships.
- Bare URL: no remembered domain. The page opens the Schematic tab, or the saved view, or the tab named by `?view=`. The old `figure-editor/domain` key is not read. `?view=blocks` or `interface` opens a System tab.
- Old `?domain=` (old embed links only): `legacyDomain` reads it; `storageFor(domain, true)` picks `embed/figure-editor/<domain>/` for an embed. An old `?domain=system` opens on the diagram (`index.qmd`). Non-embed pages ignore `?domain=` and always use `figure-editor/`.
- Storage: one key set. Pages use `figure-editor/`; embeds use `embed/figure-editor/`. Module keys sit under the prefix (`MODULE_STORAGE` in `domains.js`: `block-diagram/` and `interface-definition/` share one document, `fsm-editor/`).
- Old saved work comes over once, nothing is deleted: `adoptSystemDiagram` copies `figure-editor/system/block-diagram/source` to `figure-editor/block-diagram/source`; `adoptAnalogCircuits` adds `figure-editor/analog/` circuits to the saved list. Both run in `mount` only when no `storage` option is given (`index.js` lines 153-157).
- Embed rule: an embed (`?embed`) uses `embed/*` storage, no migration, no hand-off. It has no domain tab filter; the switch and `?view=` decide the tabs shown.
- Look (Blake, 2026-12-02): understated, old-school, academic; square corners, hairlines, no shadows; nothing that reads as generated UI. Roles only (`$role-*`, `--fig-*`).
- New on-screen strings are unapproved; list them in your Status cell.
- Circuit file is `circuit/0.4`; the symbol pack is pinned (`skills/schematic/symbol-pack`).
- Simulator to Timing (WAVE1B): the host mounts the Simulator with `options.sendToTiming`; `tools/schematic-editor/src/sendtiming.js` does `timing.load("trace", text)` then selects the Timing tab. No trace: status message, nothing loads. The helper resolves true on success, false on every error path (message still shown); the pane may use it.
- Open in FSM Editor (WB3d, `tofsm.js`): a tab-bar button (not System, not an embed). It reads the circuit with `readMachine` first; a circuit that is not a machine gets a sentence and nothing is stored or shown. The FSM tab present: `app.loadFsm` loads it in place and selects the tab. No FSM tab: the circuit goes into the hand-off store and the page goes to `/tools/fsm-editor/?handoff=1` (its loader reads it once). A selected SystemVerilog source is not handed over yet (needs an `index.js` export from the FSM Editor).
- An embed (`?embed`) uses `embed/*` storage.
- The tool's `destroy()` is the Figure Editor's (`lifetime.js`). A browser that refuses storage still mounts (SAVES1).
- Note: `shell()` must provide `data-slot="right"` for the Selection pane (SHELL5).

**Tests.** `quarto run tools/figure-editor/test/run.js`; `quarto run tools/shared/test/run.js`

**Layout.** Split view, rail and flyout, and width-driven layout (WB2.2 to WB2.4): see `skills/workbench/layout`.
