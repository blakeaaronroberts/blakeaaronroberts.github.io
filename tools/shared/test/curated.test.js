// Curated embeds (scripts/embeds-lib.js): only the chosen modules are shipped, with no links and their own storage.
import { filesFor, manifestProblems, pageFor, MODULES } from "../../../scripts/embeds-lib.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const root = new URL("../../../", import.meta.url);

Deno.test("an embed ships only the chosen modules and shared code", async () => {
  for (const id of Object.keys(MODULES)) {
    const files = await filesFor(root, [`${MODULES[id]}/src/index.js`]);
    // The Simulator builds its pane in index.js's imports; the others load app.js on demand.
    // The Block Diagram's page code is its config.js (it runs on the shared createEditor since EC1.8).
    const page = id === "block-diagram" ? "config.js" : "app.js";
    if (id !== "simulator") assert(files.includes(`${MODULES[id]}/src/${page}`), `${id}: the page code, loaded on demand, is found`);
    // The Timing Diagram and Block Diagram read circuits through the Schematic Editor's index.js, so it brings that module with it.
    const own = [`${MODULES[id]}/`, "tools/shared/", ...(id === "timing" || id === "block-diagram" ? ["tools/schematic-editor/"] : [])];
    // Function Lab's views are the other function modules; its circuit view draws with the Schematic Editor.
    if (id === "function-lab") own.push("tools/logic/truth-table/", "tools/logic/kmap/", "tools/logic/solver/", "tools/logic/analyze/", "tools/schematic-editor/");
    const other = files.filter((f) => !own.some((p) => f.startsWith(p)));
    assert(!other.length, `${id} ships ${other.join(", ")}`);
    for (const f of files) await Deno.stat(new URL(f, root));
  }
});

Deno.test("every manifest can be built, and its page has no link and keeps its own storage", async () => {
  for await (const e of Deno.readDir(new URL("embeds/", root))) {
    if (!e.isDirectory) continue;
    const m = JSON.parse(await Deno.readTextFile(new URL(`embeds/${e.name}/embed.json`, root)));
    assert(!manifestProblems(m, e.name).length, manifestProblems(m, e.name).join("; "));
    const page = pageFor(m, [], { light: "l.css", dark: "d.css", fonts: [] });
    assert(!/<a\s/i.test(page) && page.includes('name="robots" content="noindex"'));
    assert(page.includes('"embed/" + config.id') && !page.includes("localStorage"));
  }
  assert(manifestProblems({ id: "x", title: "t", modules: ["figure-editor"] }, "x").length);
  assert(manifestProblems({ id: "x", title: "t", modules: ["analyze"] }, "x").length, "the analyzer's features are listed, without SystemVerilog");
  assert(manifestProblems({ id: "x", title: "t", modules: ["kmap"], start: { format: "circuit", file: "a.json" } }, "x").length, "no module reads the start format");
  for (const modules of [["schematic-editor", "timing"], ["analyze", "truth-table"]]) {
    const m = { id: "x", title: "t", modules, features: ["analyze.export"], start: { format: "circuit", file: "a.json" } };
    assert(!manifestProblems(m, "x").length, manifestProblems(m, "x").join("; "));
    assert(!/<a\s/i.test(pageFor(m, [], { light: "l.css", dark: "d.css", fonts: [] })));
  }
});

Deno.test("BUG10: Function Lab can be embedded, with its own storage and its symbol pack", async () => {
  assert(MODULES["function-lab"] === "tools/logic/function-lab");
  const m = { id: "x", title: "t", modules: ["function-lab"], start: { format: "function", file: "a.json" } };
  assert(!manifestProblems(m, "x").length, manifestProblems(m, "x").join("; "));
  const page = pageFor(m, [], { light: "l.css", dark: "d.css", fonts: [] });
  assert(page.includes('storage: key + "/function-lab/"') && !page.includes("localStorage"));
  assert((await Deno.readTextFile(new URL("scripts/embeds-lib.js", root))).includes('"function-lab": ["tools/schematic-editor/symbol-pack/"]'));
});

Deno.test("the quick embeds of the editors keep their own storage", async () => {
  for (const page of ["workbench", "schematic-editor", "timing-diagram"]) {
    const q = await Deno.readTextFile(new URL(`tools/${page}/index.qmd`, root));
    assert(/storage: "embed\//.test(q), page);
  }
});

Deno.test("EMB1.10: the simulator, block diagram and number systems can be embedded, each with its own storage", () => {
  for (const id of ["simulator", "block-diagram", "number-systems"]) assert(MODULES[id], id);
  const theme = { light: "l.css", dark: "d.css", fonts: [] };
  for (const modules of [["simulator"], ["block-diagram"], ["number-systems"], ["schematic-editor", "simulator"]]) {
    const m = { id: "x", title: "t", modules, features: undefined };
    assert(!manifestProblems(m, "x").length, manifestProblems(m, "x").join("; "));
    const page = pageFor(m, [], theme);
    assert(!/<a\s/i.test(page) && !page.includes("localStorage"), modules.join());
  }
  const sim = pageFor({ id: "x", title: "t", modules: ["simulator"] }, [], theme);
  assert(sim.includes('storage: key + "/simulator/"') && sim.includes('"reads":"circuit"'));
  assert(pageFor({ id: "x", title: "t", modules: ["block-diagram"] }, [], theme).includes('"editor":true'), "the diagram fills the space it is given");
  assert(manifestProblems({ id: "x", title: "t", modules: ["number-systems"], start: { format: "circuit", file: "a.json" } }, "x").length, "number systems reads no start format");
});
