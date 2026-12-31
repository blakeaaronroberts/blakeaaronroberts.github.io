// SHELL2.14: the module tools that have a tab of their own in the Workbench, mounted through their own index.js with their
// chrome. `key` is the tab (tabs.js), `store` the folder their saved work has under the Workbench's storage prefix.
// PERF2 step 3: each tool loads with import() on the tab's first use, so the Workbench paints before their code loads.
// A tool whose import fails breaks only its own tab, which shows the error (loadTab).

import { toolbarShows } from "./tabs.js";
import { W, BAR, fill } from "./strings.js";

const SOLVER = () => import("../../logic/solver/src/index.js");
const NUMBERS = () => import("../../logic/number-systems/src/index.js");
const REQUIREMENTS = () => import("../../requirements/src/index.js");
const DOCGEN = () => import("../../doc-generator/src/index.js");
const SLIDES = () => import("../../slides/src/index.js");
const IFDEF = () => import("../../interface-definition/src/index.js");
const BLOCKS = () => import("../../block-diagram/src/index.js");

/** The function schema, addressed from here: the tools' own default is relative to their own pages. */
const schemaUrl = new URL("../../shared/src/logic/model/schema/function.schema.json", import.meta.url).href;

/**
 * PERF2: a tool's module, loaded now. A failed import reports the error (`onError`, the tab shows it) and gives null, so the
 * tab alone breaks; a mount error is not caught here (the shell reports it as before).
 */
export async function loadTab(key, load, onError = () => {}) {
  try { return await load(); }
  catch (e) { onError(fill(BAR.tabFail, { key, message: e?.message ?? e })); return null; }
}
/** The tab's stand-in when its tool did not load: nothing to save, load or destroy. */
const failedTool = () => ({ panes: [], on() {}, off() {}, save() {}, load() {}, destroy() {}, follow() { return false; } });
/** Shows a load error in the tab's element (text only; no markup from the error). */
function showTabError(element, message) {
  if (!element?.ownerDocument) return;
  const p = element.ownerDocument.createElement("p");
  p.className = "fe-mod-error"; p.setAttribute("role", "alert"); p.textContent = message;
  element.replaceChildren(p);
}

/** BUG26: the Interface tool reads the diagram the Block Diagram tab saves; in the Workbench that key has the host prefix. */
export const sourceStorageFor = (storage) => (typeof storage === "string" ? storage.replace(/[^/]*\/$/, "") + "block-diagram/source" : undefined);
/**
 * BUG35b: the Doc Generator reads its sources (diagram, interfaces, requirements) from storage under the host's prefix, not the
 * bare keys, and re-reads them when one of those tools changes (the host calls `follow`; only a real change refreshes).
 * PERF2: the Doc Generator loads on its tab's first use; a failed load shows the error in the tab.
 */
export const prefixedStorage = (storage, base = () => globalThis.localStorage) => {
  const prefix = typeof storage === "string" ? storage.replace(/[^/]*\/$/, "") : "";
  return { getItem: (k) => base()?.getItem(prefix + k) ?? null };
};
export async function mountDocgen(element, options, mount, base) {
  const docgen = await loadTab("document", DOCGEN, (m) => showTabError(element, m));
  if (!docgen) return failedTool();
  const source = prefixedStorage(options.storage, base);
  const tool = await (mount ?? docgen.mount)(element, { ...options, chrome: true, sourceStorage: source });
  const snap = () => JSON.stringify(Object.values(docgen.SOURCE_KEYS).flat().map((k) => source.getItem(k)));
  let seen = snap();
  return Object.assign(tool, { follow() { const now = snap(); if (now === seen) return false; seen = now; tool.session?.refreshSources(); return true; } });
}
/**
 * BUG26: on the Slide tab's show, the Workbench's circuit (and its timing, when it is a WaveDrom text) go to the Slides tool by
 * name, as if attached by hand. Existing slide content is untouched.
 */
export async function feedSlides(tool, { name, circuit, timing }) {
  const attach = tool?.app?.attach;
  if (!attach || !name || !circuit) return false;
  await attach(`${name}.json`, circuit);
  try { if (timing && Array.isArray(JSON.parse(timing).signal)) await attach(`${name}.json`, timing); } catch { /* not WaveDrom: left out */ }
  return true;
}

/** PERF2: a tab whose tool loads now: `use` gets the loaded module, or the failed stand-in (the tab shows the error). */
const withTool = async (key, element, load, use) => {
  const tool = await loadTab(key, load, (m) => showTabError(element, m));
  return tool ? use(tool) : failedTool();
};
const module = (key, store, load, extra = {}) => ({ key, store, mount: (element, options) => withTool(key, element, load, (t) => t.mount(element, { ...options, chrome: true, ...extra })) });

/** BUG24b: the Slides tool wants { draft, edit } keys, not one prefix: a string prefix becomes the Workbench's own slides folder. */
export const slideStorage = (s) => (typeof s === "string" ? { draft: `${s}draft-v1`, edit: { storage: `${s}edit/figure-editor/`, timingStorage: `${s}edit/timing-diagram/` } } : s);
/**
 * BDHOT1: a tool's own command buttons, moved to the Workbench's one top bar, shown on its tab only (tabs.js toolbarShows). The
 * nested bar is not drawn (BUG44), so they were out of reach. Undo, Redo, Export and Keys stay the host's: those already act on
 * the tool in view. The circuit's Open, New and Save give way to the tool's own there. `fe-mod-pane` tells the host the buttons are not its own.
 * Returns what puts the host's bar back.
 */
