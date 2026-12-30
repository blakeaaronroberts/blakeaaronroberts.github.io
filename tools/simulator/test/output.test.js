// Copy and export formats of the log, the grid and the waveform.
import { gridFormats, gridSvg, gridTable, logFormats, logLatex, logMarkdown, logSvg, pngScale, wholeRun } from "../src/output.js";
import { logLines } from "../src/log.js";
import { run } from "../src/scenario.js";
import { resolveOutputFormat } from "../../shared/src/output-actions.js";
import { assert, assertEquals, circuit, flipflopScenario } from "./fixtures.js";

const lines = () => logLines(run(circuit("d_flipflop"), flipflopScenario()).trace);
const text = (...t) => t.map((x) => ({ text: x }));

Deno.test("log LaTeX is a verbatim block that keeps every line, and cannot be closed early", () => {
  const tex = logLatex(text("t=0  Q  X -> 1", "\\end{verbatim} oops"));
  assert(tex.startsWith("\\begin{verbatim}\n") && tex.endsWith("\n\\end{verbatim}\n"));
  assert(tex.includes("t=0  Q  X -> 1"));
  assertEquals(tex.match(/\\end\{verbatim\}/g).length, 1);
});

Deno.test("log Markdown is a fenced block whose fence is longer than any backtick run inside", () => {
  assertEquals(logMarkdown(text("a")), "```text\na\n```\n");
  assert(logMarkdown(text("x ```` y")).startsWith("`````text\n"));
});

Deno.test("log SVG is a labelled, escaped, sized image whose width and height come first", () => {
  const svg = logSvg(text("t=0  a<b & \"c\"", "t=1  Q  0 -> 1"), "Simulation log");
  assert(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="'));
  assert(/ role="img"/.test(svg) && svg.includes("<title") && svg.includes("<desc"));
  assert(svg.includes("a&lt;b &amp; &quot;c&quot;") && !svg.includes("a<b"));
  assert(svg.includes("Simulation log"));
  assertEquals((svg.match(/<text /g) ?? []).length, 2);
});

const PAINT = { ink: "#101010", muted: "#202020", rule: "#303030", accent: "#404040", background: "#505050" };

Deno.test("export SVG takes every colour from the paint it is given, and writes none of its own", () => {
  const svg = logSvg(text("a"), "L", PAINT);
  assert(svg.includes('fill="#505050"') && svg.includes('fill="#101010"'), "log colours");
  assert(!/#000000|#ffffff/.test(svg), "no literal black or white");
  const grid = gridSvg(gridTable(flipflopScenario()), "G", PAINT);
  assert(grid.includes('stroke="#101010"') && grid.includes('fill="#505050"'), "grid colours");
  assert(!/#000000|#ffffff/.test(grid), "grid: no literal black or white");
});

Deno.test("export formats read the paint when asked, so the file uses the page's figure tokens", () => {
  let calls = 0;
  const paint = () => { calls++; return PAINT; };
  const log = logFormats(() => ({ lines: text("x"), label: "L" }), undefined, paint).svg();
  const grid = gridFormats(() => ({ scenario: flipflopScenario() }), undefined, paint).svg();
  assertEquals(calls, 2);
  assert(log.includes("#505050") && grid.includes("#101010"));
});

Deno.test("the grid table carries each input's level down the steps, like the pane does", () => {
  const t = gridTable(flipflopScenario());
  assertEquals(t.head, ["#", "Label", "Dur", "D", "CLK"]);
  assertEquals(t.rows[0], ["0", "start", "1", "1", "0"]);
  assertEquals(t.rows[1], ["1", "", "1", "1", "1"]);
  assertEquals(t.rows.length, 6);
});

Deno.test("grid formats: LaTeX escapes, Markdown escapes pipes, SVG is a table image", () => {
  const s = { ...flipflopScenario(), inputs: ["a_b"], steps: [{ label: "x|y & 50%", duration: 1, values: { a_b: "1" } }] };
  const f = gridFormats(() => ({ scenario: s }), undefined, () => PAINT);
  const tex = f.latex(), md = f.markdown(), svg = f.svg();
  assert(tex.includes("\\begin{tabular}") && tex.includes("a\\_b") && tex.includes("x|y \\& 50\\%") && tex.includes("\\end{tabular}"));
  assert(md.includes("| # | Label | Dur | a_b |") && md.includes("x\\|y & 50%") && md.includes("| --- |"));
  assert(svg.startsWith("<svg") && svg.includes(">a_b<") && svg.includes("role=\"img\""));
});

Deno.test("formats are resolved when asked, so they follow the visible stage", async () => {
  let shown = text("one");
  const f = logFormats(() => ({ lines: shown, label: "Simulation log" }), async () => new Blob(["png"]));
  assert((await resolveOutputFormat(f, "markdown")).value.includes("one"));
  shown = text("two");
  assert((await resolveOutputFormat(f, "markdown")).value.includes("two"));
  assert((await resolveOutputFormat(f, "latex")).value.includes("two"));
});

Deno.test("PNG is the SVG passed to the rasteriser, and an empty output reports itself unavailable", async () => {
  let got = null;
  let state = { lines: text("one"), label: "Simulation log" };
  const f = logFormats(() => state, async (svg) => { got = svg; return new Blob(["p"], { type: "image/png" }); }, () => PAINT);
  const png = (await resolveOutputFormat(f, "png")).value;
  assert(png instanceof Blob && got.startsWith("<svg"));
  state = null;
  for (const k of ["latex", "markdown", "svg", "png"]) {
    let msg = ""; try { await resolveOutputFormat(f, k); } catch (e) { msg = e.message; }
    assert(/not available/.test(msg), `${k}: ${msg}`);
  }
});

Deno.test("a real log gives all four formats for the visible lines", async () => {
  const f = logFormats(() => ({ lines: lines(), label: "Simulation log" }), async () => new Blob(["p"]), () => PAINT);
  for (const k of ["latex", "markdown", "svg", "png"]) assert((await resolveOutputFormat(f, k)).value != null, k);
});

Deno.test("the PNG scale shrinks from 300 dpi so a long log stays under the canvas limit", () => {
  assertEquals(pngScale('<svg width="100" height="100"'), 300 / 96);
  assert(pngScale('<svg width="400" height="60000"') * 60000 <= 16000);
});

Deno.test("the log export covers the whole run, not only the lines up to the playhead", async () => {
  const all = lines(), upToStart = all.filter((l) => l.index <= -1);
  assert(upToStart.length < all.length);
  const f = logFormats(() => wholeRun(all, "Simulation log"), async () => new Blob(["p"]));
  const md = (await resolveOutputFormat(f, "markdown")).value;
  assertEquals(md.split("\n").length - 3, all.length);
});
