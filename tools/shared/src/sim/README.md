# sim/

The four-valued logic simulator: `simulate(circuit, scenario, options) -> trace`.
Plain JavaScript, no dependencies, no file access, so it runs in the browser,
under Node and under Deno.

```js
import { simulate, describe } from "./sim/simulate.mjs";
const trace = simulate(circuit, scenario);                    // zero delay
const timed = simulate(circuit, scenario, { delays: true });  // 1 unit per output
describe(circuit); // { simulated: [...], notSimulated: [...] }
```

| File | What |
|---|---|
| `logic.mjs` | One logic model per element type (re-exports `levels.mjs`) |
| `levels.mjs` | The levels `0`, `1`, `X`, `Z` and the four-valued functions (not, and, or, xor, majority, choose) |
| `words.mjs` | The word layer: `expandWords` (word nets to one net per bit), `bitPins`, and `wordSignals` / `readWord` for reading words from a trace |
| `wordmodels.mjs` | The models whose pins can be words (`params.bits` above 1): the wide blocks and the bus helpers (CM2) |
| `simulate.mjs` | Nets, drivers, the event loop, loop detection |
| `flatten.mjs` | Replaces `circuit/0.4` module instances by their elements; `simulate.mjs` imports it, so copy it too |
| `format.mjs` | `formatTrace(trace)`: the text the CLI prints |
| `statemodels.mjs` | Stateful words (CM3): `register`, `shift_register`, `counter`, `lfsr`, `register_file`, `sram`, `rom`; options, X rules and what the pack leaves undefined are in `DECISIONS.md` (2026-12-02) |
| `cli.mjs` | `node sim/cli.mjs <scenario.json> [--delays]` prints the trace |

- Input: `circuit/0.2` to `circuit/0.4` (0.4 instances are flattened first by `flatten.mjs`: an instance's element `g1` becomes `<instance>_g1`; a flattened name that collides is an error), and `scenario/0.1` or `0.2`. Output:
  `trace/0.1` (see `schema/`).
- `scenario/0.2` `initial` sets a flip-flop's, latch's, register's or memory's stored state (every bit, every word) before
  step 0 (otherwise X). `force` holds
  a net at a level over steps `from` to `to` (inclusive), beating every
  driver; the trace lists those stretches in `forced`. Unknown names,
  stateless elements and overlapping forces on one net (or on nets a closed
  switch joins) are errors.
- `simulate()` checks the scenario's rules itself and throws on the first one
  broken, so it can be called without the validators. Steps times nets may be
  at most 1,000,000 (`STEP_NET_BUDGET`).
- Gates: `and_gate`, `or_gate`, `nand_gate`, `nor_gate`, `xor_gate` (each
  with `params.n`, 2 to 8 inputs A, B, C, ...), `xnor_gate` (same), `not_gate`, `buffer` (Y is A, Z in gives X; `params.bits`, default 1, makes it a word), `mux2`,
  `decoder2to4`, `half_adder`, `full_adder`, `vdd` and `ground` (a constant 1 and 0 on pin
  1), and `switch` (`params.closed: true` joins its two nets). Anything else, including `block`, is drawn but not simulated;
  `describe()` lists them.
- Latches: `sr_latch` (S, R; `params.active` `"high"` for NOR or `"low"` for
  NAND; optional EN makes it gated), `d_latch` (D and CLK, its enable).
- Flip-flops: `d_flipflop` (D), `jk_flipflop` (J, K), `t_flipflop` (T), each
  with CLK and optional PREn and CLRn (asynchronous, active-low), CE (clock
  enable) and `params.edge` `"rising"` or `"falling"`; `d_flipflop_sr` has
  SET and RST (active-high) in place of PREn and CLRn. An unconnected option
  pin is inactive.
- Sequential models are written for 0 and 1 and made four-valued by trying
  each unknown input both ways: an uncertain edge, enable or control gives X
  only when the result depends on it.
- **The clock rule** (Blake, 2026-11-24). The first known level (0 or 1) a
  flip-flop's clock has is only a baseline, never an edge, whenever it arrives.
  After that, 0 to 1 is an edge, and 0 to X and X to 1 might be one (for a
  falling-edge flip-flop, 1 to 0, 1 to X and X to 0). At a certain edge Q takes
  D. At a possible edge Q takes D only if D already equals Q, otherwise it is X,
  so a clean 0 or 1 is never made from an unknown clock. Z reads as X. HDL
  simulators such as Icarus Verilog differ on the baseline (a clock that is 1 at
  time 0, or rises from X, is an edge there); the cross-check lists those.
- **Clock races.** With zero delay, a change spreads in rounds. A flip-flop
  clocked straight from a port sees the edge before any flip-flop's output
  moves. One whose clock comes from a gate or another flip-flop sees it a round
  later, and can capture data that the same edge has already changed: a shift
  register whose second stage is clocked through a buffer collapses into one
  stage. HDL simulators do
  the same. A latch whose enable comes from a gate has the same problem (it
  can let the new data through for a round). The trace carries one
  `derived_clock` warning naming those pins, `element.CLK` of flip-flops and
  `element.CLK` or `element.EN` of latches, and saying "clock" or "enable".
  Clock every flip-flop from a port and use CE, or give the gate a delay and the
  data path a longer one.
- **Words** (CM2, see `DECISIONS.md` 2026-12-02). A pin with `params.bits` above 1 is one signal per bit: net `sum` is the
  nets `sum.0` (least significant) to `sum.N-1`, and an element output `U1.S` is `U1.S_0` ... in the trace. Bits 1 is unchanged.
  Absent `params.bits` is the symbol pack's width (a comparator is 4 bits). Pins on one net must be the same width.
  Bus helpers (wires, no delay): `constant` (`bits`, `value`), `bus_slice` (`hi`, `lo`), `bus_concat` (`n`, `widths`; A0 is the
  most significant part), `bus_replicate` (`n`, `in_bits`), `sign_extend` and `zero_extend` (`in_bits`, `out_bits`).
  Wide blocks: `mux` (`n`, `en`), `demux`, `adder`, `subtractor`, `adder_subtractor`, `incrementer`, `equality_comparator`,
  `magnitude_comparator` (`signed`), `shifter` (`kind`). Not simulated as words: `alu`, `decoder` and `encoder` above 1 bit (see DECISIONS.md).
  `wordSignals(trace.signals)` finds the words; `readWord(step.values, word)` gives `{ text, value }`.
- Z on a gate input reads as X. A net with no driver is Z; drivers that
  disagree give X.
- Delays: `{ delays: true }` or `{ delays: { default: n } }`. An element's
  `params.delay` (a number, or `{ pin: number }`) overrides the default.
- Feedback (cross-coupled gates, rings) is simulated gate by gate and needs no
  special element. A loop that settles is not reported. One that never
  settles is forced to X for the rest of that step, with one `loop` warning,
  so a run always ends.

Tests: `node tests/sim.test.mjs`, and `node tests/parity.test.mjs` for more
latch, flip-flop and feedback cases. Committed traces in `examples/traces/` are
regenerated in CI and must not change.
