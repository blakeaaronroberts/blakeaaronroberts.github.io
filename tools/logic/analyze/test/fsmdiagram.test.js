// WB1.3: the state diagram's layout and SVG. Same input, same layout; no label boxes overlap; each transition drawn once.
import { layoutFsm, stateOrder, MAX_DIAGRAM_STATES } from "../../../shared/src/logic/fsmdiagram.js";
import { diagramSvg, outputLegend, diagramFileName } from "../../../shared/src/logic/fsmview.js";
import { analyzeText } from "../src/analyze.js";
import { toCircuit } from "../../../shared/src/logic/model/fsm/circuit.mjs";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const assertEquals = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const model = (name) => JSON.parse(Deno.readTextFileSync(new URL(`../../../shared/src/logic/model/examples/fsm/${name}.json`, import.meta.url)));
const fixtures = { detector_1011: model("detector_1011"), traffic_light: model("traffic_light") };

// More machines: what the Analyzer reads back from the circuits of the fixtures, a ring of n states, and a dense machine.
const ring = (n, two = false) => ({
  schema: "fsm/0.1", id: `ring${n}`, kind: "moore", inputs: ["A"], outputs: ["Y"],
  states: Array.from({ length: n }, (_, i) => ({ id: `S${i}`, outputs: { Y: String(i % 2) } })), reset: "S0",
  transitions: Array.from({ length: n }, (_, i) => [
    { from: `S${i}`, to: `S${(i + 1) % n}`, when: "A" },
    { from: `S${i}`, to: two ? `S${(i + n - 1) % n}` : `S${i}`, when: "A'" },
  ]).flat(),
});
const dense = (n) => ({
  schema: "fsm/0.1", id: `dense${n}`, kind: "mealy", inputs: ["A", "B"], outputs: ["Y"],
  states: Array.from({ length: n }, (_, i) => ({ id: `State${i}` })), reset: "State0",
  transitions: Array.from({ length: n }, (_, i) => [
    { from: `State${i}`, to: `State${(i + 1) % n}`, when: "AB'", outputs: { Y: "1" } },
    { from: `State${i}`, to: `State${(i + 3) % n}`, when: ["11"], outputs: { Y: "0" } },
    { from: `State${i}`, to: `State${i}`, when: ["00"], outputs: { Y: "0" } },
    { from: `State${i}`, to: `State${(i + n - 1) % n}`, when: ["01"], outputs: { Y: "1" } },
  ]).flat(),
});
const analyzed = (fsm) => analyzeText(JSON.stringify(toCircuit(fsm))).machine.fsm;
const all = {
  ...fixtures,
  "detector (from circuit)": analyzed(fixtures.detector_1011),
  "traffic (from circuit)": analyzed(fixtures.traffic_light),
  ring1: ring(1), ring2: ring(2, true), ring3: ring(3, true), ring8: ring(8), ring12: ring(12, true), ring16: ring(16, true),
  dense4: dense(4), dense8: dense(8), dense12: dense(12),
};

const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const boxes = (L) => [...L.edges.map((e) => e.label), ...(L.entry.label ? [L.entry.label] : [])];

Deno.test("same input, same layout and same SVG", () => {
  for (const [name, fsm] of Object.entries(all)) {
    const a = layoutFsm(fsm), b = layoutFsm(structuredClone(fsm));
    assertEquals(a, b, name);
    assert(diagramSvg(a) === diagramSvg(b), name);
  }
});

Deno.test("no label boxes overlap each other or a state, on every fixture", () => {
  for (const [name, fsm] of Object.entries(all)) {
    const L = layoutFsm(fsm), bs = boxes(L);
    for (let i = 0; i < bs.length; i++) {
      for (let j = i + 1; j < bs.length; j++) assert(!overlap(bs[i], bs[j]), `${name}: labels ${i} and ${j} overlap`);
      for (const s of L.states) {
        const nx = Math.max(bs[i].x, Math.min(s.x, bs[i].x + bs[i].w)), ny = Math.max(bs[i].y, Math.min(s.y, bs[i].y + bs[i].h));
        assert(Math.hypot(nx - s.x, ny - s.y) >= s.r, `${name}: label ${i} covers state ${s.id}`);
      }
      assert(bs[i].x >= 0 && bs[i].y >= 0 && bs[i].x + bs[i].w <= L.width && bs[i].y + bs[i].h <= L.height, `${name}: label ${i} outside the drawing`);
    }
  }
});

Deno.test("each transition is drawn once, and each (from, to) pair has one arrow", () => {
  for (const [name, fsm] of Object.entries(all)) {
    const L = layoutFsm(fsm);
    const drawn = L.edges.flatMap((e) => e.lines.map((l) => l.transition)).sort((x, y) => x - y);
    assertEquals(drawn, fsm.transitions.map((_, i) => i), name);
    assertEquals(new Set(L.edges.map((e) => `${e.from}>${e.to}`)).size, L.edges.length, name);
    const svg = diagramSvg(L);
    assertEquals((svg.match(/class="fsm-edge"/g) ?? []).length, L.edges.length, name);
    for (const i of drawn) assertEquals((svg.match(new RegExp(`data-line="${i}"`, "g")) ?? []).length, 1, `${name} transition ${i}`);
  }
});

