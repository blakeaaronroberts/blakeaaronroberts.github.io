// PERF2css: the Workbench page loads only the core stylesheets in its head; each tab's sheets load on first activation.
// Static checks (no browser): the head list, the per-tab map and the original 19 sheets all agree.

const root = new URL("../../../", import.meta.url);
const read = (rel) => Deno.readTextFileSync(new URL(rel, root));
const eq = (a, b, msg) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
};
const sorted = (xs) => [...xs].sort();

// The 19 sheets index.qmd loaded in its head before this batch (paths relative to tools/workbench/index.qmd).
const ORIGINAL_19 = [
  "../shared/shell.css", "../schematic-editor/editor.css", "../shared/editor-shell.css", "../timing/src/timing.css",
  "../shared/logic.css", "../shared/src/editor/float-field.css", "../logic/truth-table/src/table.css",
  "../logic/kmap/src/kmap.css", "../logic/solver/src/solver.css", "../logic/number-systems/src/numbers.css",
  "../shared/svinput.css", "../simulator/src/simulator.css", "../block-diagram/src/block-diagram.css",
  "../fsm-editor/src/fsm-editor.css", "../shared/form-card.css", "../interface-definition/src/interface-definition.css",
  "../requirements/src/requirements.css", "../doc-generator/src/doc-generator.css", "../slides/slides.css",
];

const frontMatterCss = () => {
  const fm = read("tools/workbench/index.qmd").replace(/\r/g, "").match(/^---\n([\s\S]*?)\n---/)[1];
  return [...fm.matchAll(/^\s+- (\S+\.css)$/gm)].map((m) => m[1]);
};

const loader = () => import(new URL("../tab-css.js", import.meta.url).href);

Deno.test("head holds exactly the core sheets", async () => {
  const { CORE_CSS } = await loader();
  eq(frontMatterCss(), CORE_CSS, "index.qmd css: must equal CORE_CSS");
  eq(sorted(CORE_CSS), sorted([
    "../shared/shell.css", "../schematic-editor/editor.css", "../shared/editor-shell.css", "../shared/src/editor/float-field.css",
  ]), "core set");
});

Deno.test("no deferred sheet is in the head", async () => {
  const { CORE_CSS, TAB_CSS } = await loader();
  const deferred = Object.values(TAB_CSS).flat();
  for (const href of frontMatterCss()) {
    if (deferred.includes(href)) throw new Error(`deferred sheet in head: ${href}`);
  }
  eq(CORE_CSS.filter((h) => deferred.includes(h)), [], "core and tab map overlap");
});

Deno.test("core plus tab map covers the original 19 sheets, nothing dropped", async () => {
  const { CORE_CSS, TAB_CSS } = await loader();
  const all = new Set([...CORE_CSS, ...Object.values(TAB_CSS).flat()]);
  eq(sorted(all), sorted(new Set(ORIGINAL_19)), "union of core and map vs original 19");
});

Deno.test("every tab in SECTIONS has a map entry, and no others", async () => {
  const { TAB_CSS } = await loader();
  const tabsSrc = read("tools/figure-editor/src/tabs.js");
  const line = tabsSrc.split("\n").find((l) => l.startsWith("export const SECTIONS"));
  const keys = [...line.matchAll(/\["([a-z]+)", "/g)].map((m) => m[1]);
  eq(sorted(Object.keys(TAB_CSS)), sorted(keys), "TAB_CSS keys vs SECTIONS keys");
});

Deno.test("every mapped sheet exists on disk", async () => {
  const { CORE_CSS, TAB_CSS } = await loader();
  const files = [...CORE_CSS, ...Object.values(TAB_CSS).flat()];
  for (const href of files) {
    const path = new URL(href, new URL("tools/workbench/index.qmd", root));
    await Deno.stat(path);
  }
});

Deno.test("loader exports the watcher and the loader", async () => {
  const mod = await loader();
  eq(typeof mod.loadCss, "function", "loadCss");
  eq(typeof mod.loadTabCss, "function", "loadTabCss");
  eq(typeof mod.watchTabCss, "function", "watchTabCss");
});
