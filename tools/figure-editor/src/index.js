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

import { lifetime } from "../../shared/src/editor/lifetime.js";
import * as schematic from "../../schematic-editor/src/index.js";
import * as timing from "../../timing/src/index.js";
import * as slide from "./slide.js";
import * as func from "./function.js";
import * as machine from "./machine.js";
import * as sv from "./systemverilog.js";
import * as simulator from "../../simulator/src/index.js";
import * as blocks from "../../block-diagram/src/index.js";
import * as ifdef from "../../interface-definition/src/index.js";
import * as fsmTool from "../../fsm-editor/src/index.js";
import { fsmCodec } from "./fsmcodec.js";
import { fsmPageUrl, openInFsm, STRINGS as FSM_STRINGS } from "./tofsm.js";
import { stash } from "../../shared/src/handoff.js";
import { FORMATS } from "./frame.js";
import { zipStore } from "./zip.js";
import { latexTable, parseTable } from "./latex-table.js";
import { fileSafe, reportTex, texEscape, truthTableTex } from "./report.js";
import { layoutPresets, numberPanel, sectionMenus } from "./menus.js";
import * as tabs from "./tabs.js";
import { MODULES } from "./modules.js";
import * as figures from "./figures.js";
import { requireFormat, shown } from "../../shared/src/tool.js";
import { leaving } from "../../shared/src/embed.js";
import { rovingIndex, SECTIONS, stepTab, TAB_ICONS } from "./tabs.js";
import { clampSearch, clampView, DOMAINS, domainForProject, embedSnippet, inheritKeys, kindOf, loadCircuitDomain, loadMode, modeFor, modeOptions, partsToDrop, placeholderFor, resolve, saveDomain, saveMode, storageFor, SYSTEM_INHERIT, switchOffer, switchOptions, tabsFor, viewFor } from "./domains.js";

/** The tabs that mount a tool (the full list a host without a domain shows). */
const REAL = SECTIONS.filter(([k]) => kindOf(k) === "real").map(([k]) => k);
import * as analyzer from "../../logic/analyze/src/index.js";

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
  interface: ifdef,   // SHELL1.11: Interface Definition on the Block Diagram's document (shared storage key, changes relayed)
  fsm: { ...fsmTool, codec: fsmCodec },   // SHELL1.11: the FSM Editor (saved in the project ZIP as fsm.json; the codec turns its file into fsm/0.1)
  timing,
  zip: { zipStore },
  latex: { latexTable, parseTable },
  report: { fileSafe, reportTex, texEscape, truthTableTex },
  figures,   // M2.2: the parts of a design as SVG, drawn from text (artifacts() calls it)
  tabs,   // WB2.1: the modules as tabs (which are on screen; old saved layouts)
  modules: MODULES,   // SHELL2.14: the tools with a tab of their own
};

