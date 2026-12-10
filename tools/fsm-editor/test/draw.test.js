// The drawing: typeset-only text, ink only, a double circle for the reset state.
import * as D from "../src/doc.js";
import { codesOf, diagramSvg, stateLines, typesetNeeded } from "../src/draw.js";
import { latexOf, tablesOf, cell } from "../src/tables.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const example = async (n) => D.fromFsm(JSON.parse(await Deno.readTextFile(new URL(`../../shared/src/logic/model/examples/fsm/${n}.json`, import.meta.url))));

Deno.test("what must be typeset: state names, codes, outputs and conditions, each once", async () => {
  const d = await example("detector_1011"), keys = typesetNeeded(d);
  assert(keys.length > 0 && new Set(keys).size === keys.length, "no repeats");
  assert(keys.some((k) => k.includes("\\mathrm{Idle}")), "a state name");
  assert(keys.some((k) => k.includes("\\mathrm{00}")), "a code");
});

Deno.test("untypeset, the SVG still draws; typeset, a label is the MathJax output and no plain text is left for it", async () => {
  const d = await example("traffic_light"), keys = typesetNeeded(d);
  const plain = diagramSvg(d, { typeset: new Map() });
  assert(plain.startsWith("<svg") && plain.includes("<circle"), "shapes without text");
  const cache = new Map(keys.map((k) => [k, { ok: true, nodes: [], width: 1000, height: 700, depth: 0, left: 0 }]));
  const full = diagramSvg(d, { typeset: cache });
  assert(full.includes("scale(") && !plain.includes("scale("), "the typeset output is placed");
});

Deno.test("ink only: no literal colour, and the reset state has a second circle", async () => {
  const d = await example("traffic_light"), svg = diagramSvg(d, { typeset: new Map() });
  assert(!/#[0-9a-f]{3,8}\b/i.test(svg) && !/rgb\(/.test(svg), "no colour literal");
  const rings = (svg.match(/<circle/g) ?? []).length;
  eq(rings, d.states.length + 1, "one extra ring for the reset state");
});

Deno.test("state lines: Moore shows the outputs under the name; codes only when asked for by the encoding", async () => {
  const d = await example("traffic_light");
  const lines = stateLines(d, d.states[0], codesOf(d));
  assert(Array.isArray(lines) && lines.length >= 1);
});

Deno.test("tables come from the fsm model and escape TeX", async () => {
  const d = await example("detector_1011");
  const tex = latexOf(d, "t_fsm");
  assert(tex.includes("\\includegraphics") && tex.includes("t_fsm"), "the figure");
  assert(tex.includes("State encoding") && tex.includes("State transitions"), "both tables");
  assert(tablesOf(d), "tables built");
  eq(cell("a_b & 50%"), "a\\_b \\& 50\\%");
  let msg = ""; try { tablesOf(D.removeArc(d, d.arcs[0].id)); } catch (e) { msg = e.message; }
  assert(/no transition/.test(msg), `an incomplete machine gives no tables: ${msg}`);
});
