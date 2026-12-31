// The Figure Editor: the composite of the Schematic Editor and the Timing Diagram, with slide export, ZIP export and
// the LaTeX truth table (R1). It owns the page's shell: the modules' tab bar (WB2.1), the toolbar (the Schematic Editor's
// button groups plus its own) and the section stack (one section per tab). The Schematic Editor runs
// embedded inside it: it fills the slots the shell leaves and has no toolbar of its own. The composite lends the parts
// (slide, ZIP, LaTeX table, the Timing Diagram) and reaches the other tools only through their index.js.
//
//   const tool = await mount(element, { pack, open, openScenario, view })   view: the module to open first (as ?view=)
//   One Workbench (BUG4): every tool has a tab; a tool that does not suit the circuit says so itself. BUG13: a Circuits / Systems
//   switch on the tab bar shows one tab set at a time (workbench.js).
//
// Same interface as the tools it is built from (tools/shared/src/tool.js); saved work lives under "figure-editor/".

import { BAR } from "./strings.js";
import { lifetime } from "../../shared/src/editor/lifetime.js";
import * as schematic from "../../schematic-editor/src/index.js";
import * as timing from "../../timing/src/index.js";
import * as slide from "./slide.js";
import * as func from "./function.js";
import * as sv from "./systemverilog.js";
import { fsmCodec } from "./fsmcodec.js";
import { circuitOfFsmText, fsmOfCircuit } from "./tofsm.js";
import { FORMATS } from "./frame.js";
import { zipStore } from "./zip.js";
import { latexTable, parseTable } from "./latex-table.js";
import { fileSafe, reportTex, texEscape, truthTableTex } from "./report.js";
import { embedPanel, layoutPresets, numberPanel, sectionMenus } from "./menus.js";
import * as tabs from "./tabs.js";
import { legacy, MODULES, lendToolbar } from "./modules.js";
import * as figures from "./figures.js";
import { requireFormat, shown } from "../../shared/src/tool.js";
import { rovingIndex, SECTIONS, stepTab, TAB_ICONS } from "./tabs.js";
import { adoptAnalogCircuits, adoptSystemDiagram, kindOf, workbenchForProject } from "./domains.js";
import { visibleTabs, workbenchSwitch } from "./workbench.js";

/** The tabs that mount a tool. */
const REAL = SECTIONS.filter(([k]) => kindOf(k) === "real").map(([k]) => k);

/** Interface 1 (tools/shared/src/tool.js): the Schematic Editor's formats, since the composite returns its tool. */
export const meta = { ...schematic.meta, id: "figure-editor", name: "Workbench", reads: ["circuit", "wavedrom"], writes: ["circuit", "wavedrom"], options: ["pack", "open", "openScenario", "view"] };

/** The parts the composite lends: what the Schematic Editor shows only when it runs inside the Figure Editor. */
export const parts = {
  slide: { ...slide, FORMATS },
  func,
  sv,
  sim: { mount: async (...a) => (await import("../../simulator/src/index.js")).mount(...a) },   // PERF2: loaded on the Simulator section's first use
  blocks: legacy.blocks,   // BUG25: the host's hook for the diagram in the project ZIP (diagram.json); the tab itself is a module (modules.js)
  interface: legacy.interface,   // BUG25: no longer a view of the diagram: a form-tool module (modules.js)
  fsm: { mount: async (element, options) => {
      const tool = await (await import("../../fsm-editor/src/index.js")).mount(element, options), giveBack = lendToolbar(element, "fsm"), owned = tool.destroy?.bind(tool);   // the Workbench's one top bar
      return Object.assign(tool, { destroy() { giveBack(); owned?.(); } });
    }, codec: fsmCodec, fromCircuit: fsmOfCircuit, toCircuit: circuitOfFsmText },   // SHELL1.11: the FSM Editor (saved in the project ZIP as fsm.json; the codec turns its file into fsm/0.1)
  timing,
  zip: { zipStore },
  latex: { latexTable, parseTable },
  report: { fileSafe, reportTex, texEscape, truthTableTex },
  figures,   // M2.2: the parts of a design as SVG, drawn from text (artifacts() calls it)
  tabs,   // WB2.1: the modules as tabs (which are on screen; old saved layouts)
  modules: MODULES,   // SHELL2.14: the tools with a tab of their own
};

/** One tab of the bar; the first is selected. */
const tabHtml = (key, title, i) => `<button type="button" role="tab" class="fe-tab" id="fe-tab-${key}" data-tab="${key}" data-tip="${title}" data-cmd="view${key}" aria-controls="fe-sec-${key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><svg class="fe-icon fe-tab-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${TAB_ICONS[key] ?? ""}</svg>${title}</button>`;
/** The tab buttons for these keys, in order. */
export const tabsHtml = (keys) => keys.map((k, i) => tabHtml(k, SECTIONS.find(([key]) => key === k)[1], i)).join("");