/** One tab of the bar; the first is selected. */
const tabHtml = (key, title, i) => `<button type="button" role="tab" class="fe-tab" id="fe-tab-${key}" data-tab="${key}" data-cmd="view${key}" aria-controls="fe-sec-${key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><svg class="fe-icon fe-tab-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${TAB_ICONS[key] ?? ""}</svg>${title}</button>`;
/** The tab buttons for these keys, in order (EMB1.5: rebuilt when the mode changes). */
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
      <div class="fe-tabs" role="tablist" aria-label="Modules">${tabsHtml(tabKeys)}</div>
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
export function tabKeys(element, tool, life) {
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

/**
 * EMB1.5: the mode selector (Combinational, Sequential, Multi-module disabled "later") in the tab bar's end, and the offer to
 * switch to Sequential when the circuit stores state. `change(mode)` is called when the student picks one.
 */
function modeControl(element, domain, mode, change) {
  const end = element.querySelector(".fe-tabs-end");
  const options = modeOptions(domain);
  if (!end || !options.length) return null;
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const wrap = make("span", { className: "fe-modes" });
  const select = make("select", { className: "fe-mode" });
  select.setAttribute("aria-label", "Mode");
  select.append(...options.map((o) => make("option", { value: o.key, textContent: o.note ? `${o.label} (${o.note})` : o.label, disabled: o.disabled, selected: o.key === mode })));
  const offer = make("button", { type: "button", className: "fe-mode-offer", hidden: true, textContent: "Switch to Sequential" });
  select.addEventListener("change", () => change(select.value));
  offer.addEventListener("click", () => change("sequential"));
  wrap.append(select, offer);
  end.prepend(wrap);
  return { set(m) { select.value = m; }, offer(show) { offer.hidden = !show; } };
}

/**
 * WB3.7: the Circuits/Systems switch and, in Circuits, the Digital/Analog sub-selector, at the start of the tab bar's end.
 * Two radio groups with roving focus (Left, Right, Home, End move; Enter or Space picks, like the tabs). Under 600 px
 * styling collapses both into the one select. `go(domain)` is called when the student picks another domain.
 */
function domainControl(element, domain, store, go) {
  const end = element.querySelector(".fe-tabs-end");
  if (!end) return;
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const opts = switchOptions(domain, loadCircuitDomain(store));
  const group = (label, items, cls) => {
    const g = make("span", { className: `fe-domain-group ${cls}` });
    g.setAttribute("role", "radiogroup"); g.setAttribute("aria-label", label);
    items.forEach((o, i) => {
      const b = make("button", { type: "button", className: "fe-domain-opt", textContent: o.label });
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(o.selected)); b.tabIndex = o.selected || (i === 0 && !items.some((x) => x.selected)) ? 0 : -1;
      b.dataset.domain = o.domain;
      b.addEventListener("click", () => { if (!o.selected) go(o.domain); });
      g.append(b);
    });
    g.addEventListener("keydown", (e) => {
      const all = [...g.querySelectorAll("[role=radio]")], at = all.indexOf(document.activeElement);
      if (at < 0) return;
      const to = rovingIndex(all.length, at, e.key);
      if (to === null) return;
      e.preventDefault(); e.stopPropagation();
      all[to].focus();
    });
    return g;
  };
  const wrap = make("span", { className: "fe-domains" });
  wrap.append(group("Workbench kind", opts.switch, "fe-domain-switch"));
  if (opts.sub.length) wrap.append(group("Circuit domain", opts.sub, "fe-domain-sub"));
  const select = make("select", { className: "fe-domain-select" });   // shown instead of the groups on a narrow window
  select.setAttribute("aria-label", "Workbench");
  select.append(...[["digital", "Digital"], ["analog", "Analog"], ["system", "Systems"]].map(([value, label]) => make("option", { value, textContent: label, selected: value === domain })));
  select.addEventListener("change", () => { if (select.value !== domain) go(select.value); });
  wrap.append(select);
  end.prepend(wrap);
}

/**
 * EMB1.9: "Get embed code" in the tab bar's end: builds the iframe for the domain and mode in use, copies it and shows it.
 * Marked as leaving, so an embed does not show it. `current()` gives { domain, mode } at the moment of the click.
 */
function embedCode(element, current) {
  const end = element.querySelector(".fe-tabs-end");
  if (!end) return;
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const wrap = leaving(make("span", { className: "fe-embedcode" }));
  const button = make("button", { type: "button", className: "btn btn-sm fe-btn fe-embedcode-btn", textContent: "Get embed code" });
  const box = make("textarea", { className: "fe-embedcode-text", readOnly: true, hidden: true, rows: 4 });
  box.setAttribute("aria-label", "Embed code");
  const note = make("span", { className: "fe-embedcode-note", hidden: true });
  note.setAttribute("role", "status");
  button.addEventListener("click", async () => {
    const { domain, mode } = current();
    const page = new URL(location.href); page.search = ""; page.hash = "";
    box.value = embedSnippet(page.href, domain, mode);
    box.hidden = false; box.select();
    let copied = false;
    try { await navigator.clipboard.writeText(box.value); copied = true; } catch {}
    note.textContent = copied ? "Copied." : "Copy the text above.";
    note.hidden = false;
  });
  wrap.append(button, note, box);
  end.append(wrap);
}

