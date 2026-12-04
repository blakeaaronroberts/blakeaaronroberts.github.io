// N1.2: which task an address opens. Old addresses (Integers view: n, base, w, sys; mode=fixed|ieee) and new ones (task, from, to).
import { readParams, TASKS } from "../src/params.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(String(a) === String(b), `${m} expected ${b}, got ${a}`);
const q = (s) => new URLSearchParams(s);

Deno.test("no address opens Convert, 10 to 2, empty", () => {
  const p = readParams(q(""));
  eq(p.task, "convert"); eq(p.legacy, false); eq(JSON.stringify(p.convert), JSON.stringify({ n: "", from: 10, to: 2 }));
  eq(readParams().task, "convert");
});

Deno.test("new addresses: every task name, Convert entries", () => {
  for (const t of TASKS) eq(readParams(q(`task=${t}`)).task, t);
  const p = readParams(q("task=convert&n=2D.4&from=16&to=2"));
  eq(p.task, "convert"); eq(p.convert.n, "2D.4"); eq(p.convert.from, 16); eq(p.convert.to, 2); eq(p.legacy, false);
});

Deno.test("old Integers addresses open Signed and keep their parameters for it", () => {
  for (const s of ["n=-3&base=10&w=4&sys=twos", "n=F0&base=16", "w=8", "sys=ones"]) {
    const p = readParams(q(s)); eq(p.task, "signed", s); eq(p.legacy, true, s);
  }
});

Deno.test("old mode addresses open Fixed point and Floating point", () => {
  eq(readParams(q("mode=fixed&m=4&n=4")).task, "fixed");
  eq(readParams(q("mode=ieee&fmt=single")).task, "float");
  eq(readParams(q("mode=ieee")).legacy, true);
  eq(readParams(q("mode=integers")).task, "convert");
});

Deno.test("a task name wins over old parameters; n belongs to Fixed point there", () => {
  eq(readParams(q("task=fixed&n=4&m=4")).task, "fixed");
  eq(readParams(q("task=signed&n=5&base=10")).task, "signed");
  eq(readParams(q("task=nonsense&n=5")).task, "signed");   // unknown task: falls back to the old rule
});

Deno.test("bad bases fall back to 10 and 2", () => {
  for (const s of ["from=1&to=17", "from=abc&to=", "from=2.5&to=-3", "from=016&to=00"]) {
    const p = readParams(q(`task=convert&${s}`)); eq(p.convert.from, 10, s); eq(p.convert.to, 2, s);
  }
  eq(readParams(q("from=2&to=16")).convert.to, 16);
});
