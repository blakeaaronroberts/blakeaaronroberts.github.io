# SIM1 plan: a simulator that covers Harris and Harris chapters 1 to 5

Plan only (Blake approved 2026-12-02). No code. Read from: `tools/shared/src/sim/` (pin `model-v0.15.2`),
the symbol pack index (170 types), `tools/schematic-editor/src/categories.js`, `tools/figure-editor/src/index.js`,
`tools/shared/src/tool.js`, `docs/SUITE_ARCHITECTURE.md`, and a sibling checkout of circuit-model (read only).

## 1 Coverage audit

I ran the pinned `MODELS` table against the pack (Deno via `quarto run`; `describe(circuit)` reports the same
split per circuit). 17 types have a model; 152 of the pack's 170 types do not (most are analog, RF or control).
Of the Elements pane's logic, sequential, arithmetic and selection groups:

| Group | Simulates today | Does not simulate (reason) |
|---|---|---|
| Combinational | `and_gate`, `or_gate`, `nand_gate`, `nor_gate`, `xor_gate` (2 to 8 inputs), `not_gate`, `vdd`, `ground`, `switch` | `xnor_gate` (approved; no model), `schmitt_inverter`, `open_drain_buffer`, `bus_transceiver` (no model; the last two need a Z/pull-up rule), `tristate_buffer` (draft; Z exists in the engine, no model) |
| Sequential | `sr_latch`, `d_latch`, `d_flipflop`, `d_flipflop_sr`, `jk_flipflop`, `t_flipflop` (async set/clear, CE, edge option, clock rule) | `register`, `shift_register`, `counter`, `lfsr` (word-wide state), `register_file`, `sram`, `rom` (arrays; contents param), `fsm_block` (draft) |
| Arithmetic | `full_adder` | `half_adder`, `adder`, `adder_chevron`, `cla_adder`, `prefix_adder`, `alu`, and drafts `subtractor`, `adder_subtractor`, `incrementer`, `multiplier`, `divider`, `shifter`, `equality_comparator`, `magnitude_comparator`, `zero_detect`, `reduce` (no model; wide pins) |
| Selection | `mux2`, `decoder2to4` | `mux`, `demux`, `decoder`, `encoder` (n, k and bits options; no model). Bus helpers `bus_slice`, `bus_concat`, `bus_replicate`, `sign_extend`, `zero_extend`, `constant` (draft) are also missing |

Findings that change the work:
- **Wide pins.** Pack options `bits=N` give one pin that carries a word. The engine's net holds one level (`0 1 X Z`), and
  `trace/0.1` `level` is one of the four. No wide element can simulate until the engine has a word model (decision 1).
- **`comparator` in the Arithmetic group is the analog op-amp comparator** (pack description). The digital ones are
  `equality_comparator` and `magnitude_comparator`. The group list in `categories.js` is misleading; flag to the Scribe.
- Pin names must match the pack exactly (circuit-model `HOW_TO_add_a_simulator_model.md`, step 0).
- The card says `format.mjs` is "the terminal output's source". It is not: `format.mjs` (in circuit-model, not in the pin's
  `MANIFEST.json` file list) prints a trace as JSON with one line per step, for diffs. The log is new site code.
- `simulate()` runs the whole scenario and returns the whole trace. There is no incremental engine, which suits
  step-back (below).

**Target checklist** ("enough for Harris and Harris chapters 1 to 5"). No copy of the book is in the repository, so the
example names are from the book's standard structure and are not confirmed against Blake's edition (the fpga-lab deck says
"edition: check yours"); Blake to strike or add. Chapter 1 is number systems (not circuits): covered by the
number-systems tool, nothing for the simulator.