Deno.test("hand-checked: detector is 4 states, 8 transitions; labels are when / outputs", () => {
  const L = layoutFsm(fixtures.detector_1011);
  assertEquals(L.states.length, 4);
  assertEquals(L.edges.reduce((n, e) => n + e.lines.length, 0), 8);
  assertEquals(L.order, ["Idle", "Got1", "Got10", "Got101"]);   // breadth first from the start
  const plain = L.edges.flatMap((e) => e.lines.map((l) => `${e.from}>${e.to} ${l.plain}`));
  assert(plain.includes("Got101>Got1 A / 1") && plain.includes("Idle>Idle A' / 0"), plain.join("\n"));   // ["0"] over one input is A'
  // Only Got10 and Got101 go both ways (by hand from the 8 transitions): two bent arcs; Got1 and Idle have self-loops.
  assertEquals(L.edges.filter((e) => e.kind === "arc").map((e) => `${e.from}>${e.to}`).sort(), ["Got101>Got10", "Got10>Got101"]);
  assertEquals(L.edges.filter((e) => e.kind === "loop").map((e) => e.from).sort(), ["Got1", "Idle"]);
});

Deno.test("Moore: outputs under the state; traffic light has 4 states, 6 transitions, no output on arrows", () => {
  const L = layoutFsm(fixtures.traffic_light);
  assertEquals(L.states.length, 4);
  const aGo = L.states.find((s) => s.id === "AGo");
  assertEquals(aGo.lines.map((l) => l.text), ["AGo", "00", "100001"]);
  assert(L.edges.every((e) => e.lines.every((l) => !l.plain.includes("/"))));
  assert(outputLegend(fixtures.traffic_light).startsWith("Under each state"));
  assert(outputLegend(fixtures.detector_1011).startsWith("After each slash"));
});

Deno.test("start state is at the top, drawn as a double circle, with one entry arrow", () => {
  for (const [name, fsm] of Object.entries(all)) {
    const L = layoutFsm(fsm), start = L.states[0];
    assert(start.start && L.states.slice(1).every((s) => !s.start), name);
    if (L.states.length > 2) assert(L.states.slice(1).every((s) => s.y >= start.y), `${name}: start is not at the top`);
    const svg = diagramSvg(L);
    assertEquals((svg.match(/class="fsm-state fsm-start"/g) ?? []).length, 1, name);
    assertEquals((svg.match(/class="fsm-entry"/g) ?? []).length, 1, name);
    const startGroup = svg.split('class="fsm-state fsm-start"')[1].split("</g>")[0];
    assertEquals((startGroup.match(/<circle/g) ?? []).length, 2, name);
  }
});

Deno.test("states on a circle: all the same radius from the middle, none overlapping", () => {
  const L = layoutFsm(ring(12, true));
  const cx = L.states.reduce((a, s) => a + s.x, 0) / 12, cy = L.states.reduce((a, s) => a + s.y, 0) / 12;
  const radii = L.states.map((s) => Math.hypot(s.x - cx, s.y - cy));
  assert(Math.max(...radii) - Math.min(...radii) < 1);
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) assert(Math.hypot(L.states[i].x - L.states[j].x, L.states[i].y - L.states[j].y) > 2 * L.states[0].r, "states touch");
});

Deno.test("more than 16 states: no drawing, only the count", () => {
  assertEquals(MAX_DIAGRAM_STATES, 16);
  assertEquals(layoutFsm(ring(17)), { tooMany: true, count: 17, max: 16 });
  assert(!layoutFsm(ring(16)).tooMany);
});

Deno.test("page SVG uses figure roles and no colour literals; the download is self-contained", () => {
  const L = layoutFsm(fixtures.detector_1011);
  const page = diagramSvg(L, { mode: "page" });
  assert(page.includes("var(--fig-ink)") && page.includes("var(--fig-background)") && page.includes("var(--fig-muted)"));
  assert(!/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/.test(page), "colour literal in the page SVG");
  assert(page.includes("\\(") && page.includes("\\overline{A}"), "labels are TeX");
  const file = diagramSvg(L, { mode: "file", roles: { ink: "#111111", muted: "#777777", background: "#ffffff" } });
  assert(!file.includes("var(") && !file.includes("foreignObject") && file.includes("<text"));
  assert(file.includes('fill="#111111"') && file.includes("Got101"));
  assert(diagramFileName(fixtures.detector_1011) === "detector_1011.state-diagram.svg");
});

Deno.test("text from the machine is escaped in both renderings", () => {
  const f = ring(2); f.states[0].id = 'A"<b>&'; f.transitions.forEach((t) => { if (t.from === "S0") t.from = f.states[0].id; if (t.to === "S0") t.to = f.states[0].id; }); f.reset = f.states[0].id;
  const L = layoutFsm(f);
  for (const mode of ["page", "file"]) { const s = diagramSvg(L, { mode }); assert(!s.includes("<b>") && !s.includes('"<'), mode); }
});
