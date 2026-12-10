// The Figure Editor: the composite of the Schematic Editor and the Timing Diagram, with slide export, ZIP export and
// the LaTeX truth table (R1). It owns the page's shell: the modules' tab bar (WB2.1), the toolbar (the Schematic Editor's
// button groups plus its own) and the section stack (one section per tab). The Schematic Editor runs
// embedded inside it: it fills the slots the shell leaves and has no toolbar of its own. The composite lends the parts
// (slide, ZIP, LaTeX table, the Timing Diagram) and reaches the other tools only through their index.js.
//
//   const tool = await mount(element, { pack, open, openScenario, view, domain, mode })   view: the module to open first (as ?view=)
//   domain, mode (EMB1.4): "digital" (mode "combinational" or "sequential"), "system": only the tabs and parts that apply;
//   none, or anything unknown: the full Workbench.
//
// Same interface as the tools it is built from (tools/shared/src/tool.js); saved work lives under "figure-editor/".

import * as schematic from "../../schematic-editor/src/index.js";
import * as timing from "../../timing/src/index.js";
import * as slide from "./slide.js";
import * as func from "./function.js";
import * as machine from "./machine.js";
import * as sv from "./systemverilog.js";
import * as simulator from "../../simulator/src/index.js";
import * as blocks from "../../block-diagram/src/index.js";
import { FORMATS } from "./frame.js";
import { zipStore } from "./zip.js";
import { latexTable, parseTable } from "./latex-table.js";
import { fileSafe, reportTex, texEscape, truthTableTex } from "./report.js";
import { layoutPresets, numberPanel, sectionMenus } from "./menus.js";
import * as tabs from "./tabs.js";
import * as figures from "./figures.js";
import { requireFormat, shown } from "../../shared/src/tool.js";
import { rovingIndex, SECTIONS, stepTab, TAB_ICONS } from "./tabs.js";
import { partsToDrop, resolve, tabsFor, viewFor } from "./domains.js";

/** Interface 1 (tools/shared/src/tool.js): the Schematic Editor's formats, since the composite returns its tool. */
export const meta = { ...schematic.meta, id: "figure-editor", name: "Workbench", reads: ["circuit", "wavedrom"], writes: ["circuit", "wavedrom"], options: ["pack", "open", "openScenario", "view", "domain", "mode"] };

/** The parts the composite lends: what the Schematic Editor shows only when it runs inside the Figure Editor. */
export const parts = {
  slide: { ...slide, FORMATS },
  func,
  machine,
  sv,
  sim: simulator,
  blocks,   // BD2: the Block Diagram, mounted as a tab (its own model; saved in the project ZIP as diagram.json)
  timing,
  zip: { zipStore },
  latex: { latexTable, parseTable },
  report: { fileSafe, reportTex, texEscape, truthTableTex },
  figures,   // M2.2: the parts of a design as SVG, drawn from text (artifacts() calls it)
  tabs,   // WB2.1: the modules as tabs (which are on screen; old saved layouts)
};

/**
 * The composite's shell: the modules' tab bar (WB2.1), its toolbar and the section stack, with slots the embedded Schematic
 * Editor fills. Each tab opens its module (data-cmd view<key>, which the editor handles); one module is in view at a time,
 * or two from a layout preset. The bar's end holds the presets and one ⋯ for the module in view (menus.js).
 */
export function shell(tg, tabKeys = SECTIONS.map(([k]) => k)) {
  // tb: the toolbar group's name in tabs.toolbarShows (WB2.4); the editor hides a group on a tab it does not belong to
  const group = (label, html, end = false, tb = "") => `<div class="fe-group${end ? " fe-group-end" : ""}"${tb ? ` data-tb="${tb}"` : ""} role="group" aria-label="${label}">${html}</div>`;
  const tab = (key, title, i) => `<button type="button" role="tab" class="fe-tab" id="fe-tab-${key}" data-tab="${key}" data-cmd="view${key}" aria-controls="fe-sec-${key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><svg class="fe-icon fe-tab-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${TAB_ICONS[key] ?? ""}</svg>${title}</button>`;
  const section = (key) => `<div class="fe-sec" id="fe-sec-${key}" data-sec="${key}" role="tabpanel" aria-labelledby="fe-tab-${key}"></div>`;
  return `
  <div class="fe">
    <div class="fe-tabbar">
      <div class="fe-tabs" role="tablist" aria-label="Modules">${tabKeys.map((k, i) => tab(k, SECTIONS.find(([key]) => key === k)[1], i)).join("")}</div>
      <div class="fe-tabs-end"></div>
    </div>
    <div class="fe-toolbar" role="toolbar" aria-label="Workbench">
      ${tg.name}${group("Timing views", tg.timingviews ?? "", false, "timingviews")}${group("Tool", tg.tool, false, "tool")}${group("Edit", tg.edit, false, "edit")}${group("History", tg.history, false, "history")}${group("Clipboard", tg.clipboard, false, "clipboard")}${group("View", tg.view, false, "view")}${group("Part grid: snap step for parts", tg.grid, false, "grid")}
      ${group("File", tg.file)}
      <div class="fe-group fe-group-end" role="navigation" aria-label="Frames">${tg.frametosignal}${tg.frames}</div>${group("Help", `${tg.help}<button type="button" class="btn btn-sm fe-btn fe-numbers-btn" data-numbers aria-expanded="false" aria-label="Number systems" title="Number systems">0x</button>`)}${group("Open, save and export", tg.fileend)}<button type="button" class="btn btn-sm fe-btn fe-more" aria-expanded="false" aria-label="More tools and settings">⋯</button>
    </div>
    <div data-slot="left"></div>
    <div data-slot="resizer"></div>
    <div class="fe-stack">
      ${SECTIONS.map(([k]) => section(k)).join("\n      ")}
    </div>
    <div data-slot="status"></div>
  </div>`;
}