/**
 * The composite's shell: the modules' tab bar (WB2.1), its toolbar and the section stack, with slots the embedded Schematic
 * Editor fills. Each tab opens its module (data-cmd view<key>, which the editor handles); one module is in view at a time,
 * or two from a layout preset. The bar's end holds the presets and one ⋯ for the module in view (menus.js).
 */
export function shell(tg, tabKeys = REAL) {
  // tb: the toolbar group's name in tabs.toolbarShows (WB2.4); the editor hides a group on a tab it does not belong to
  const group = (label, html, end = false, tb = "") => `<div class="fe-group${end ? " fe-group-end" : ""}"${tb ? ` data-tb="${tb}"` : ""} role="group" aria-label="${label}">${html}</div>`;
  const section = (key) => `<div class="fe-sec" id="fe-sec-${key}" data-sec="${key}" role="tabpanel" aria-labelledby="fe-tab-${key}"></div>`;
  return `
  <div class="fe">
    <div class="fe-tabbar">
      <div class="fe-tabs" role="tablist" aria-label="${BAR.modules}">${tabsHtml(tabKeys)}</div>
      <div class="fe-tabs-end"></div>
    </div>
    <div class="fe-toolbar" role="toolbar" aria-label="${BAR.toolbar}">
      ${tg.name}${group(BAR.timingViews, tg.timingviews ?? "", false, "timingviews")}${group(BAR.tool, tg.tool, false, "tool")}${group(BAR.edit, tg.edit, false, "edit")}${group(BAR.clipboard, tg.clipboard, false, "clipboard")}${group(BAR.view, tg.view, false, "view")}${group(BAR.grid, tg.grid, false, "grid")}
      ${group(BAR.file, tg.file)}
      <div class="fe-group fe-group-end" role="navigation" aria-label="${BAR.cycles}">${tg.frames}</div>${group(BAR.help, tg.help)}${group(BAR.fileEnd, tg.fileend)}<button type="button" class="btn btn-sm fe-btn fe-more" aria-expanded="false" aria-label="${BAR.more}">⋯</button>
    </div>
    <div data-slot="left"></div>
    <div data-slot="resizer"></div>
    <div class="fe-stack">
      ${SECTIONS.map(([k]) => section(k)).join("\n      ")}
    </div>
    <div data-slot="right"></div>
    <div data-slot="status"></div>
  </div>`;
}

/**
 * The tabs' keys (WB2.1). In the tab list, Left and Right move focus along the tabs (wrapping), Home and End go to the ends,
 * Enter or Space opens the focused one. Anywhere on the page, Alt+PageDown and Alt+PageUp open the next and previous module.
 * The selected tab scrolls into view (on a phone the tabs are one row that scrolls sideways).
 */
export function tabKeys(element, tool, life) {
  const list = element.querySelector(".fe-tabs"), tabs = () => visibleTabs(list);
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
  life.on(window, "keydown", (e) => {   // Ctrl+\ splits the workspace, or closes the split
    if (e.key !== "\\" || !(e.ctrlKey || e.metaKey) || e.altKey || !element.isConnected || element.querySelector("dialog[open]")) return;
    e.preventDefault(); tool.command("split");
  });
  life.on(window, "keydown", (e) => {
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
  life.observe(new MutationObserver(() => {
    const on = list.querySelector('[aria-selected="true"]');
    if (on && list.scrollWidth > list.clientWidth) on.scrollIntoView({ block: "nearest", inline: "nearest" });
  }), list, { subtree: true, attributeFilter: ["aria-selected"] });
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
  const life = lifetime();   // what the shell registers outside its element; destroy() gives it back
  const embedded = String(options.storage ?? "").startsWith("embed/");
  element.innerHTML = shell(schematic.toolbarGroups());   // PERF2: the toolbar is static, so the shell paints before the editor loads
  phoneMore(element);
  // The diagram saved in the old Systems Workbench comes over once. SAVES1: a browser that refuses storage still mounts.
  if (!embedded && !options.storage) {
    const store = (() => { try { return globalThis.localStorage ?? null; } catch { return null; } })();
    adoptSystemDiagram(store);
    adoptAnalogCircuits(store);
  }
  let workbench = null;   // BUG13: the Circuits / Systems switch, made once the editor is up
  const onProject = (present) => workbench?.choose(workbenchForProject(present) ?? workbench.current());   // an opened project opens the workbench its contents belong to
  const tool = await schematic.mount(element, { storage: "figure-editor/", timingStorage: "timing-diagram/", migrate: true, ...options, host: true, parts: { ...parts, onProject } });
  workbench = workbenchSwitch(element, tool, life);
  tabKeys(element, tool, life);
  sectionMenus(element, tool, life);
  layoutPresets(element, tool, life);
  numberPanel(element);
  embedPanel(element, life);
  performance.mark?.("ui:interactive");   // PERF2: tabs and shell are wired (tti probe reads it)
  // M2.2: the Workbench also loads and saves "wavedrom": the Timing Diagram's source, kept with the circuit's own.
  const { load, save, destroy } = tool;
  return Object.assign(tool, {
    destroy() { life.dispose(); destroy?.call(tool); },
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
