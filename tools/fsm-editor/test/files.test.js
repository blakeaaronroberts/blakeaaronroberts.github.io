// The tables and equations images: ink comes from the page's ink role (exports use the universal figure roles), else currentColor.
// Run: quarto run tools/fsm-editor/test/run.js
import * as D from "../src/doc.js";
import { equationsSvg, tablesSvg } from "../src/files.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const example = async (name) => D.fromFsm(JSON.parse(await Deno.readTextFile(new URL(`../../shared/src/logic/model/examples/fsm/${name}.json`, import.meta.url))));

/** Pretend the page has `--fig-ink` set to `ink` for the duration of `fn`. */
async function withInk(ink, fn) {
  const saved = { document: globalThis.document, getComputedStyle: globalThis.getComputedStyle };
  globalThis.document = { documentElement: {} };
  globalThis.getComputedStyle = () => ({ getPropertyValue: (name) => (name === "--fig-ink" ? ink : "") });
  try { return await fn(); } finally { Object.assign(globalThis, saved); }
}

Deno.test("tables and equations images take their ink from the figure role", async () => {
  const d = await example("detector_1011");
  const tables = await withInk("#101010", () => tablesSvg(d)), eqs = await withInk("#101010", () => equationsSvg(d));
  assert(tables.includes('fill="#101010"') && !tables.includes("#000000"), "tables use the ink role");
  assert(eqs.includes('fill="#101010"') && !eqs.includes("#000000"), "equations use the ink role");
});

Deno.test("no page: the images draw in currentColor, with no colour literal", async () => {
  const d = await example("detector_1011");
  const tables = tablesSvg(d), eqs = equationsSvg(d);
  assert(tables.includes('fill="currentColor"') && tables.includes('stroke="currentColor"') && !/#[0-9a-f]{3,6}\b/i.test(tables), "tables");
  assert(eqs.includes('fill="currentColor"') && !/#[0-9a-f]{3,6}\b/i.test(eqs), "equations");
});
