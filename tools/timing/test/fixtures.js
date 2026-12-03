// E3.1: the diagrams every save-identical test runs over. Each is WaveDrom source text as a user or a host would load
// it; together they use every wave character, data labels (array and string forms), groups, spacers, period, phase,
// delay, hidden lanes, nodes and edges, head and foot, calculated cells and non-compact waves ("1100", a leading ".").

import { SAMPLE } from "../src/wave.js";

export const FIXTURES = {
  sample: SAMPLE,
  features: JSON.stringify({
    signal: [{ name: "clk", wave: "P.N.", node: ".a.." }, ["Bus", { name: "D", wave: "3.4|", data: ["A", "B"], node: "...b" }], {}, { name: "w", wave: "u.d.hl" }],
    edge: ["a~>b t_pd", "a-|>b"], head: { text: "Title", tick: 0 }, foot: { tock: 1 },
  }),
  // The D flip-flop timing on the K-map exploration page: period 2 and 0.5, phase -0.5, a spacer, a non-ASCII name.
  periods: JSON.stringify({
    signal: [
      { name: "CLK", wave: "lP......", period: 2 },
      { name: "D", wave: "0.....1.......0...10..1...0.....", period: 0.5 },
      {},
      { name: "Q", wave: "x...0...1.......0.......1...0...", period: 0.5, phase: -0.5 },
      { name: "Q̅", wave: "x...1...0.......1.......0...1...", period: 0.5, phase: -0.5 },
    ],
  }),
  dataString: JSON.stringify({ signal: [{ name: "bus", wave: "x=.=x", data: "A B" }, { name: "c", wave: "p.|.." }] }),
  levels: JSON.stringify({
    signal: [
      { name: "r", wave: "1100" }, { name: "first", wave: ".01." }, { name: "all", wave: "01xzhlud" },
      { name: "data", wave: "=2345678", data: ["a", "b", "c"] }, { name: "clocks", wave: "pnPN|.0." },
    ],
    config: { steps: 8, hscale: 2 },
  }),
  options: JSON.stringify({
    signal: [
      { name: "D", wave: "0.1.", delay: 0.5, node: "..a" }, { name: "H", wave: "10..", hidden: true },
      { name: "N", wave: "z.10", hideName: true, node: "..b" }, { name: "G", wave: "0..1", group: "Inputs" },
    ],
    edge: ["a-|->b setup", "a<->b"], head: { text: "Delays" }, config: { slant: 0 },
  }),
  calculated: JSON.stringify({ signal: [{ name: "D", wave: "0.1" }, { name: "Q", wave: "010", calculated: { 0: "0", 1: "1", 2: "0" } }] }),
  demo: JSON.stringify({ signal: [{ name: "A", wave: "0.1." }, { name: "B", wave: "01.0" }, {}, { name: "Y", wave: "0.10" }], head: { text: "Full adder" }, config: { steps: 4 } }),
};
