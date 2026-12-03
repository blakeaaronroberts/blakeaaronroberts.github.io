# WB1 plan: Analyzer gating and spelling, and a state machine from a sequential circuit

Plan only, no code. Against `main` 38b43c6 (branch `wb1-plan`). Read: rows WB1, F23, F24, B1; the Analyzer, solver,
`tools/shared/src/logic/` (model `v0.10.0`), `tools/shared/src/sim/` (`v0.18.0`), the Workbench Function section, and
circuit-model `fsm/` (C15). Everything here is a draft.

## 1. What the user sees

- **Spelling.** "Analyzer" in every on-screen string, page title and menu (today: "Circuit Analyser", "Circuit analyser").
- **Verdict** gains a fourth case: Combinational, **Sequential: a state machine**, Not combinational, Cannot decide.
- **Sequential, within limits** (Analyzer page; Workbench Function section, "State machine" tab), top to bottom:
  verdict (state bits and their elements, clock and edge, Moore or Mealy with the evidence); state bits table
  (variable, element, type, label, e.g. `state[1]` for stand-in `Q1`); start and reset line (chooser if no reset, D2);
  state table (present state and code, next state per input combination, outputs: one column for Moore,
  `next / outputs` cells for Mealy; above 4 inputs one row per state and combination); next-state ($Q_i^+$), excitation
  (each wired D, J, K, T, CE pin) and output equations, minimal SOP and POS with the B1 steps folded; unreachable
  codes; state diagram (section 4); Download SVG, Download fsm file, Copy Markdown and LaTeX.
- **Sequential, outside limits:** a plain message names the reason and the element; no table.

## 2. How the machine is derived from the circuit

- **State variables** are the storage elements' Q pins: `d_flipflop`, `d_flipflop_sr`, `jk_flipflop`, `t_flipflop`, one bit
  each. The SystemVerilog importer already maps each rising-edge `always_ff` bit to one `d_flipflop`.
- **Exhaustive simulation, one clock cycle per probe.** For every state code and input combination, one
  `scenario/0.2`: `initial` sets each flip-flop to its bit of the code; step 0 holds the clock idle with the combination;
  step 1 makes the edge. Step 0 gives the outputs and each flip-flop input pin (output and excitation functions);
  step 1 gives each Q (next-state functions). At most 256 two-step runs. The simulator's own clock rule, X rules, CE
  and preset/clear apply: no second model of flip-flop behaviour. The result goes to circuit-model's `fromEquations`.
- **Checked in a scratch run** (not committed, circuit-model `v0.18.0`): the circuits `toCircuit` builds for
  `detector_1011` (8 runs) and `traffic_light` (16 runs) came back `equivalent` to their source fsm, as Mealy and
  Moore. The Analyzer's D flip-flop sample gives $Q^+ = D$ (table `0101` over Q, D), Moore, 2 states.
- **Mealy or Moore**, from the data: Moore when, in every reachable state, each output is the same for every input
  combination; otherwise Mealy.
- **Reset and start.** Synchronous: an input R where R = 1 sends every reachable state to one code, whatever the
  other inputs, becomes the fsm `reset_input`. Asynchronous: CLRn or PREn (SET, RST) driven by an input port are held
  inactive in the probes; one extra probe asserting them gives the reset code. Driven by logic: refused. None: D2.
  The start state seeds `fromEquations`, whose report lists unreachable codes.
- **X and Z.** A next-state or excitation bit that is X or Z is refused, naming the pin, the state and the combination.
  An output X or Z becomes a don't care, with a count, as C17 does.
- **Limits.** State bits plus inputs at most 8 (the `function` and `fsm` limit). One clock: every CLK on one net from
  one input port, one edge; a `derived_clock` warning or two clocks are refused. Not yet: word storage (`register`,
  `counter`, `shift_register`, `lfsr`: `initial` gives an element one level for every bit, so an arbitrary code cannot
  be set), memories, latches and gate-loop memories (D3). Diagram up to 16 reachable states; above, table only.
