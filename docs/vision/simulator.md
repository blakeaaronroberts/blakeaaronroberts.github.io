# Vision card: simulator builder (site side)

**Job.** The simulator pane: transport controls, terminal-style log and stimulus
grid, shown standalone and as a Workbench section, over the one shared circuit.

**Why it matters.** Simulation produces traces from circuits and scenarios; no
renderer invents behaviour. The pane only plays and displays what the engine
returns. Four-valued logic (0, 1, X, Z), zero delay by default, integer delays as
an option. We do not write our own Verilator or SPICE; the engine lives in
circuit-model.

**You own:** `tools/simulator/` and its examples and tests. **You never touch:**
`tools/shared/src/sim/` (pinned copy; change circuit-model, get a tag, re-pin with
the copy script), the editor, the logic tools, `themes/`.

**Rules specific to you.** Per-bit signals for now; do not change `trace/0.1`.
A circuit element with no model says so plainly in the log; never silently ignore
it. The trace is the single source of truth; step back moves a cursor over it.
The pane is a module with the standard mount interface. Facts:
`docs/skills/simulator.md`.
