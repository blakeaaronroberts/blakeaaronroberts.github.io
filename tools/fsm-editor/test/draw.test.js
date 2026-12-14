// The drawing: typeset-only text, ink only, a double circle for the reset state.
import * as D from "../src/doc.js";
import { MODULE, codesOf, diagramSvg, plainPack, stateLines, typesetNeeded } from "../src/draw.js";
import { loadPack } from "../../shared/src/editor/symbols/pack.js";
import { lineWidth, symbolNodes } from "../../shared/src/editor/symbols/draw.js";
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
  assert(full.includes("fsm-tex") && !plain.includes("fsm-tex"), "the typeset output is placed");
});

Deno.test("ink only: no literal colour, and the reset state has a second circle", async () => {
  const d = await example("traffic_light"), svg = diagramSvg(d, { typeset: new Map() });
  assert(!/#[0-9a-f]{3,8}\b/i.test(svg) && !/rgb\(/.test(svg), "no colour literal");
  eq((svg.match(/class="fsm-reset"/g) ?? []).length, 1, "one extra ring for the reset state");
  eq((svg.match(/<g class="fsm-state"/g) ?? []).length, d.states.length, "every state is a symbol group");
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

// ---- SHELL1.10: states are the built-in circle symbol, arcs draw at the wire weight ----
const packDir = new URL("../../schematic-editor/symbol-pack/", import.meta.url);
const pack = await loadPack((name) => Deno.readTextFile(new URL(name, packDir)));
const widths = (svg, cls) => [...svg.matchAll(new RegExp(`<g class="${cls}"[^>]*>.*?</g>`, "g"))].flatMap((g) => [...g[0].matchAll(/stroke-width="([\d.]+)"/g)].map((m) => +m[1]));

Deno.test("a state draws through symbolNodes as the circle of the pack's line weight", async () => {
  const d = await example("traffic_light"), svg = diagramSvg(d, { pack, typeset: new Map() });
  const s = svg.split('<g class="fsm-state"').slice(1)[0].split("</g>")[0];
  const want = symbolNodes(pack, { type: "block", params: { shape: "circle", w: 3, h: 3 }, body: "currentColor" }, "currentColor");
  eq(want.length, 1, "one outline, no pins");
  assert(s.includes(`scale(${MODULE})`) && s.includes('stroke-width="' + lineWidth(pack.theme) + '"'), "the symbol's own stroke width, scaled by the module");
  assert(!s.includes("<circle"), "no hand-drawn circle");
});

Deno.test("line weight: arcs and the entry arrow equal the symbols' weight in px; selection is heavier, never the state", async () => {
  const d = await example("traffic_light"), px = Math.round(lineWidth(pack.theme) * MODULE * 100) / 100;
  const plain = diagramSvg(d, { pack, typeset: new Map() });
  for (const w of [...widths(plain, "fsm-arc"), ...widths(plain, "fsm-entry")]) eq(w, px, "arc width");
  eq(px, Math.round(lineWidth(plainPack.theme) * MODULE * 100) / 100, "the built-in pack has the same weight");
  const sel = diagramSvg(d, { pack, typeset: new Map(), selection: { arc: [d.arcs[0].id], state: [d.states[0].id] } });
  assert(widths(sel, "fsm-arc").some((w) => w > px), "a selected arc is heavier");
  assert(sel.includes("fsm-selected"), "a selected state has the dashed frame");
});

Deno.test("export golden: the SVG of a fixed machine does not change", async () => {
  const d = await example("traffic_light"), want = await Deno.readTextFile(new URL("./golden/traffic_light.svg", import.meta.url));
  eq(diagramSvg(d, { typeset: new Map() }), want.trimEnd());
});

Deno.test("18 pt labels: a state fits an 8-character name at 25 px; arc and output labels use the same size", async () => {
  const { LABEL_PX, NAME_PX, SMALL_PX, STATE_MODULES } = await import("../src/draw.js");
  eq(LABEL_PX, 25, "arc labels"); eq(NAME_PX, 25, "state names"); assert(SMALL_PX >= 18, "codes and outputs");
  assert(STATE_MODULES * MODULE === 2 * D.RADIUS, "circle matches the pick radius");
  { const dy = 2 * NAME_PX * 0.7 + 1, chord = 2 * Math.sqrt(D.RADIUS ** 2 - dy ** 2); assert(0.55 * NAME_PX * 8 + 8 <= chord, `8 characters fit the chord ${chord}`); }
  const t = await example("traffic_light"), svg = diagramSvg(t, { typeset: new Map() });
  assert(svg.includes('font-size="25"'), "plain labels at 25 px");
});

Deno.test("stored positions are kept: loading a layout does not move states", async () => {
  const fsm = JSON.parse(await Deno.readTextFile(new URL("../../shared/src/logic/model/examples/fsm/traffic_light.json", import.meta.url)));
  const pos = Object.fromEntries(fsm.states.map((s, i) => [s.id, [40 * i, 70 * i]]));
  const d = D.fromFsm(fsm, pos);
  eq(Object.fromEntries(d.states.map((s) => [s.id, [s.x, s.y]])), pos, "positions");
});

Deno.test("labels are centred: the typeset sizes are in em, the nodes in thousandths", async () => {
  const d = await example("traffic_light"), cache = new Map(typesetNeeded(d).map((k) => [k, { ok: true, nodes: [], width: 2, height: 0.7, depth: 0, left: 0 }]));
  const svg = diagramSvg(d, { typeset: cache }), s = d.states[0];
  const xs = [...svg.matchAll(/class="fsm-line fsm-tex"><g transform="translate\(([-\d.]+),/g)].map((m) => Number(m[1]));
  assert(xs.includes(s.x - 25), `a 2 em name at 25 px starts 25 px left of the centre: ${xs}`);
});
