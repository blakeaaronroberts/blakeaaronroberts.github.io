// Circuits and scenarios the tests share: the pinned model's examples and its committed NAND-latch scenario.
const read = (rel) => JSON.parse(Deno.readTextFileSync(new URL(rel, import.meta.url)));
export const circuit = (name) => read(`../../shared/src/logic/model/examples/${name}.json`);
export const latchScenario = () => read("../../shared/test/model/nand_latch_forced_start.json");
export const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
export const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
export const assertThrows = (fn, re, m = "") => { try { fn(); } catch (e) { assert(re.test(e.message), `${m} threw "${e.message}", expected ${re}`); return; } throw new Error(`${m} did not throw`); };

/** A flip-flop scenario: D steady at 1, a clock toggling every step for 6 steps. */
export function flipflopScenario(c = circuit("d_flipflop")) {
  return {
    schema: "scenario/0.2", id: "ff_run", circuit: c.id, inputs: ["D", "CLK"],
    steps: [0, 1, 2, 3, 4, 5].map((k) => ({ label: k === 0 ? "start" : undefined, duration: 1, values: k === 0 ? { D: "1", CLK: "0" } : { CLK: String(k % 2) } })).map((s) => (s.label ? s : { duration: s.duration, values: s.values })),
  };
}