| Ch. | Needed to simulate | Status |
|---|---|---|
| 2 | Gates incl. XNOR; 2:1 and 4:1 mux (also from tri-state buffers); decoders; seven-segment decoder (a `bcd_to_7seg` example exists in circuit-model); priority circuit; hazards and glitches (needs `delays`) | XNOR, mux 4:1, decoder n, tri-state missing; hazard demo works with delays |
| 3 | SR, D latch, D flip-flop, enabled and resettable flip-flop, register, synchroniser (two flip-flops), FSMs (traffic-light controller, "snail" pattern recogniser, divide-by-3 counter) built from flip-flops and gates | Latches and flip-flops work; register needs words; FSMs build from what works once XNOR/mux exist (`fsm_block` is a later option) |
| 4 | SystemVerilog: the site imports it (slang) into a `circuit`; coverage is whatever the circuit's elements give | Follows from the rest; not a separate model |
| 5 | Half and full adder, ripple, CLA, prefix adder; subtractor; equality and magnitude comparators; ALU; shifters and rotators; multiplier, divider; counters, shift registers; memory arrays (ROM, SRAM, register file); PLA (gates plus ROM) | All missing except `full_adder` |

## 2 Where the models must live

The site never edits `tools/shared/src/sim/` (`MANIFEST.json` hashes it; CI fails on a hand edit).

**In circuit-model (another repository; Blake dispatches a builder there; I edit nothing):**
1. A word model in `sim/simulate.mjs` and `logic.mjs` (decision 1); `trace` and `scenario` schemas if levels change.
2. One entry per missing type in `MODELS` (`inputs`, `outputs`, `evaluate`, `check`; `sequential` and `init` for storage),
   with tests in `tests/sim.test.mjs` first, pin names matched to the pack.
3. Keep tables in step: `STATEFUL_TYPES` in `validate/formats.mjs`; tri-state types; `PINS` for imports (per its HOW_TO).
4. Memory contents: a `params` convention for ROM and initial SRAM data, plus `scenario` `initial` for arrays.
5. Tag `model-v0.16.x` per batch (its `HOW_TO_release.md`).

**On the site (no circuit-model change needed):** the whole simulator pane, playback, log, stimuli and transport; a
scenario builder; the timing export. All of it reads only `simulate()`'s existing `trace/0.1`.

**Re-pin steps** (`docs/HOW_TO_update_a_pinned_copy.md`): confirm the tag; edit `tools/schematic-editor/MODEL_PIN.json`
(`tag`, `commit`; this is the only place); run `quarto run tools/shared/scripts/copy-model.js`; run the manifest test and
the editor, timing, shared and logic suites (`checks.md`). The logic tools keep their older `logic_tag`. Watch two
site users of `MODELS`: `schematic-editor/src/scenario.js` and `simlevels.js` treat new sequential models as stateful, so
re-run their tests. Also ask that `format.mjs` join the copied file list only if the site wants the JSON text; it does not.

## 3 UI design

A new tool, `tools/simulator/` (README stub; `meta` and `mount` per `tool.js` interface 1), and a Workbench section
"Simulator" between Timing Diagram and Function (`SECTIONS` in `tools/figure-editor/src/index.js`, with its resizer
and bar). Strings are unapproved; they are listed in each Status cell.

- **One circuit.** The pane loads `circuit` through `load("circuit", text)` from the host's `change` event
  (origin `schematic-editor`); it never holds its own copy. It reads and writes `scenario` and `trace` as formats; `meta`:
  `reads: [circuit, scenario]`, `writes: [scenario, trace]`, events `change` and `frame`. Page state is UI only (cursor,
  speed, breakpoints); the trace is the single source.
- **Playback over a finished trace.** `simulate()` runs once per edit of circuit or scenario (cost is bounded: steps times
  nets at most 1,000,000). A cursor `{ t }` moves over `trace.changes` and `trace.steps`. Run = advance the cursor on a
  timer at the chosen speed; Pause; Step = next change instant (zero delay: next scenario step); **Step back = cursor
  to the previous instant, which is just an index lookup, with no state to undo**; Reset = cursor to 0 (keeping the
  scenario); Speed = instants per second; Run to time = type a `t`; Breakpoints (cheap): a net and a level, or "any
  change on net", found by scanning `changes` ahead of the cursor. Poking an input while paused appends a step to the
  scenario and re-simulates from step 0, so the cursor and the trace never disagree.
- **Log.** Terminal style: monospace (`--fig-*` roles, Fira Mono), hairline rules, one line per change:
  `t=40  U3.Q  0 -> 1`, step headers, warnings (`loop`, `derived_clock`) as `warning:` lines, the current line marked,
  filter by net. The text is built by new site code `log.js` from the trace (not by `format.mjs`). Copy and "save log" as text.
