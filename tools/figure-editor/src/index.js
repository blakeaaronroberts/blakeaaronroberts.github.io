// The Figure Editor: the composite of the Schematic Editor and the Timing Diagram, with slide export, ZIP export and
// the LaTeX truth table (R1). It owns the page's shell: the toolbar (the Schematic Editor's button groups plus its own)
// and the section stack (Schematic Editor, Timing Diagram, Slide, with their bars and resizers). The Schematic Editor runs
// embedded inside it: it fills the slots the shell leaves and has no toolbar of its own. The composite lends the parts
// (slide, ZIP, LaTeX table, the Timing Diagram) and reaches the other tools only through their index.js.
//
//   const tool = await mount(element, { pack, open })
//
// Same interface as the tools it is built from (tools/shared/src/tool.js); saved work lives under "figure-editor/".

import * as schematic from "../../schematic-editor/src/index.js";
import * as timing from "../../timing/src/index.js";
import * as slide from "./slide.js";
import * as func from "./function.js";
import * as sv from "./systemverilog.js";
import * as simulator from "../../simulator/src/index.js";
import { FORMATS } from "./frame.js";
import { zipStore } from "./zip.js";
import { latexTable, parseTable } from "./latex-table.js";
import { fileSafe, reportTex, texEscape, truthTableTex } from "./report.js";
import { layoutPresets, numberPanel, sectionMenus } from "./menus.js";

/** Interface 1 (tools/shared/src/tool.js): the Schematic Editor's formats, since the composite returns its tool. */
export const meta = { ...schematic.meta, id: "figure-editor", name: "Workbench", options: ["pack", "open", "openScenario"] };

/** The parts the composite lends: what the Schematic Editor shows only when it runs inside the Figure Editor. */
export const parts = {
  slide: { ...slide, FORMATS },
  func,
  sv,
  sim: simulator,
  timing,
  zip: { zipStore },
  latex: { latexTable, parseTable },
  report: { fileSafe, reportTex, texEscape, truthTableTex },
};

const SECTIONS = [["figure", "Schematic Editor"], ["timing", "Timing Diagram"], ["sim", "Simulator"], ["function", "Function"], ["sv", "SystemVerilog"], ["slide", "Slide"]];

/** The composite's shell: its toolbar and section stack, with slots the embedded Schematic Editor fills. */
export function shell(tg) {
  const group = (label, html, end = false) => `<div class="fe-group${end ? " fe-group-end" : ""}" role="group" aria-label="${label}">${html}</div>`;
  const bar = (key, title) => `<button type="button" class="fe-sec-bar" data-cmd="view${key}" data-sec-bar="${key}" aria-expanded="false"><span class="label-mono">${title}</span><span class="fe-sec-chev" aria-hidden="true"></span></button>`;
  const resize = (a, b, A, B) => `<div class="fe-stack-resizer" data-stack-resize="${a}-${b}" role="separator" aria-label="Resize ${A} and ${B} panes" aria-orientation="horizontal" tabindex="0"></div>`;
  return `
  <div class="fe">
    <div class="fe-toolbar" role="toolbar" aria-label="Workbench">
      ${tg.name}${group("Tool", tg.tool)}${group("Edit", tg.edit)}${group("History", tg.history)}${group("Clipboard", tg.clipboard)}${group("View", tg.view)}${group("Part grid: snap step for parts", tg.grid)}
      ${group("File", tg.file)}
      <div class="fe-group fe-group-end" role="navigation" aria-label="Frames">${tg.frametosignal}${tg.frames}</div>${group("Help", `${tg.help}<button type="button" class="btn btn-sm fe-btn fe-numbers-btn" data-numbers aria-expanded="false" aria-label="Number systems" title="Number systems">0x</button>`)}${group("Open, save and export", tg.fileend)}<button type="button" class="btn btn-sm fe-btn fe-more" aria-expanded="false" aria-label="More tools and settings">⋯</button>
    </div>
    <div data-slot="left"></div>
    <div data-slot="resizer"></div>
    <div class="fe-stack" role="region" aria-label="Workspace: Schematic Editor, Timing Diagram, Simulator, Function, SystemVerilog and Slide">
      ${bar("figure", "Schematic Editor")}
      <div class="fe-sec" data-sec="figure"></div>
      ${resize("figure", "timing", "Schematic Editor", "Timing Diagram")}
      ${bar("timing", "Timing Diagram")}
      <div class="fe-sec" data-sec="timing"></div>
      ${resize("timing", "sim", "Timing Diagram", "Simulator")}
      ${bar("sim", "Simulator")}
      <div class="fe-sec" data-sec="sim"></div>
      ${resize("sim", "function", "Simulator", "Function")}
      ${bar("function", "Function")}
      <div class="fe-sec" data-sec="function"></div>
      ${resize("function", "sv", "Function", "SystemVerilog")}
      ${bar("sv", "SystemVerilog")}
      <div class="fe-sec" data-sec="sv"></div>
      ${resize("sv", "slide", "SystemVerilog", "Slide")}
      ${bar("slide", "Slide")}
      <div class="fe-sec" data-sec="slide"></div>
    </div>
    <div data-slot="status"></div>
  </div>`;
}

/**
 * On a phone the toolbar is one row (the name, Export and ⋯); ⋯ shows the other tools and the settings column as a sheet,
 * and choosing a tool or a part puts them away again (editor.css, max-width 600px).
 */
function phoneMore(element) {
  const more = element.querySelector(".fe-more"), editor = element.querySelector(".fe");
  const open = (yes) => { editor.classList.toggle("fe-more-open", yes); more.setAttribute("aria-expanded", String(yes)); };
  element.addEventListener("click", (e) => {
    if (e.target.closest(".fe-more")) open(!editor.classList.contains("fe-more-open"));
    else if (e.target.closest(".fe-toolbar [data-cmd], .fe-left [data-type], .fe-left [data-preset], .fe-left [data-module], .fe-stack")) open(false);
  });
  element.addEventListener("keydown", (e) => { if (e.key === "Escape" && editor.classList.contains("fe-more-open")) { open(false); more.focus(); } });
}

export async function mount(element, options = {}) {
  element.innerHTML = shell(await schematic.toolbarGroups());
  phoneMore(element);
  const tool = await schematic.mount(element, { storage: "figure-editor/", timingStorage: "timing-diagram/", migrate: true, ...options, host: true, parts });
  sectionMenus(element, tool);
  layoutPresets(element, tool);
  numberPanel(element);
  return tool;
}

export { SECTIONS };
