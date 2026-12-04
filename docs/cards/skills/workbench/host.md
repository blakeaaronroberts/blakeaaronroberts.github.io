---
id: skills/workbench/host
kind: skill
owner: builder-editor
covers:
  - tools/workbench/index.qmd
  - tools/figure-editor/src/index.js
  - tools/shared/src/handoff.js
  - tools/shared/src/openurl.js
needs: [skills/checks]
verified: 3179310
---

# Workbench host

**What it is.** The page that mounts the Figure Editor's code with Figure, Function, SystemVerilog, Algebra and Simulator sections over one shared circuit and one Export menu. Each section is its own module instance; the host never copies logic.

**Architecture.** `tools/workbench/index.qmd` loads each tool's CSS and calls `mount` from `tools/figure-editor/src/index.js`. `?open=` takes a file of this site (`openurl.js` refuses other origins and schemes); `?open=sim-examples/<id>` opens a Simulator example. `handoff.js` carries a standalone tool's state into the Workbench through one localStorage entry, read once.

**Rules and gotchas.**
- Look (Blake, 2026-12-02): understated, old-school, academic; square corners, hairlines, no shadows; nothing that reads as generated UI. Roles only (`$role-*`, `--fig-*`).
- New on-screen strings are unapproved; list them in your Status cell.
- Circuit file is `circuit/0.4`; the symbol pack is pinned (`skills/schematic/symbol-pack`).
- An embed (`?embed`) uses `embed/*` storage.

**Tests.** `quarto run tools/figure-editor/test/run.js`; `quarto run tools/shared/test/run.js`

**Split view (WB2.2).** One module is in view (the tab); a layout preset or the Split menu on the tab bar adds a second, never more. Pure state is in `tools/figure-editor/src/tabs.js` (`orientationFor`: side by side from 1024 px, stacked below or by choice, one module under 600 px; `clampRatio` 20 to 80; `dividerKey`; `migrateLayout` also returns `ratio`). The editor (`app.js`, `setWorkspacePanes`) lays the pair out in `.fe-stack` with `--fe-stack-cols` or `--fe-stack-rows` and a `.fe-divider` (role `separator`; drag, arrows, Home and End, double click for 50). Shares stay in `workspacePanes`, the choice in `opt.splitChoice`; `data-split` and `data-split-choice` on `.fe` say what is shown. Commands: `split`, `closesplit`, `openbeside <key>`, `splitorient auto|side|stacked`, `layoutsimulate`; Ctrl+\ toggles. Browser scenario `wbsplit`.

**Rail and flyout (WB2.3).** On the Workbench the left column is a 44 px icon rail plus a flyout. Pure state is in `tools/schematic-editor/src/rail.js` (DOM-free; `normalizeRail`, `togglePane`, `flyoutLayout`, `hideOrRestore`, `resizeKey`, `RAIL_ICONS`; width 160 to 480 px, step 16). A pane's open state is its `<details open>` (a `toggle` listener records it, so code that sets `.open` still works); a non-details pane such as `.fe-timing-controls` uses `data-open`. Elements and Selection stack; document panes (`name="fe-doc"`) open one at a time. Keep open is the default from 1024 px and the flyout pushes the module; otherwise it lies over the module, is opaque, and closes on a pointer-down in the module or on Escape. Ctrl+B shows or hides it, Dock right mirrors the rail and flyout, under 600 px there is no rail, and the Simulator (no panes) has no rail and starts at left 0. Saved in `opt.rail` (open panes, keep, dock) and the pane width. Rail behaviour keys on `parts.tabs` and `data-rail` on `.fe`; the standalone Schematic Editor page has the same rail at every width (WB2.4); there is no ⋯ sheet there, so under 600 px the flyout starts closed and lies over the canvas (`data-sheet` on `.fe` marks a host with the sheet). Browser scenario `wbrail`.

**Width follows the box (WB2.4).** Layout rules in `editor.css` read `data-fit` on `.fe` (`narrow` under 600, `compact` under 900, `medium` under 1024, else `wide`; `fitFor` in `rail.js`, set from the editor's own width in `railSync`), not window media queries, so a drawer or a 640 px container lays out as it is wide. Only dialogs keep viewport media queries. Not a CSS `@container`: it needs a wrapper element around the fixed-position `.fe`. The toolbar groups carry `data-tb` and `TOOLBAR_VIEWS` in `tabs.js` says which module shows them (Tool, Edit, History, Clipboard and Grid on the Schematic only; View also on Slide); `setView` hides the rest. When the flyout starts or stops pushing, a camera still at its fit is fitted again once (`needsRefit`, `view.refit()`). Scenario `wbcontainer`.
