---
id: skills/workbench/host
kind: skill
owner: builder-editor
covers:
  - tools/workbench/index.qmd
  - tools/figure-editor/src/index.js
  - tools/shared/src/handoff.js
  - tools/shared/src/openurl.js
needs: [skills/editor-core, skills/checks]
verified: e93f6b0
---

# Workbench host

**What it is.** The page that mounts the Figure Editor's code with the tabs Schematic Editor, Timing Diagram, Simulator, Function, State machine, SystemVerilog, Block Diagram and Slide over one shared circuit and one Export menu. Algebra is a view inside Function. Each section is its own module instance; the host never copies logic.

**Architecture.** `tools/workbench/index.qmd` loads each tool's CSS and calls `mount` from `tools/figure-editor/src/index.js`. `?open=` takes a file of this site (`openurl.js` refuses other origins and schemes); `?open=sim-examples/<id>` opens a Simulator example. `handoff.js` carries a standalone tool's state into the Workbench through one localStorage entry, read once.

**Rules and gotchas.**
- `?domain=` and `?mode=` (`tools/figure-editor/src/domains.js`, EMB1.3 to 1.5) filter the tabs to a domain (Digital, Analog stub, System) and a mode; the host adds a mode selector and "Get embed code". Editor core facts: `skills/editor-core`.
- Look (Blake, 2026-12-02): understated, old-school, academic; square corners, hairlines, no shadows; nothing that reads as generated UI. Roles only (`$role-*`, `--fig-*`).
- New on-screen strings are unapproved; list them in your Status cell.
- Circuit file is `circuit/0.4`; the symbol pack is pinned (`skills/schematic/symbol-pack`).
- Simulator to Timing (WAVE1B): the host mounts the Simulator with `options.sendToTiming`; `tools/schematic-editor/src/sendtiming.js` does `timing.load("trace", text)` then selects the Timing tab. No trace: status message, nothing loads. The helper resolves true on success, false on every error path (message still shown); the pane may use it.
- An embed (`?embed`) uses `embed/*` storage.
- The tool's `destroy()` is the Figure Editor's (`lifetime.js`). A browser that refuses storage still mounts (SAVES1).

**Tests.** `quarto run tools/figure-editor/test/run.js`; `quarto run tools/shared/test/run.js`


**Layout.** Split view, rail and flyout, and width-driven layout (WB2.2 to WB2.4): see `skills/workbench/layout`.
