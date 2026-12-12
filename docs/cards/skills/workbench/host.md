---
id: skills/workbench/host
kind: skill
owner: builder-editor
covers:
  - tools/workbench/index.qmd
  - tools/figure-editor/src/index.js
  - tools/shared/src/handoff.js
  - tools/shared/src/openurl.js
  - tools/figure-editor/src/tofsm.js
needs: [skills/editor-core, skills/checks]
verified: wb3d
---

# Workbench host

**What it is.** The page that mounts the Figure Editor's code as one of three workbenches over one circuit per domain: Digital (Schematic, Timing, Simulator, Function, State machine, SystemVerilog, Slide), Analog (Schematic with the digital symbol pack, SPICE and Waveforms placeholders, Slide) and System (Requirements placeholder, Block Diagram, Interface, Document placeholder, Slide). One Export menu. Each section is its own module instance; the host never copies logic.

**Architecture.** `tools/workbench/index.qmd` loads each tool's CSS and calls `mount` from `tools/figure-editor/src/index.js`. `?open=` takes a file of this site (`openurl.js` refuses other origins and schemes); `?open=sim-examples/<id>` opens a Simulator example. `handoff.js` carries a standalone tool's state into the Workbench through one localStorage entry, read once.

**Rules and gotchas.**
- Domains (WB3, `tools/figure-editor/src/domains.js`): `DOMAINS` holds each tab list. `?domain=` and `?mode=` filter tabs; the host adds a Circuits/Systems switch, a Digital/Analog sub-selector (one select under 600 px), a mode selector and "Get embed code". Editor core facts: `skills/editor-core`.
- Bare URL (D4): the page opens the remembered domain (`figure-editor/domain`, default Digital); `?view=blocks` or `interface` means System. There is no all-tabs page. `chooseDomain` decides.
- Storage per domain: Digital `figure-editor/`, Analog `figure-editor/analog/`, System `figure-editor/system/` (copies the old block diagram once, deletes nothing). `storageFor`, `inheritKeys`.
- Placeholder panels: a tab named in `PLACEHOLDERS` mounts no tool; `parts.placeholders` makes the editor draw its name and one sentence. No storage written. When a tool ships, delete its entry.
- Embed rule: an embed with no domain keeps the full tab set (existing Canvas embeds do not change); one with a domain gets that domain's tabs.
- Open project (WB3.8): the file is read first (`reviewProject`), then `applyProjectIn` picks the domain with `domainForProject` (a diagram without a circuit is System; any circuit is the current circuit domain; no hint keeps the current one) and writes to that domain's keys, never the current one's. When it differs the host remounts there (`goDomain`). A diagram-only ZIP is accepted for this.
- Look (Blake, 2026-12-02): understated, old-school, academic; square corners, hairlines, no shadows; nothing that reads as generated UI. Roles only (`$role-*`, `--fig-*`).
- New on-screen strings are unapproved; list them in your Status cell.
- Circuit file is `circuit/0.4`; the symbol pack is pinned (`skills/schematic/symbol-pack`).
- Simulator to Timing (WAVE1B): the host mounts the Simulator with `options.sendToTiming`; `tools/schematic-editor/src/sendtiming.js` does `timing.load("trace", text)` then selects the Timing tab. No trace: status message, nothing loads. The helper resolves true on success, false on every error path (message still shown); the pane may use it.
- Open in FSM Editor (WB3d, `tofsm.js`): a tab-bar button (not System, not an embed). It reads the circuit with `readMachine` first; a circuit that is not a machine gets a sentence and nothing is stored or shown. The FSM tab present: `app.loadFsm` loads it in place and selects the tab. No FSM tab: the circuit goes into the hand-off store and the page goes to `/tools/fsm-editor/?handoff=1` (its loader reads it once). A selected SystemVerilog source is not handed over yet (needs an `index.js` export from the FSM Editor).
- An embed (`?embed`) uses `embed/*` storage.
- The tool's `destroy()` is the Figure Editor's (`lifetime.js`). A browser that refuses storage still mounts (SAVES1).

**Tests.** `quarto run tools/figure-editor/test/run.js`; `quarto run tools/shared/test/run.js`


**Layout.** Split view, rail and flyout, and width-driven layout (WB2.2 to WB2.4): see `skills/workbench/layout`.
