# Card: simulator

- **Engine:** `tools/shared/src/sim/` is a pinned copy from circuit-model
  (`MANIFEST.json` names the tag, now `model-v0.16.0`). Never edit it by hand;
  change circuit-model, tag it, and re-copy with `tools/shared/scripts/copy-model.js`.
- **API:** `simulate(circuit, scenario, options) -> trace`; four levels
  `0 1 X Z`; zero delay by default, `{ delays: true }` for one unit per
  output. `describe(circuit)` lists simulated and unsimulated element types.
  The terminal log is `tools/simulator/src/log.js` (`format.mjs` is not in the pin).
- **Goal (Blake, 2026-12-02):** everything in the combinational, sequential,
  arithmetic and selection groups simulates, enough for Harris and Harris
  chapters 1 to 5. Needs an output separate from the timing diagram: a
  terminal-style log plus transport controls as in a modern simulator
  (run, pause, step, step back, reset, speed, run to time; step back is a cursor over the finished trace, not a re-simulation). Exporting a
  section to the timing diagram is a stretch goal.
- **Missing coverage:** list `describe(circuit).notSimulated` first; that is
  the work queue. Any new element model belongs in circuit-model, with tests.
- **Boundary:** the page holds UI state only; the trace is the single source.
