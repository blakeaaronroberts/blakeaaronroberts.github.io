import { FIG_TOKENS, createSelection, createView, defaultSignals, instantOfStep, lanesOf, paintFrom, waveSvg } from "../src/wave.js";
import { waveFormats } from "../src/output.js";
import { createPlayback } from "../src/playback.js";
import { outputFileName, resolveOutputFormat } from "../../shared/src/output-actions.js";
import { assert, assertEquals } from "./fixtures.js";

const step = (index, values) => ({ index, start: index, end: index + 1, values });
const trace = { schema: "trace/0.1", signals: ["A", "B", "U1.Y", "s.0", "s.1"], end: 4,
  steps: [step(0, { A: "0", B: "X", "U1.Y": "1", "s.0": "0", "s.1": "0" }), step(1, { A: "0", B: "1", "U1.Y": "1", "s.0": "1", "s.1": "0" }), step(2, { A: "1", B: "Z", "U1.Y": "0", "s.0": "1", "s.1": "X" }), step(3, { A: "1", B: "Z", "U1.Y": "0", "s.0": "1", "s.1": "X" })],
  changes: [{ t: 0, signal: "A", value: "0" }, { t: 2, signal: "A", value: "1" }] };

Deno.test("wave: default signals are nets and ports, element outputs hidden", () => {
  assertEquals(defaultSignals(trace), ["A", "B", "s.0", "s.1"]);
});

Deno.test("wave: bit lanes merge equal steps and keep X and Z", () => {
  const [a, b] = lanesOf(trace, ["A", "B"]);
  assertEquals(a.segments.map((s) => [s.from, s.to, s.level]), [[0, 2, "0"], [2, 4, "1"]]);
  assertEquals(b.segments.map((s) => s.level), ["X", "1", "Z"]);
  assertEquals(b.segments[2].to, 4);
});

Deno.test("wave: bits of a word become one bus lane with hex labels and X marks", () => {
  const lanes = lanesOf(trace, ["A", "s.0", "s.1"]);
  assertEquals(lanes.map((l) => l.kind), ["bit", "bus"]);
  assertEquals(lanes[1].label, "s[1:0]");
  assertEquals(lanes[1].segments.map((s) => [s.text, s.level]), [["0x0", "value"], ["0x1", "value"], ["0xX", "X"]]);
  assertEquals(lanesOf(trace, ["s.0"])[0].kind, "bit", "one bit of a word stays a bit");
});

Deno.test("wave: selection toggles and reorders", () => {
  const sel = createSelection(trace);
  assertEquals(sel.visible(), ["A", "B", "s.0", "s.1"]);
  sel.toggle("B"); assertEquals(sel.visible(), ["A", "s.0", "s.1"]);
  assert(sel.move(0, 2)); assertEquals(sel.order.slice(0, 3), ["B", "U1.Y", "A"]);
  assert(!sel.move(0, 99));
});

Deno.test("wave: zoom and pan stay inside the steps; click x maps to a step", () => {
  const v = createView(10);
  v.zoomBy(0.5); assertEquals([v.start, v.span], [2.5, 5]);
  v.panBy(10); assertEquals(v.start, 5);
  v.panBy(-10); assertEquals(v.start, 0);
  v.zoomBy(0.01); assertEquals(v.span, 2, "never narrower than two steps");
  v.fit(); assertEquals([v.start, v.span], [0, 10]);
  assertEquals([v.stepAt(0, 100), v.stepAt(99, 100), v.stepAt(150, 100)], [0, 9, null]);
});

Deno.test("wave: cursor is a step; instantOfStep finds where a click moves the playhead", () => {
  const pb = createPlayback(trace);
  const i = instantOfStep(pb.instants, 2);
  pb.seek(i); assertEquals(pb.stepIndex, 2);
  assertEquals(instantOfStep(pb.instants, 9), -1);
});

