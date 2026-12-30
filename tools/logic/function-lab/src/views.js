// BUG5: the four views of Function Lab, each mountable on its own. A view is another module mounted through its
// src/index.js (or, for the circuit, the drawing plus the analyzer's), given the function as function-file text.
// No DOM at import.
//
//   const view = await mountView("kmap", element, { schemaUrl })
//   view.load(functionText)  ->  { shown: true } or { shown: false, message }
//   view.destroy()

import { functionsOf } from "../../../shared/src/logic/functions.js";
import { buildCircuit, STYLES } from "../../../shared/src/logic/build.js";
import { el } from "../../../shared/src/logic/ui.js";
import { typesetSvg } from "../../../shared/src/logic/svgmath.js";
import { S, fill } from "./strings.js";

export { STYLES };

/** The features each view shows: its own input controls are left out, since the function comes from outside. */
export const FEATURES = {
  "truth-table": ["truth-table.forms", "truth-table.export"],
  kmap: ["kmap.group", "kmap.steps", "kmap.export"],
  circuit: ["analyze.export"],
  steps: ["solver.goal", "solver.turn", "solver.export"],
};
/** The names mountView takes, in tab order. */
export const VIEW_NAMES = Object.keys(FEATURES);

const MODULES = {
  "truth-table": () => import("../../truth-table/src/index.js"),
  kmap: () => import("../../kmap/src/index.js"),
  steps: () => import("../../solver/src/index.js"),
};

/** The circuit file text for functions, in a gate style. */
export const circuitText = (functions, style = "sop") => JSON.stringify(buildCircuit(functions, { style }), null, 2) + "\n";

const hosted = (name, { schemaUrl, embedded, storage, params, exportSlot }) => ({ schemaUrl, embedded, storage, params, exportSlot, chrome: false, features: FEATURES[name] });

/** LOGICLAB1: move a hosted module's toolbar groups into `slot` (the lab's Inputs pane) and drop its toolbar. Returns what moved. */
function liftControls(host, slot) {
  const bar = host.querySelector(".ts-toolbar");
  if (!slot || !bar) return [];
  const moved = [...bar.children].filter((c) => !c.classList.contains("fe-name"));
  slot.append(...moved);
  bar.remove();
  return moved;
}

/** A module view: `onEdit(text)` hears the edits the module makes itself (a clicked table or map cell). */
async function moduleView(name, element, options) {
  const { mount } = await MODULES[name]();
  const host = el("div", {});
  element.append(host);
  const tool = await mount(host, hosted(name, options));
  // LOGICLAB1: given a control slot (the lab's Inputs pane), the module's toolbar groups move there and its toolbar goes.
  const moved = liftControls(host, options.controlSlot);
  const offEdit = options.onEdit ? tool.on("change", (e) => { if (e.format === "function") options.onEdit(e.text); }) : null;
  return {
    tool,
    load: (text) => tool.load("function", text),
    destroy() { offEdit?.(); tool.destroy(); for (const c of moved) c.remove(); host.remove(); },
  };
}

/** The circuit view: a gate drawing of the function, and the analyzer's reading of that same circuit. */
async function circuitView(element, options) {
  const { mount } = await import("../../analyze/src/index.js");
  const style = el("select", { ariaLabel: S.style }, ...[["sop", S.styleSop], ["pos", S.stylePos], ["nand", S.styleNand]].map(([value, textContent]) => el("option", { value, textContent })));
  style.value = "sop";
  const picture = el("div", { className: "fl-drawing" });
  const host = el("div", {});
  const styleRow = el("label", { className: "fl-style" }, el("span", { className: "fe-grouplabel label-mono", textContent: S.style }), style);
  if (options.controlSlot) options.controlSlot.append(styleRow); else element.append(styleRow);
  element.append(picture, host);
  const tool = await mount(host, { ...hosted("circuit", options), examples: [] });
  const moved = liftControls(host, options.controlSlot);
  let functions = null, pack = null, drawn = 0, text = "", ready = Promise.resolve();

  async function draw() {
    const mine = ++drawn;
    try {
      const { loadPack, parseCircuit, convertHandLevels, resolveLogic, texNeeded, exportSvg } = await import("../../../schematic-editor/src/index.js");
      const base = new URL("../../../schematic-editor/symbol-pack/", import.meta.url);
      pack ??= loadPack(async (p) => { const r = await fetch(new URL(p, base)); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.text(); });
      // As the editor's figureSvg, but the labels come from svgmath.js: this page's own MathJax writes HTML, not SVG.
      const symbols = await pack, doc = resolveLogic(convertHandLevels(parseCircuit(text).doc, symbols), symbols), typeset = new Map();
      await typesetSvg(texNeeded(doc, symbols), typeset);
      const svg = exportSvg(doc, symbols, { typeset, preserveLevels: true });
      if (mine !== drawn) return;
      picture.replaceChildren(el("img", { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, alt: fill(S.drawingAlt, { names: functions.map((f) => f.output ?? f.id).join(", ") }) }));
    } catch (e) {
      if (mine === drawn) picture.replaceChildren(el("p", { className: "an-error", role: "alert", textContent: fill(S.noDrawing, { why: e.message }) }));
    }
  }
  function show() {
    try { text = circuitText(functions, style.value); } catch (e) { return { shown: false, message: e.message }; }
    const r = tool.load("circuit", text);
    ready = options.drawing === false ? Promise.resolve() : draw();
    return r;
  }
  style.addEventListener("change", () => { if (functions) show(); });
  return {
    tool,
    load: (t) => { functions = functionsOf(t); return show(); },
    /** The circuit file of what is shown (for tests and hosts). */
    circuit: () => text,
    ready: () => ready,
    destroy() { tool.destroy(); styleRow.remove(); for (const c of moved) c.remove(); element.replaceChildren(); },
  };
}

/** Mount one view alone into `element`. */
export async function mountView(name, element, options = {}) {
  if (!VIEW_NAMES.includes(name)) throw new Error(`Function Lab has no view "${name}" (views: ${VIEW_NAMES.join(", ")})`);
  return name === "circuit" ? circuitView(element, options) : moduleView(name, element, options);
}
