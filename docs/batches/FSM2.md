# FSM2: FSM tool, full authoring and generation (plan first)

Status: Proposed (Blake 2026-12-11, "plan first"). Plan-only batch; steps FSM2.1 to FSM2.n are written in the plan, `proposals/fsm2-plan.md`. Not dispatched; Blake: "no need to start right away".

## Decisions (Blake, 2026-12-11)
- Extend the existing `tools/fsm-editor` (EC1 core), not a rebuild.
- First-class entry points, any of which populates all others: draw diagram; transition and output tables; next-state and output equations; circuit or SystemVerilog (WB1 route).
- Sync model: one source, others follow. A typed table or equations become the source until hand-edited, as with the Workbench truth table.
- Flip-flops: D, JK, T, SR (excitation equations per type).
- Encoding: user-assigned per state, auto binary, auto one-hot, auto Gray; all offered.
- Unspecified or overlapping transitions: flag; user may mark don't-cares; minimizer uses them.
- Generated: equations (raw and minimized), circuit in the schematic editor, SystemVerilog, timing diagram from an input sequence.
- Options: reset state, sync or async reset, clock edge, unused-state handling (go-to-reset or don't care).
- Machine kinds: Moore, Mealy, mixed, registered outputs.
- Arc labels: Boolean expression plus output list, or input-vector patterns; switchable per arc, stored one way.
- Worked steps output (state table, encoding, excitation tables, K-maps, equations), pedagogical like N1 and the solver.
- Builds on `circuitToFsm` (WB1, builder-model) for the reverse path; the Feature 1 list in `docs/UPDATES_FROM_BLAKE.md` still applies (side pane, curved arcs, SVG/PNG/LaTeX, export all).
