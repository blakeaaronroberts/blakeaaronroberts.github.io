// The Workbench's own menus, laid over the editor without reaching into it: one ⋯ menu on the tab bar with the exports of
// the module in view (the same commands and buttons the Export menu uses; WB2.1: a tab held down offers its own), and
// Number systems as a side panel beside Help (the module through its index.js; it converts numbers, so it is a utility and
// not a section).
//
//   sectionMenus(element, tool)    after the editor has mounted
//   layoutPresets(element, tool)   the same: the Split menu, on the tab bar
//   embedPanel(element, life)      the same: W.embedGet and its panel
//   numberPanel(element)           the same; its button is in the shell's Help group

import { leaving } from "../../shared/src/embed.js";
import { embedSnippet } from "./domains.js";
import { figureRole } from "../../shared/src/roles.js";
import * as numberSystems from "../../logic/number-systems/src/index.js";
import { W, fill, MENU } from "./strings.js";

const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);

const PICTURES = [[MENU.svg, { picture: "svg" }], [MENU.png, { picture: "png" }], [MENU.cycles, { command: "navframes" }]];
const fn = (name, id) => [name, { command: "exportfunction", picture: id }];
/** What the tab bar's menu offers on each tab. */
export const SECTION_ITEMS = {
  figure: PICTURES,
  timing: PICTURES,
  sim: [[MENU.copyLog, { click: ".sim [data-sim=\"copy-log\"]" }], [MENU.saveLog, { click: ".sim [data-sim=\"save-log\"]" }], [MENU.copyReport, { click: ".sim [data-sim=\"copy-report\"]" }], [MENU.saveScenario, { click: ".sim [data-sim=\"save-scenario\"]" }]],
  function: [fn(MENU.tableMarkdown, "table-markdown"), fn(MENU.tableLatex, "table-latex"), fn(MENU.formsLatex, "forms-latex"),
    fn(MENU.tableCsv, "table-csv"), fn(MENU.formsVerilog, "forms-verilog"), fn(MENU.functionFile, "function-files")],
  sv: [[MENU.systemVerilog, { picture: "sv" }], [MENU.testbench, { picture: "tb" }]],
  slide: PICTURES,
};