/**
 * The tabs' keys (WB2.1). In the tab list, Left and Right move focus along the tabs (wrapping), Home and End go to the ends,
 * Enter or Space opens the focused one. Anywhere on the page, Alt+PageDown and Alt+PageUp open the next and previous module.
 * The selected tab scrolls into view (on a phone the tabs are one row that scrolls sideways).
 */
function tabKeys(element, tool) {
  const list = element.querySelector(".fe-tabs"), tabs = () => [...list.querySelectorAll("[data-tab]")];
  list.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const all = tabs(), at = all.indexOf(document.activeElement);
    if (at < 0) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); all[at].click(); return; }
    const to = rovingIndex(all.length, at, e.key);
    if (to === null) return;
    e.preventDefault(); e.stopPropagation();   // the editor's arrow keys pan the canvas; here they move along the tabs
    all[to].focus();
  });
  window.addEventListener("keydown", (e) => {   // Ctrl+\ splits the workspace, or closes the split
    if (e.key !== "\\" || !(e.ctrlKey || e.metaKey) || e.altKey || !element.isConnected || element.querySelector("dialog[open]")) return;
    e.preventDefault(); tool.command("split");
  });
  window.addEventListener("keydown", (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || (e.key !== "PageDown" && e.key !== "PageUp")) return;
    if (!element.isConnected || element.querySelector("dialog[open]")) return;
    const all = tabs(), keys = all.map((t) => t.dataset.tab);
    const current = all.find((t) => t.getAttribute("aria-selected") === "true")?.dataset.tab;
    const next = stepTab(keys, current, e.key === "PageDown" ? 1 : -1);
    if (!next) return;
    e.preventDefault();
    const focused = list.contains(document.activeElement);
    tool.command(`view${next}`);
    if (focused) list.querySelector(`[data-tab="${next}"]`)?.focus();
  });
  // keep the selected tab in view when it changes (the tab row scrolls on a narrow window)
  new MutationObserver(() => {
    const on = list.querySelector('[aria-selected="true"]');
    if (on && list.scrollWidth > list.clientWidth) on.scrollIntoView({ block: "nearest", inline: "nearest" });
  }).observe(list, { subtree: true, attributeFilter: ["aria-selected"] });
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
    else if (e.target.closest(".fe-toolbar [data-cmd], .fe-left [data-type], .fe-left [data-preset], .fe-left [data-module], .fe-stack, .fe-tabbar")) open(false);
  });
  element.addEventListener("keydown", (e) => { if (e.key === "Escape" && editor.classList.contains("fe-more-open")) { open(false); more.focus(); } });
}

export async function mount(element, options = {}) {
  const { domain, mode, ...rest } = options;
  const picked = resolve(domain, mode);   // null: the full Workbench, as before
  const keys = picked ? tabsFor(picked.domain, picked.mode) : SECTIONS.map(([k]) => k);
  // Every section's panel stays in the stack (the editor lists them all); only the tabs and the parts follow the domain.
  element.innerHTML = shell(await schematic.toolbarGroups(), keys);
  phoneMore(element);
  const lent = picked ? Object.fromEntries(Object.entries(parts).filter(([k]) => !partsToDrop(picked.domain, picked.mode).includes(k))) : parts;
  const view = picked ? (keys.includes(rest.view) ? rest.view : viewFor(picked.domain)) : rest.view;
  const tool = await schematic.mount(element, { storage: "figure-editor/", timingStorage: "timing-diagram/", migrate: true, ...rest, ...(view ? { view } : {}), host: true, parts: lent });
  tabKeys(element, tool);
  sectionMenus(element, tool);
  layoutPresets(element, tool);
  numberPanel(element);
  // M2.2: the Workbench also loads and saves "wavedrom": the Timing Diagram's source, kept with the circuit's own.
  const { load, save } = tool;
  return Object.assign(tool, {
    load(format, data) {
      if (format !== "wavedrom") return load(format, data);
      requireFormat(meta, "load", format);
      tool.app.setWavedrom(String(data));
      return shown();
    },
    save(format) {
      if (format !== "wavedrom") return save(format);
      requireFormat(meta, "save", format);
      return tool.app.wavedrom();
    },
  });
}

export { SECTIONS };
export { figureParts, drawPart, logicFigures } from "./figures.js";