/**
 * WB3d: "Open in FSM Editor" in the tab bar's end. The FSM tab (Digital, Sequential) receives the machine in place; a Workbench
 * with no FSM tab opens the FSM page with ?handoff. The circuit is read first: one that is not a state machine is refused here.
 */
function openInFsmButton(element, tool) {
  const end = element.querySelector(".fe-tabs-end");
  if (!end) return;
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const wrap = leaving(make("span", { className: "fe-openfsm" }));
  const button = make("button", { type: "button", className: "btn btn-sm fe-btn fe-openfsm-btn", textContent: FSM_STRINGS.open });
  const note = make("span", { className: "fe-openfsm-note" });
  note.setAttribute("role", "status");
  const say = (m, error) => { note.textContent = error ? m : ""; };
  button.addEventListener("click", () => {
    say("");
    let circuit = "";
    const sel = element.querySelector('.fe-tabs [data-tab="sv"][aria-selected="true"]') && element.querySelector(".fe-svsec textarea:not([readonly])");
    if (sel) circuit = { sv: sel.value };   // the SystemVerilog tab is on screen: its source is the one to hand over
    else try { circuit = tool.save("circuit"); } catch { /* said below */ }
    const here = !!element.querySelector('.fe-tabs [data-tab="fsm"]');
    openInFsm(circuit, {
      inPlace: here,
      load: (text) => tool.app.loadFsm(text),
      show: () => tool.command("viewfsm"),
      stash: (made) => { try { return stash(globalThis.localStorage, made); } catch { return false; } },
      go: () => location.assign(fsmPageUrl(location.href).href),
      say,
    }).catch((e) => say(e.message, true));
  });
  wrap.append(button, note);
  end.append(wrap);
}