export function lendToolbar(element, key) {
  const editor = element.closest?.(".fe-modsec")?.closest(".fe"), bar = editor?.querySelector(".fe-toolbar"), own = element.querySelector(".fe-toolbar");
  if (!bar || !own) return () => {};
  const view = editor.closest("[data-workspace]")?.dataset.workspace;
  const lent = [], tagged = [];
  const place = (g) => { g.dataset.tb = key; g.classList.add("fe-mod-pane"); g.hidden = !toolbarShows(key, view); lent.push(g); };
  const before = [...bar.children].find((g) => g.getAttribute("aria-label") === BAR.file) ?? null;
  for (const g of [...own.children].filter((x) => [BAR.tool, BAR.edit, BAR.clipboard, BAR.view, BAR.machineMenus].includes(x.getAttribute("aria-label")))) {
    place(g); before ? before.before(g) : bar.append(g); bar.watchGroup?.(g);
  }
  const files = element.ownerDocument.createElement("div");
  files.className = "fe-group"; files.setAttribute("role", "group"); files.setAttribute("aria-label", W.diagramFile);
  for (const id of ["open", "saveProject", "saveJson"]) { const b = own.querySelector(`[data-cmd="${id}"]`); if (b) files.append(b); }
  if (files.children.length && key === "blocks") {   // the State Machine tab keeps the circuit's Open, New and Save
    for (const id of ["open", "new", "save"]) {
      const b = bar.querySelector(`[data-cmd="${id}"]`);
      if (b) { b.dataset.tb = "circuitfile"; b.hidden = !toolbarShows("circuitfile", view); tagged.push(b); }
    }
    const exp = [...bar.querySelectorAll("[data-cmd]")].find((b) => /^export/i.test(b.dataset.cmd));
    place(files); exp ? exp.before(files) : bar.append(files);
  }
  return () => { for (const g of lent) g.remove(); for (const b of tagged) { b.removeAttribute("data-tb"); b.hidden = false; } };
}

/** The Block Diagram tool once its tab has mounted it (the host's project save and open reach it through `legacy.blocks`). */
let blocksTool = null;
/**
 * BUG25: the Block Diagram is an editor with its own shell; in a tab it docks its side panes like the form tools do (the host
 * borrows `.fe-pane` elements), and its own page chrome stays in the section (editor.css .fe-modsec).
 */
const blocksModule = {
  key: "blocks", store: "block-diagram",
  async mount(element, options) {
    const blocks = await loadTab("blocks", BLOCKS, (m) => showTabError(element, m));
    if (!blocks) return failedTool();
    const tool = await blocks.mount(element, { pack: "../schematic-editor/symbol-pack/", ...options, chrome: true });
    blocksTool = tool;
    const owned = tool.destroy?.bind(tool), giveBack = lendToolbar(element, "blocks");
    return Object.assign(tool, { panes: [...element.querySelectorAll(".fe-pane")], destroy() { if (blocksTool === tool) blocksTool = null; giveBack(); owned?.(); } });
  },
};

/**
 * BUG25: what the host's old Block Diagram / Interface sections (parts.blocks, parts.interface) now are. The tabs are modules
 * above, so these mount nothing; they answer the host's save and open for the diagram and relay nothing between views (the
 * Interface Definition reads the diagram itself). PERF2: their meta is static, so the host needs no tool loaded for it.
 */
const stand = (kind) => ({
  meta: { id: kind === "blocks" ? "block-diagram" : "interface-definition" },
  mount: async () => ({
    on: () => {}, off: () => {},
    save: (format) => (kind === "blocks" ? blocksTool?.save(format) : undefined),
    load: (format, text) => (kind === "blocks" ? blocksTool?.load(format, text) : undefined),
    // BDHOT1: the host's Undo and Redo on the Block Diagram tab
    ...(kind === "blocks" ? { undo: () => blocksTool?.undo(), redo: () => blocksTool?.redo(), canUndo: () => !!blocksTool?.canUndo, canRedo: () => !!blocksTool?.canRedo } : {}),
  }),
});
export const legacy = { blocks: stand("blocks"), interface: stand("interface") };

/** Every tab that mounts a whole tool, in no particular order; tabs.js SECTIONS sets the order on screen. */
export const MODULES = [
  module("requirements", "requirements", REQUIREMENTS),
  { key: "interface", store: "interface-definition", mount: (element, options) => withTool("interface", element, IFDEF, (t) => t.mount(element, { ...options, chrome: true, sourceStorage: sourceStorageFor(options.storage) })) },   // BUG25: the form tool, with its rail panes docked (it was the Block Diagram)
  blocksModule,
  { key: "document", store: "doc-generator", follows: ["requirements", "interface", "blocks"], mount: (element, options) => mountDocgen(element, options) },   // BUG35b: follows the sources the shared project keeps

  module("solver", "solver", SOLVER, { schemaUrl }),
  module("numbers", "number-systems", NUMBERS),
  { key: "slide", store: "slides", feed: feedSlides, mount: (element, options) => withTool("slide", element, SLIDES, (t) => t.mount(element, { ...options, storage: slideStorage(options.storage) })) },   // BUG24b: the Slides tool replaces the built-in Slide view
];