- **Names.** Flip-flop ids (`ff`, `ff_state1`) are not format variables (a letter then digits; the scratch run gave
  `bits: ["ff"]`): stand-ins `Q1, Q0` with a names map, as the combinational analysis does for ports.

## 3. Equations: reuse of B1

Every derived function is a `function/0.1` file (state bits first, then inputs), so `formsOf` and B1's `stepsOf` and
`stepsView` take it unchanged: minterms, canonical form, combining tables, primes, chart, chosen cover. Unreachable
codes keep the circuit's real values (what is wired); D5 offers them as don't cares. The same files feed the Truth
table, K-map and Algebra views in the Workbench (D4).

## 4. State diagram

`tools/shared/src/logic/fsmdiagram.js`, no DOM, lays out from `fsm/0.1` alone: states on a circle in breadth-first
order from the start (at the top); one arrow per (from, to), labelled with the `when` condition `fromEquations` writes
(minimal SOP over the inputs) and, for Mealy, `/ outputs`; two-way pairs as two bent arcs; self-loops outside; an entry
arrow into the start state ("reset" if found). Moore outputs sit under the state name and code. `fsmview.js` draws SVG
with figure roles only: `--fig-ink` strokes and labels, `--fig-background` fill, `--fig-muted` codes, the start state as a
double circle (shape, not colour), and later `--fig-highlight` plus a heavier stroke for stepping. Labels through
MathJax (STIX Two); SVG download in the default theme. Same machine, same drawing.

## 5. One model with F23

F23 edits an fsm and builds its circuit (`toCircuit`); WB1 reads a circuit and writes its fsm. Both use `fsm/0.1`,
circuit-model's checker, `equivalent` and `withStates`, and the same views in `tools/shared/src/logic/` (diagram, state
table, equations), which F23.2 and F23.3 extend with editing and drag. Shared test: `toCircuit(fsm)`, derive,
`equivalent`. Recommended order: WB1.2 and WB1.3 before F23.1. Once F23 exists, the Analyzer adds "Open in FSM tool".

## 6. Module boundaries (interface 1)

- **circuit-model, new batch (CMx here; the Steward names and forwards it):** `analyze/sequential.mjs`,
  `circuitToFsm(circuit, { start })` returns `{ verdict, storage, clock, reset, names, kind, equations, excitation, fsm,
  report }` (`equations` in the shape `toEquations` returns). Tests: round trip over every `examples/fsm` and pass
  fixture; hand-checked D, T counter, JK, CE, sync reset, async CLRn, floating D and derived clock (both refused).
- **Site pin:** `copy-model.js` logic set adds `analyze/sequential.mjs`, `fsm/fsm.mjs`, `fsm/circuit.mjs`,
  `schema/fsm.schema.json`; `MODEL_PIN.json` `logic_tag` moves to the new tag.
- **Analyzer** (`tools/logic/analyze/`) reshapes only: `meta.writes` `["function", "fsm"]`; `cannotShow` adds
  `sequential` (WB1.1) and `not-a-state-machine`; features `fsm.table`, `fsm.equations`, `fsm.diagram` for hosts.
- **Workbench** (`function.js`) mounts the Analyzer through `index.js` for the State machine tab; derives nothing.

## 7. Batches (one builder session each, tests first)

