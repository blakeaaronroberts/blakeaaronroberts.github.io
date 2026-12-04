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
