// WB1.1: a sequential circuit gets a plain message (cannotShow kind "sequential") and no table; the spelling is American everywhere.
import { analyzeText } from "../src/analyze.js";
import { meta, resultOf, formats } from "../src/index.js";
import { circuitFunctions } from "../../../figure-editor/src/function.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const example = (name) => Deno.readTextFileSync(new URL(`../../../shared/src/logic/model/examples/${name}.json`, import.meta.url));

Deno.test("a D flip-flop gives cannotShow kind sequential, with a factual message and no table", () => {
  const { state, result } = formats.read("circuit", example("d_flipflop"));
  assertEquals(state.groups, []);
  assert(result.shown === false && result.code === "sequential", JSON.stringify(result));
  assertEquals(result.message, "This circuit stores state (ff is a D flip-flop), so it has no truth table. The state machine view comes later.");
  assert(meta.cannotShow.includes("sequential"));
});
Deno.test("a NAND SR latch stays a loop, not sequential", () => {
  const r = resultOf(analyzeText(example("nand_sr_latch")));
  assert(r.code === "not-combinational", JSON.stringify(r));
});
Deno.test("combinational circuits are unchanged", () => {
  for (const n of ["full_adder_gates", "comparator_2bit"]) {
    const { state, result } = formats.read("circuit", example(n));
    assert(result.shown === true && state.groups.length > 0, n);
  }
});
Deno.test("the Function section gets no functions from a sequential circuit, only the message", () => {
  const c = circuitFunctions(example("d_flipflop"));
  assert(!c.functions && /stores state/.test(c.message), JSON.stringify(c));
  assert(circuitFunctions(example("full_adder_gates")).functions.length > 0);
});

// Source scan: American spelling everywhere except pinned copies and third_party.
const root = new URL("../../../../", import.meta.url);
const SKIP = /(^|\/)(node_modules|third_party|\.git|_site|model)(\/|$)|tools\/shared\/src\/(sv|sim)\/|harmonic-loom/;
const WORD = /analys(e|ed|er|ers|ing)\b/i;
function* walk(dir, rel = "") {
  for (const e of Deno.readDirSync(new URL(rel + dir, root))) {
    const p = `${rel}${dir}/${e.name}`;
    if (SKIP.test(p)) continue;
    if (e.isDirectory) yield* walk(e.name, `${rel}${dir}/`);
    else if (/\.(js|mjs|qmd|css|md|yml|json)$/.test(e.name)) yield p;
  }
}
Deno.test("no British spelling of analyze in code, strings or comments outside pinned copies", () => {
  const bad = [];
  for (const f of [...walk("tools"), ...walk("scripts"), ...walk(".github"), "_quarto.yml", "README.md"]) {
    Deno.readTextFileSync(new URL(f, root)).split("\n").forEach((l, i) => { if (WORD.test(l)) bad.push(`${f}:${i + 1}`); });
  }
  assertEquals(bad, []);
});
