// Records test/fixtures/figures-golden.json: what the Workbench's artifacts() returns for the full-adder example (frames -1, 0, 2),
// the reference for M2.2's byte-for-byte test of figures.js. Run it on the code BEFORE the drawing moves out of app.js:
//   quarto run tools/figure-editor/test/record-figures-golden.js <site folder> <raw output .json>
// <site folder> is a rendered _site (the Workbench page at tools/workbench/) whose tools/*/src hold the code to record.
// The raw output is then cut down to the fixture's keys (figureRoles, circuit, wavedrom, frames) with a note.
import { launch, serve } from "./browser/cdp.js";
const root = Deno.args[0], out = Deno.args[1];
const server = serve(root, 4188);
const page = await launch({ port: 9344, width: 1280, height: 900, scheme: "light" });
const base = "http://127.0.0.1:4188/tools/workbench/";
const wave = { signal: [
  { name: "A", wave: "00001111" }, { name: "B", wave: "00110011" }, { name: "Cin", wave: "01010101" },
  { name: "S", wave: "01101001" }, { name: "Cout", wave: "00010111" }] };
await page.goto(base);
await page.eval(`localStorage.clear(); localStorage.setItem("timing-diagram/source", ${JSON.stringify(JSON.stringify(wave))}); true`);
await page.goto(base); await page.waitFor("!!window.figureEditor"); await page.sleep(1500); await page.eval(`(() => { if (document.querySelector(".fe-start")?.open) document.querySelector(".fe-start [data-start=example]").click(); })()`);
try { await page.waitFor(`!!window.figureEditor && window.figureEditor.doc.elements.length > 0`, 8000); } catch (e) { console.log(await page.eval(`JSON.stringify({fe: !!window.figureEditor, keys: window.figureEditor && Object.keys(window.figureEditor), start: document.querySelector(".fe-start")?.open})`), page.errors); Deno.exit(1); }
await page.sleep(2500);
const data = await page.eval(`(async () => {
  const t = window.figureEditor, res = {};
  const css = getComputedStyle(document.documentElement);
  res.figureRoles = Object.fromEntries(["ink","accent","background","high","flow","highlight","shade","muted","rule","unknown","floating"].map((k) => [k, css.getPropertyValue("--fig-" + k).trim()]));
  res.circuit = t.save();
  res.wavedrom = localStorage.getItem("timing-diagram/source");
  const cache = new Map();   // typeset results the shared test fixture (schematic-editor/test/fixtures/mathjax.json) does not hold
  await (await import("/tools/schematic-editor/src/mathjax.js")).typesetAll(["CIN", "COUT", "\\\\mathrm{00}", "\\\\mathrm{01}", "\\\\mathrm{11}", "\\\\mathrm{10}"], cache);
  res.typesets = Object.fromEntries(cache);
  t.load(res.circuit);   // a host given the saved text opens it: the golden is what the Workbench exports after opening that text
  await new Promise((r) => setTimeout(r, 1500));
  res.frames = {};
  for (const f of [-1, 0, 2]) res.frames[f] = await t.artifacts({ frame: f });
  return JSON.stringify(res);
})()`);
await Deno.writeTextFile(out, data);
console.log(data.length, JSON.stringify(JSON.parse(data).figureRoles));
for (const f of ["-1","0","2"]) { const r = JSON.parse(data).frames[f]; console.log(f, Object.entries(r).map(([k,v]) => k + ":" + (typeof v === "string" ? v.length : JSON.stringify(v)?.slice(0,60))).join(" | ")); }
console.log(page.errors.slice(0,5));
await server.shutdown(); Deno.exit(0);