/** Mount that menu on the tab bar. */
export function sectionMenus(element, tool, life) {
  const list = element.querySelector(".fe-tabs");
  if (!list) return;
  const tabOf = (section) => list.querySelector(`[data-tab="${section}"]`);
  const active = () => list.querySelector('[data-tab][aria-selected="true"]')?.dataset.tab ?? "figure";
  let open = null;
  const close = (focus = false) => {
    if (!open) return;
    open.menu.remove();
    if (focus) open.anchor.focus();
    open = null;
  };
  async function run(section, item) {
    if (item.click) { if (section === "sim") await tool.command("viewsim"); element.querySelector(item.click)?.click(); return; }
    // A picture is of the section in view, so that section comes first.
    if (item.picture !== "sv" && item.picture !== "tb") await tool.command(`view${section}`);
    else if (!tabOf(section)) return;
    await tool.command(item.command ?? "export", item.picture);
  }
  /** The export menu of one module, under `anchor` (the ⋯, or a tab held down). */
  function show(section, anchor) {
    const again = open?.anchor === anchor && open?.section === section;
    close();
    if (again || !SECTION_ITEMS[section]) return;
    const title = tabOf(section)?.textContent.trim() ?? section;
    const menu = make("div", { className: "fe-sec-menu" });
    menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", fill(W.exportMenu, { title }));
    for (const [name, item] of SECTION_ITEMS[section]) {
      const b = make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: name });
      b.setAttribute("role", "menuitem");
      b.addEventListener("click", () => { close(true); run(section, item); });
      menu.append(b);
    }
    element.querySelector(".fe").append(menu);
    const at = anchor.getBoundingClientRect(), box = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(4, Math.min(innerWidth - box.width - 4, at.left))}px`;
    menu.style.top = `${at.bottom + box.height > innerHeight ? Math.max(4, at.top - box.height) : at.bottom}px`;
    open = { anchor, section, menu };
    menu.querySelector("button").focus();
  }
  // BUG24: the ⋯ export button is gone; a tab held down still offers its exports.
  // a tab held down (a long press on a touch screen, or the context menu) offers that module's exports
  list.addEventListener("contextmenu", (e) => {
    const tab = e.target.closest("[data-tab]");
    if (!tab || !SECTION_ITEMS[tab.dataset.tab]) return;
    e.preventDefault();
    show(tab.dataset.tab, tab);
  });
  life.on(document, "pointerdown", (e) => { if (open && !open.menu.contains(e.target) && e.target !== open.anchor) close(); });
  element.addEventListener("keydown", (e) => {
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const items = [...open.menu.querySelectorAll("button")], at = items.indexOf(document.activeElement);
    e.preventDefault(); e.stopPropagation();
    items[(at + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus();
  }, true);
}

/** Split menu, "Layouts": the two modules each one shows side by side or stacked (first one in view). */
export const LAYOUT_PAIRS = [["figure", "timing"], ["figure", "function"], ["figure", "sim"], ["figure", "sv"], ["figure", "fsm"],
  ["fsm", "timing"], ["blocks", "interface"]];
/**
 * The Split menu, at the end of the tab bar before the ⋯ (WB2.2). It opens a menu: Side by side, Stacked (and Automatic,
 * by width), Close split, "Open beside" each other module, and the layouts (LAYOUT_PAIRS). The editor (.fe) says what is
 * shown: data-split ("side" or "stacked" while two modules are) and data-split-choice.
 */
export function layoutPresets(element, tool, life) {
  const end = element.querySelector(".fe-tabs-end"), editor = element.querySelector(".fe");
  if (!end) return;
  const group = make("span", { className: "fe-layouts" });
  group.setAttribute("role", "group"); group.setAttribute("aria-label", W.layout);
  const split = make("button", { type: "button", textContent: W.split });
  split.setAttribute("data-tip", W.splitView);
  split.dataset.splitMenu = ""; split.setAttribute("aria-haspopup", "menu"); split.setAttribute("aria-expanded", "false");
  group.append(split);
  end.prepend(group);

  let menu = null;
  const close = (focus = false) => { if (!menu) return; menu.remove(); menu = null; split.setAttribute("aria-expanded", "false"); if (focus) split.focus(); };
  const item = (parent, text, run, props = {}) => {
    const b = make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: text });
    b.setAttribute("role", props.role ?? "menuitem");
    if (props.checked !== undefined) b.setAttribute("aria-checked", String(props.checked));
    if (props.disabled) b.disabled = true;
    b.addEventListener("click", () => { close(true); run(); });
    parent.append(b);
  };
  const heading = (text) => { const h = make("div", { className: "fe-sec-menu-head label-mono", textContent: text }); h.setAttribute("role", "presentation"); menu.append(h); };
  split.addEventListener("click", () => {
    if (menu) { close(true); return; }
    const paired = Boolean(editor.dataset.split), choice = editor.dataset.splitChoice || "auto";
    const here = element.querySelector('[data-tab][aria-selected="true"]')?.dataset.tab;
    menu = make("div", { className: "fe-sec-menu" });
    menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", W.splitView);
    for (const [name, value] of [[MENU.automatic, "auto"], [MENU.sideBySide, "side"], [MENU.stacked, "stacked"]]) item(menu, name, () => tool.command("splitorient", value), { role: "menuitemradio", checked: choice === value });
    item(menu, MENU.closeSplit, () => tool.command("closesplit"), { disabled: !paired });
    heading(MENU.openBeside);
    for (const tab of element.querySelectorAll(".fe-tabs [data-tab]")) if (tab.dataset.tab !== here) item(menu, tab.textContent.trim(), () => tool.command("openbeside", tab.dataset.tab));
    heading(MENU.layouts);
    const title = (key) => element.querySelector(`.fe-tabs [data-tab="${key}"]`)?.textContent.trim();
    for (const [a, b] of LAYOUT_PAIRS) if (title(a) && title(b)) item(menu, `${title(a)} + ${title(b)}`, async () => { await tool.command(`view${a}`); await tool.command("openbeside", b); });
    editor.append(menu);
    const at = split.getBoundingClientRect(), box = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(4, Math.min(innerWidth - box.width - 4, at.left))}px`;
    menu.style.top = `${at.bottom + box.height > innerHeight ? Math.max(4, at.top - box.height) : at.bottom}px`;
    split.setAttribute("aria-expanded", "true");
    [...menu.querySelectorAll("button")].find((b) => !b.disabled)?.focus();
  });
  life.on(document, "pointerdown", (e) => { if (menu && !menu.contains(e.target) && e.target !== split) close(); });
  element.addEventListener("keydown", (e) => {
    if (!menu) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const items = [...menu.querySelectorAll("button")].filter((b) => !b.disabled), at = items.indexOf(document.activeElement);
    e.preventDefault(); e.stopPropagation();
    items[(at + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus();
  }, true);
}
/**
 * EMB1.9: W.embedGet in the tab bar's end: builds the iframe for this page and the tab in view, copies it and shows it
 * in a panel under the button (not in the 32px bar). Marked as leaving, so an embed does not show it.
 */
export function embedPanel(element, life) {
  const end = element.querySelector(".fe-tabs-end"), editor = element.querySelector(".fe");
  if (!end) return;
  const wrap = leaving(make("span", { className: "fe-embedcode" }));
  const button = make("button", { type: "button", className: "btn btn-sm fe-btn fe-embedcode-btn", textContent: W.embedGet });
  button.setAttribute("aria-expanded", "false");
  const pop = make("div", { className: "fe-embedcode-pop", hidden: true });
  pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", W.embedCode);
  const box = make("textarea", { className: "fe-embedcode-text", readOnly: true, rows: 5 });
  box.setAttribute("aria-label", W.embedCode);
  const note = make("p", { className: "fe-embedcode-note" });
  note.setAttribute("role", "status");
  pop.append(box, note);
  const close = (focus = false) => { pop.hidden = true; button.setAttribute("aria-expanded", "false"); if (focus) button.focus(); };
  button.addEventListener("click", async () => {
    if (!pop.hidden) { close(); return; }
    const page = new URL(location.href); page.search = ""; page.hash = "";
    box.value = embedSnippet(page.href, element.querySelector('[data-tab][aria-selected="true"]')?.dataset.tab, figureRole("ink"));
    note.textContent = "";
    pop.hidden = false; button.setAttribute("aria-expanded", "true");
    const at = button.getBoundingClientRect(), size = pop.getBoundingClientRect();
    pop.style.left = `${Math.max(4, Math.min(innerWidth - size.width - 4, at.right - size.width))}px`;
    pop.style.top = `${at.bottom}px`;
    box.select();
    let copied = false;
    try { await navigator.clipboard.writeText(box.value); copied = true; } catch {}
    note.textContent = copied ? MENU.copied : MENU.copyAbove;
  });
  wrap.append(button);
  end.append(wrap);
  editor.append(pop);
  life.on(document, "pointerdown", (e) => { if (!pop.hidden && !pop.contains(e.target) && e.target !== button) close(); });
  // The editor's single-key commands stay quiet while the panel has the keyboard.
  pop.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") close(true); });
}

/** Wire the button that opens Number Systems as a side panel. */
export function numberPanel(element) {
  const button = element.querySelector("[data-numbers]");
  if (!button) return;
  const panel = make("aside", { className: "fe-numbers", hidden: true });
  panel.setAttribute("aria-label", W.numberSystems);
  const head = make("div", { className: "fe-numbers-head" });
  const shut = make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: W.close });
  head.append(make("span", { className: "label-mono", textContent: W.numberSystems }), shut);
  const body = make("div", {});
  panel.append(head, body);
  element.querySelector(".fe").append(panel);
  let mounted = null;
  const show = async (yes) => {
    panel.hidden = !yes;
    button.setAttribute("aria-expanded", String(yes));
    if (!yes) { button.focus(); return; }
    mounted ??= numberSystems.mount(body).catch((e) => { mounted = null; body.textContent = fill(W.numberFail, { message: e.message }); });
    await mounted;
    panel.querySelector("input")?.focus();
  };
  button.addEventListener("click", () => show(panel.hidden));
  shut.addEventListener("click", () => show(false));
  // The editor's single-key commands stay quiet while the panel has the keyboard.
  panel.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") show(false); });
}