- **Stimuli.** Three ways, all producing `scenario/0.2`: (1) a grid, rows = steps (with durations), columns = input ports,
  cells `0 1 X Z`; (2) generators on a column: clock with period and duty, counter, "hold"; (3) load or save a scenario file.
  Initial state and forces (`initial`, `force`) are entered in the same grid's header, as the engine already allows.
- **Look.** Understated and old-school: square corners, hairline separators, no shadows, buttons as plain labelled text
  (a row like `Run  Pause  Step  Back  Reset  Speed 1x  Go to t`), theme roles only (`--role-*`, `--fig-*`, never a colour). Level
  colours come from `levelcolours.js` (Okabe-Ito), never new ones. Keyboard: Space run/pause, arrows step/back.
- **Module rules.** The Workbench mounts the same `mount()` the standalone page would; it contains no logic.

## 4 Stretch: export to the timing diagram

Outline only. A selected time range of the cursor's trace becomes a timing diagram: pick nets (or all inputs and
outputs), map each signal's `changes` to WaveDrom lane characters at a chosen step width (`0 1 x z`, `.` for hold),
emit `wavedrom` through the existing format (`tool.js` `FORMATS`), and `load("wavedrom", text)` into the timing tool.
Inexact where a change falls inside a step (the timing tool's `exact` flag); say so in the export. One command, no new engine.

## 5 Batch split

Site steps (this repository); CM steps are circuit-model batches Blake dispatches and tags, not part of this batch.

| Step | Scope | Files | Tests | Review stop |
|---|---|---|---|---|
| **SIM1.1** (one session) | Pure core on today's engine: playback cursor (seek, step, back, run to t, breakpoints), `log.js`, scenario grid model | `tools/simulator/src/{playback,log,scenario}.js`, `README.md`, `test/run.js`; add to `checks.md` list | step/back round-trip over committed example traces; log of the NAND latch and a flip-flop; breakpoint hits; scenario validates via `simulate` | Blake reads log lines for three examples |
| SIM1.2 | The pane: transport, log view, stimulus grid; mounts standalone and as a Workbench section | `tools/simulator/src/{index,pane}.js`, `simulator.css`; `figure-editor/src/index.js` | mount contract test; headless browser scenario; 1280 and 375 px light and dark shots | Look and strings |
| CM1 | Narrow models, no schema change: xnor, half adder, tri-state, mux n:1 and decoder k:2^k at bits 1, bits-1 comparators | circuit-model | its `tests/sim.test.mjs` | tag, then re-pin |
| SIM1.3 | Re-pin; Chapter 2 and 3 example circuits and scenarios simulate | `MODEL_PIN.json`, sim copy, examples, tests | manifests, editor and simlevels suites | Blake runs the examples |
| CM2 | Word model (decision 1) and wide combinational and arithmetic blocks | circuit-model | its tests | tag |
| CM3 | Stateful words: register, shift register, counter, LFSR, register file, SRAM, ROM; `fsm_block` | circuit-model | its tests | tag |
| SIM1.4 | Re-pin for CM2 and CM3; chapter 5 examples; bus display in the log and grid | as above | as above | Blake |
| SIM1.5 (stretch) | Timing export | `tools/simulator/src/export-timing.js` | round-trip through `wavedrom` | Blake |

**Risks.** A word model touches every consumer of `trace` (timing, frames, editor levels); the editor's stateful-element
handling may mis-treat new sequential types; memory size against `STEP_NET_BUDGET`; the clock-race rule (`derived_clock`) will
surprise students building counters from gates; unconfirmed edition examples.

## Decisions for Blake (five)

1. **Word model.** Recommend per-bit signals inside circuit-model (a `bits` pin becomes `net.0 ... net.N`, which `trace/0.1`
   already allows), with the site grouping them for display; the alternative, vector-valued levels, needs `trace/0.2`.
2. **Dispatch circuit-model batches CM1 to CM3** (and who tags them), since the site cannot add models.
3. **Chapter checklist.** Confirm or amend the Chapter 2 to 5 example list against your edition.
4. **Scope of the first ship:** SIM1.1 and SIM1.2 on the 17 types that work today, before any new models. Approve?
5. **Log format.** Plain text lines as above, or also copy as a scenario-plus-trace pair for bug reports?
