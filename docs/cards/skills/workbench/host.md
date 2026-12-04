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
verified: fa696c6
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


**Layout.** Split view, rail and flyout, and width-driven layout (WB2.2 to WB2.4): see `skills/workbench/layout`.