| Step | Builder | What | Tests |
|---|---|---|---|
| WB1.1 | logic (Steward names `function.js`, `tools.js`, `svinput-panel.js`) | "Analyzer" in strings, titles, menu, `meta.name`, comments and identifiers (`analyseText`, event `analysed`, listeners updated); pinned copies untouched. Sequential circuit: plain message, `cannotShow` kind `sequential`; Function section hides its views (today they keep the previous circuit's tables) and disables Build. REVIEW STOP | source scan: no "analys" outside pinned copies and `third_party`; D flip-flop gives `sequential`, no table; NAND SR latch stays `loop`; Function section: combinational then sequential leaves no stale table. Screenshots: Analyzer and Function section, 1280 light, 375 dark |
| CMx | model (circuit-model) | `circuitToFsm` as in section 6; tag | as in section 6 |
| WB1.2 | logic | Pin; Analyzer text views (verdict, state bits, start and reset, state table, equations with B1 steps, fsm and function downloads, copy); the SV input panel accepts a sequential module (today refused); sequential samples (D flip-flop, detector and traffic light circuits from `toCircuit`). REVIEW STOP | hand-checked: D flip-flop $Q^+=D$, Moore, 2 states; detector Mealy, 4 states, 8 transitions; traffic light Moore, 4 states; each refusal text; 9 variables refused |
| WB1.3 | logic | `fsmdiagram.js`, `fsmview.js`, SVG download. REVIEW STOP | same input same layout; no label boxes overlap on every fixture; each transition drawn once; screenshots light and dark, 1280 and 375 |
| WB1.4 | editor | Workbench State machine tab as an Analyzer instance; Truth table, K-map, Algebra show next-state and output functions read-only (D4); SystemVerilog sequential module to schematic to state machine. REVIEW STOP | browser scenario: SV module with `always_ff` gives the same state table as the Analyzer page |

Later, not queued: word storage (needs a per-bit `initial` in circuit-model), latches (D3), state names from an SV
`enum`, the Simulator stepping with the current state highlighted (`withStates`), editing the machine (F23).

## 8. Unapproved strings

"Circuit Analyzer", "Circuit analyzer"; "This circuit stores state ({element} is a {type}), so it has no truth table.";
"Sequential: a state machine"; "State machine"; "State bits"; "Start state"; "State table"; "Present state"; "Next state";
"Next-state equations"; "Excitation equations"; "Output equations"; "Moore machine: the outputs depend on the state
only."; "Mealy machine: {output} changes with {input} in state {state}."; "Reset: {R} = 1 at a clock edge sends every
state to {code}."; "Asynchronous reset: {pin} sends every state to {code}."; "No reset found. Start state:"; "Codes
{list} cannot be reached from {start}."; "State diagram"; "Download state diagram (SVG)"; "Download fsm file";
"{element}.{pin} is X when the state is {code} and {inputs}, so no state machine is drawn."; "A state machine takes
at most 8 state bits and inputs together; this circuit has {n}."; "Flip-flops clocked from different nets or through a
gate are not analyzed yet."; "Registers, counters and memories are not analyzed as state machines yet.";
"Latches and feedback loops without a clock are not analyzed as state machines yet."; "reset".

## 9. Risks

- Moving `logic_tag` off `v0.10.0` may change combinational results (flattening; the newer analysis refuses word
  pins). All logic suites must pass unchanged; any difference is reported, not fixed silently.
- Clock races give a wrong machine without an error; refusing `derived_clock` and mixed edges is the guard.
- WB1.2 onward waits for CMx to be tagged; WB1.1 does not.
- Legibility past about 8 states on a circle; the 16-state cap and the overlap test bound it. MathJax time grows with labels.
- Files outside the builder's area (`function.js`, `tools.js`, `svinput-panel.js`, `copy-model.js`) must be named per batch.

## 10. Decisions for Blake

- **D1.** The derivation lives in circuit-model (`circuitToFsm`; recommended, since conversions come from the model), not site code.
- **D2.** No reset found: start from all zeros with a chooser, unreachable codes listed (recommended), or draw every code.
- **D3.** Latches and gate-loop memories: "not yet" message now (recommended), or later a fundamental-mode analysis.
- **D4.** Workbench, sequential circuit: Truth table, K-map and Algebra show the next-state and output functions
  read-only (recommended), or are hidden.
- **D5.** Equations keep the circuit's real values on unreachable codes, with a switch to make them don't cares
  (recommended), or no switch.

## Decisions (2026-12-03)

Blake delegated decisions to the Steward ("you choose"); the Steward chose every recommended option: D1 derivation lives in
circuit-model (`circuitToFsm`); D2 no reset: start from all zeros with a chooser, unreachable codes listed; D3 latches and gate-loop
memories get a "not yet" message; D4 Truth table, K-map and Algebra show next-state and output functions read-only for sequential
circuits; D5 equations keep real values on unreachable codes, with a don't-care switch. Blake can overturn any of these.
