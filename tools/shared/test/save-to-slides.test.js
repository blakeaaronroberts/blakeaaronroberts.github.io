// "Save to slides" in Export (SLIDES2 S2e): the record that goes into the figure library.
import { saveToSlides } from "../src/output-actions.js";
import { createExports } from "../src/editor/exports.js";
import { openLibrary } from "../src/library.js";
import { slidesRecord } from "../src/logic/output.js";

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

Deno.test("an unnamed source never replaces a different figure; the same figure updates its own entry", async () => {
  const library = openLibrary({ indexedDB: null });
  const save = (source) => saveToSlides({ name: "figure", kind: "circuit", source, unnamed: true }, "x", { library });
  assert((await save("a")).name === "figure");
  assert((await save("b")).name === "figure_2", "a different figure takes a suffix");
  assert((await save("a")).name === "figure" && (await save("b")).name === "figure_2", "the same figure keeps its entry");
  assert((await library.list()).length === 2 && (await library.get("circuit", "figure")).source === "a");
  const pic = (svg) => saveToSlides(slidesRecord("K-map of F", { svg: () => svg }), "x", { library });
  await pic("<svg>1</svg>"); await pic("<svg>2</svg>"); await pic("<svg>1</svg>");
  assert((await library.list()).length === 4 && (await library.get("svg", "K-map_of_F")).svg === "<svg>1</svg>", "logic names are defaults");
});

Deno.test("a named source updates its entry", async () => {
  const library = openLibrary({ indexedDB: null });
  for (const source of ["a", "b"]) await saveToSlides({ name: "adder", kind: "circuit", source }, "x", { library });
  assert((await library.list()).length === 1 && (await library.get("circuit", "adder")).source === "b");
});

Deno.test("an editor's untouched name is marked unnamed", async () => {
  const make = (name) => createExports({ svg: () => "<svg/>", slides: true }, { ready: async () => {}, doc: () => ({}), name: () => name, unnamed: () => name === "machine" });
  assert((await make("machine").slides()).unnamed === true && (await make("adder").slides()).unnamed === false);
  const own = createExports({ svg: () => "", slides: () => ({ name: "figure", kind: "circuit", source: "{}", unnamed: true }) }, { ready: async () => {}, doc: () => ({}) });
  assert((await own.slides()).unnamed === true);
});