const PAINT = { ink: "#111111", muted: "#222222", rule: "#333333", accent: "#444444", background: "#555555" };

Deno.test("wave: svg has a lane label, a cursor on the step and the paint it is given", () => {
  const view = createView(4), lanes = lanesOf(trace, ["A", "s.0", "s.1"]);
  const svg = waveSvg(lanes, view, { cursor: 2, width: 510, paint: PAINT });
  assert(svg.includes("s[1:0]") && svg.includes('data-wave="cursor"'), "label and cursor");
  assert(!svg.includes("var(--"), "export svg has no theme variables");
  assert(svg.includes(PAINT.accent));
  const xSvg = waveSvg(lanesOf(trace, ["B"]), view, { cursor: null, paint: PAINT });
  const xLabel = /<text [^>]*fill="([^"]+)"[^>]*>X<\/text>/.exec(xSvg);
  assert(xLabel && xLabel[1] === PAINT.ink, `X/Z label text takes ink for contrast: ${xLabel?.[1]}`);
  assert(!xSvg.includes(`fill="${PAINT.muted}"`), "muted is not used for text");
  assert(!waveSvg(lanes, view, { cursor: null, paint: PAINT }).includes('data-wave="cursor"'));
});

Deno.test("wave: export paint is read from the figure tokens, and a missing token is an error", () => {
  const values = { "--fig-ink": "#111111", "--fig-muted": "#222222", "--fig-rule": "#333333", "--fig-high": "#444444", "--fig-background": "#555555" };
  assertEquals(paintFrom((name) => values[name]), PAINT);
  assertEquals(FIG_TOKENS.accent, "--fig-high");
  let msg = "";
  try { paintFrom((name) => (name === "--fig-ink" ? "" : values[name])); } catch (e) { msg = e.message; }
  assert(msg.includes("--fig-ink"), `missing token named: ${msg}`);
});

Deno.test("wave: export formats give svg and null when nothing is shown", async () => {
  const f = waveFormats(() => ({ lanes: lanesOf(trace, ["A"]), view: createView(4), cursor: 0, label: "Waves" }), async (svg) => svg, () => PAINT);
  assert(f.svg().startsWith("<svg"));
  const none = waveFormats(() => ({ lanes: [], view: createView(4) }), undefined, () => PAINT);
  assertEquals(none.svg(), null);
});

Deno.test("EX1C: wave Copy gives LaTeX and Markdown image references that name the exported PNG", async () => {
  let file = "adder Waveforms";
  const f = waveFormats(() => ({ lanes: lanesOf(trace, ["A"]), view: createView(4), cursor: 0, label: "Waveforms", file }), async (svg) => svg, () => PAINT);
  const png = outputFileName(file, "png");
  assertEquals(png, "adder-waveforms.png");
  assertEquals((await resolveOutputFormat(f, "latex")).value, "\\includegraphics{adder-waveforms}\n");
  assertEquals((await resolveOutputFormat(f, "markdown")).value, "![Waveforms](adder-waveforms.png)\n");
  file = "counter Waveforms";   // resolved at each click: a renamed project names its own file
  assert((await resolveOutputFormat(f, "latex")).value.includes("{counter-waveforms}"));
  const bare = waveFormats(() => ({ lanes: lanesOf(trace, ["A"]), view: createView(4), cursor: 0, label: "Waveforms" }), undefined, () => PAINT);
  assertEquals(bare.markdown(), "![Waveforms](waveforms.png)\n", "without a file name, the label names the file");
});

Deno.test("EX1C: wave Copy is unavailable when no signal is shown", async () => {
  const none = waveFormats(() => ({ lanes: [], view: createView(4), label: "Waveforms" }), undefined, () => PAINT);
  for (const k of ["latex", "markdown", "svg", "png"]) {
    let msg = ""; try { await resolveOutputFormat(none, k); } catch (e) { msg = e.message; }
    assert(/not available/.test(msg), `${k}: ${msg}`);
  }
});