export async function mount(element, options = {}) {
  const { domain, mode, ...rest } = options;
  const life = lifetime();   // what the shell registers outside its element; destroy() gives it back
  const embedded = String(options.storage ?? "").startsWith("embed/");
  const store = options.modeStorage ?? (() => { try { return globalThis.localStorage ?? null; } catch { return null; } })();   // SAVES1: a browser that refuses storage still mounts
  // The mode asked for, else the one kept with the circuit, else the domain's default (Combinational).
  let picked = resolve(domain, mode ?? loadMode(store, domain, embedded));   // null: the full Workbench, as before
  const keys = picked ? tabsFor(picked.domain, picked.mode) : REAL;
  // Every section's panel stays in the stack (the editor lists them all); only the tabs and the parts follow the domain.
  element.innerHTML = shell(await schematic.toolbarGroups(), keys);
  phoneMore(element);
  // The parts stay loaded for every mode of the domain, so a mode can change without a remount; the mode only filters tabs.
  const drop = picked ? partsToDrop(picked.domain, picked.mode ? "sequential" : undefined) : [];
  let funcSection = null;
  const here = () => picked?.mode ?? null;
  const lent = Object.fromEntries(Object.entries(parts).filter(([k]) => !drop.includes(k)));
  let simSection = null, machineSection = null;
  if (picked) lent.modules = MODULES.filter((m) => DOMAINS[picked.domain].tabs.includes(m.key));   // by domain: a mode only filters tabs
  if (picked?.mode) {   // the Function section and the figures follow the mode (EMB1.6)
    lent.func = { ...func, mount: async (el, host) => (funcSection = await func.mount(el, { ...host, mode: here })) };
    if (lent.machine) lent.machine = { ...machine, mount: async (el, host) => { const s = await machine.mount(el, { ...host, mode: here }); machineSection = s; return s; } };
    if (lent.sim) lent.sim = { ...simulator, mount: async (el, host) => (simSection = await simulator.mount(el, { ...host, mode: here })) };
    lent.figures = { ...figures, logicFigures: (o) => figures.logicFigures({ mode: here(), ...o }), figureParts: (o) => figures.figureParts({ mode: here(), ...o }), drawPart: (p, o) => figures.drawPart(p, { mode: here(), ...o }) };
  }
  if (picked && rest.view && typeof location !== "undefined") {   // the editor reads ?view= itself: a hidden tab is not opened from it
    const fixed = clampSearch(location.search, picked.domain, picked.mode);
    if (fixed !== location.search) history.replaceState(null, "", `${location.pathname}${fixed}${location.hash}`);
  }
  // No view asked: leave it to the editor, which restores the saved tab or pair; only a domain that does not open on the Schematic names its own first tab.
  const view = !picked ? rest.view : rest.view || viewFor(picked.domain) !== "figure" ? clampView(picked.domain, picked.mode, rest.view) : undefined;
  lent.placeholders = picked ? tabsFor(picked.domain, picked.mode).map(placeholderFor).filter(Boolean) : [];   // WB3.2: tabs with no tool; the editor draws their panels
  const prefix = rest.storage ?? storageFor(picked?.domain, false);   // WB3.6: a domain keeps its own circuit
  if (picked?.domain === "system" && !embedded) inheritKeys(store, "figure-editor/", prefix, SYSTEM_INHERIT);   // the diagram saved before the domains is still there
  async function goDomain(next) {
    saveDomain(store, next);   // the work is autosaved by the editor already; the next page opens in this domain
    try { tool.destroy(); } catch { /* the page is being replaced anyway */ }
    const q = new URLSearchParams(typeof location !== "undefined" ? location.search : "");
    q.set("domain", next); q.delete("mode"); q.delete("view");
    if (typeof history !== "undefined") history.replaceState(null, "", `${location.pathname}${q.size ? `?${q}` : ""}${location.hash}`);
    const again = await mount(element, { ...options, domain: next, mode: undefined, view: undefined, storage: undefined, open: undefined, openScenario: undefined });
    options.onRemount?.(again);
  }
  if (picked && !options.fixedDomain && !embedded && !rest.storage) {   // WB3.8: Open project reads the file first, then writes to the domain its contents point to
    lent.project = { domain: picked.domain, domainFor: domainForProject, prefixFor: (d) => storageFor(d, false), switchTo: goDomain };
  }
  const tool = await schematic.mount(element, { storage: prefix, timingStorage: "timing-diagram/", migrate: true, ...rest, ...(view ? { view } : {}), host: true, parts: lent });
  tabKeys(element, tool, life);
  sectionMenus(element, tool, life);
  layoutPresets(element, tool, life);
  numberPanel(element);
  const shownTab = () => element.querySelector('[data-tab][aria-selected="true"]')?.dataset.tab;
  if (picked) {   // a saved layout can still hold a tab this mode hides
    const ok = clampView(picked.domain, picked.mode, shownTab());
    if (ok !== shownTab()) tool.command(`view${ok}`);
  }
  let control = null, timer = 0;
  life.add(() => clearTimeout(timer));
  embedCode(element, () => ({ domain: picked?.domain, mode: picked?.mode }));
  if (!embedded && picked?.domain !== "system") openInFsmButton(element, tool);   // WB3d
  if (picked && !options.fixedDomain && !embedded) domainControl(element, picked.domain, store, goDomain);   // WB3.7: Circuits/Systems and Digital/Analog
  const verdict = () => {
    try { return analyzer.formats.read("circuit", tool.save("circuit")).state.verdict; } catch { return null; }
  };
  const judge = () => control?.offer(!!switchOffer(here(), verdict()));
  const setMode = (next) => {
    const r = resolve(picked.domain, next);
    if (!r?.mode || r.mode === picked.mode) { control?.set(picked.mode); return; }
    picked = r;
    saveMode(store, r.domain, embedded, r.mode);
    control?.set(r.mode);
    const list = element.querySelector(".fe-tabs"), at = clampView(r.domain, r.mode, shownTab());
    list.innerHTML = tabsHtml(tabsFor(r.domain, r.mode));
    tool.command(`view${at}`);   // selects it again, since the tabs were redrawn
    funcSection?.refresh();
    simSection?.pane.refresh();
    machineSection?.reload();
    judge();
  };
  if (picked?.mode) {
    control = modeControl(element, picked.domain, picked.mode, setMode);
    tool.on?.("change", () => { clearTimeout(timer); timer = setTimeout(judge, 200); });
    judge();
  }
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
