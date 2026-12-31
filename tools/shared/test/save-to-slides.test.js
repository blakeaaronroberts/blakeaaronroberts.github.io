// "Save to slides" in Export (SLIDES2 S2e): the record that goes into the figure library.
import { saveToSlides } from "../src/output-actions.js";
import { createExports } from "../src/editor/exports.js";
import { openLibrary } from "../src/library.js";

const assert = (condition, message) => { if (!condition) throw new Error(message ?? "assertion failed"); };

Deno.test("saveToSlides puts the supplied figure in the library, named by the figure or else the label", async () => {
  const library = openLibrary({ indexedDB: null });
  const a = await saveToSlides({ name: "full adder", kind: "circuit", source: "{}" }, "x", { library });
  assert(a.name === "full_adder" && a.kind === "circuit" && (await library.list()).length === 1);
  const b = await saveToSlides(async () => ({ kind: "svg", svg: "<svg/>" }), "Block diagram", { library });
  assert(b.name === "Block_diagram" && (await library.get("svg", "Block_diagram")).svg === "<svg/>");
});

Deno.test("an editor that asks for slides saves its SVG under the project name", async () => {
  const spec = { svg: () => "<svg>m</svg>", slides: true };
  const x = createExports(spec, { ready: async () => {}, doc: () => ({}), name: () => "machine" });
  const f = await x.slides();
  assert(f.name === "machine" && f.kind === "svg" && f.svg === "<svg>m</svg>");
  assert(!createExports({ svg: () => "" }, { ready: async () => {}, doc: () => ({}) }).slides, "only when asked");
});

Deno.test("an editor may supply its own record, built from the current document", async () => {
  const x = createExports({ svg: () => "", slides: (d) => ({ name: d.id, kind: "circuit", source: "{}" }) }, { ready: async () => {}, doc: () => ({ id: "adder" }) });
  assert((await x.slides()).name === "adder");
});
