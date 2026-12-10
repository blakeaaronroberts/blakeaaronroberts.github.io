---
id: skills/simulator/pane
kind: skill
owner: builder-sim
covers:
  - tools/simulator/src
  - tools/simulator/index.qmd
  - tools/simulator/examples
  - tools/simulator/scripts/build-examples.js
  - tools/simulator/test
needs: [skills/simulator/engine-pin, skills/checks]
verified: c7164f0
---

# Simulator pane

**What it is.** The circuit's simulation with a terminal-style log, a stimulus grid and transport controls (run, pause, step, step back, reset, speed, run to time, breakpoints). It plays back the finished `trace/0.1`; it draws no waveform.

**Architecture.** `src/playback.js` (cursor), `log.js` (trace to lines), `words.js` (bit runs shown as words), `scenario.js` (grid model), `history.js` (undo of whole scenarios), `modes.js` (domain-mode strings, EMB1.7), `output.js` (log and grid copy/export, EX1C), `pane.js` (the only DOM), `index.js` (`meta`, `mount`; reads circuit and scenario, writes scenario and trace). `examples/*.json` are written only by `scripts/build-examples.js`.

**Rules and gotchas.**
- The pane keeps no circuit: its host calls `load("circuit", text)` after each edit. Page state is UI only; the trace is the single source, and step back is a cursor over it.
- An element type with no model is named in the log ("has no simulation model"), never skipped. `NOT_YET` in `log.js` is tested against `describe()`.
- Per-bit signals only; words are display. Never change `trace/0.1`.
- Goal (Blake, 2026-12-02): combinational, sequential, arithmetic and selection groups simulate, enough for Harris and Harris chapters 1 to 5. Missing models are circuit-model work; `describe(circuit).notSimulated` is the queue.
- Examples are named by what they are, not by a textbook figure.
- The pane has no Timing button. The Timing Diagram reads `trace` (`fromTrace`, E3.6), so a host passes the trace across.

**Tests.** `quarto run tools/simulator/test/run.js`
