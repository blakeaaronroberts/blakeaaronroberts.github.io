// The Workbench's own menus, laid over the editor without reaching into it: a ⋯ menu on each section bar with that
// section's exports (the same commands and buttons the Export menu uses), and Number systems as a side panel beside Help
// (the module through its index.js; it converts numbers, so it is a utility and not a section).
//
//   sectionMenus(element, tool)    after the editor has mounted
//   layoutPresets(element, tool)   the same: Draw (Schematic, Timing) and Analyze (Schematic, Function), on the first bar
//   numberPanel(element)           the same; its button is in the shell's Help group

import * as numberSystems from "../../logic/number-systems/src/index.js";

const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);

const PICTURES = [["SVG", { picture: "svg" }], ["PNG", { picture: "png" }], ["Frames", { command: "navframes" }]];
const fn = (name, id) => [name, { click: `[data-export-function="${id}"]` }];
export const SECTION_ITEMS = {
  figure: PICTURES,
  timing: PICTURES,
  sim: [["Copy log", { click: ".sim [data-sim=\"copy-log\"]" }], ["Save log", { click: ".sim [data-sim=\"save-log\"]" }], ["Copy report", { click: ".sim [data-sim=\"copy-report\"]" }], ["Save scenario", { click: ".sim [data-sim=\"save-scenario\"]" }]],
  function: [fn("Markdown table", "table-markdown"), fn("LaTeX table", "table-latex"), fn("LaTeX equations", "forms-latex"),
    fn("CSV table", "table-csv"), fn("Verilog assign", "forms-verilog"), fn("Function file", "function-files")],
  sv: [["SystemVerilog", { picture: "sv" }], ["Testbench", { picture: "tb" }]],
  slide: PICTURES,
};

export function sectionMenus(element, tool) {
  const stack = element.querySelector(".fe-stack");
  let open = null;
  const close = (focus = false) => {
    if (!open) return;
    open.menu.remove(); open.button.setAttribute("aria-expanded", "false");
    if (focus) open.button.focus();
    open = null;
  };
  async function run(section, item) {
    if (item.click) { if (section === "sim") await tool.command("viewsim"); element.querySelector(item.click)?.click(); return; }
    // A picture is of the section in view, so that section comes first.
    const bar = stack.querySelector(`[data-sec-bar="${section}"]`);
    if (item.picture !== "sv" && item.picture !== "tb") await tool.command(`view${section}`);
    else if (!bar) return;
    await tool.command(item.command ?? "export", item.picture);
  }
  Object.keys(SECTION_ITEMS).forEach((section, i) => {
    const bar = stack.querySelector(`[data-sec-bar="${section}"]`);
    if (!bar) return;
    const title = bar.textContent.trim();
    const button = make("button", { type: "button", className: "fe-sec-more", textContent: "⋯", title: `${title}: export` });
    button.dataset.secMore = section;
    button.style.gridRow = `${i * 3 + 1} / ${i * 3 + 2}`;   // each section is a bar, its body and a resizer
    button.setAttribute("aria-label", `${title}: export`);
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      const again = open?.button === button;
      close();
      if (again) return;
      const menu = make("div", { className: "fe-sec-menu" });
      menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", `${title}: export`);
      for (const [name, item] of SECTION_ITEMS[section]) {
        const b = make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: name });
        b.setAttribute("role", "menuitem");
        b.addEventListener("click", () => { close(true); run(section, item); });
        menu.append(b);
      }
      element.querySelector(".fe").append(menu);
      const at = button.getBoundingClientRect(), box = menu.getBoundingClientRect();
      menu.style.left = `${Math.max(4, at.right - box.width)}px`;
      menu.style.top = `${at.bottom + box.height > innerHeight ? Math.max(4, at.top - box.height) : at.bottom}px`;
      button.setAttribute("aria-expanded", "true");
      open = { button, menu };
      menu.querySelector("button").focus();
    });
    bar.after(button);
  });
  document.addEventListener("pointerdown", (e) => { if (open && !open.menu.contains(e.target) && e.target !== open.button) close(); });
  element.addEventListener("keydown", (e) => {
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const items = [...open.menu.querySelectorAll("button")], at = items.indexOf(document.activeElement);
    e.preventDefault(); e.stopPropagation();
    items[(at + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus();
  }, true);
}

const LAYOUTS = [["Draw", "layoutdraw", "Schematic Editor and Timing Diagram"], ["Analyze", "layoutanalyze", "Schematic Editor and Function"]];
export function layoutPresets(element, tool) {
  const bar = element.querySelector('.fe-stack [data-sec-bar="figure"]');
  if (!bar) return;
  const group = make("span", { className: "fe-layouts" });
  group.setAttribute("role", "group"); group.setAttribute("aria-label", "Layout");
  for (const [name, command, title] of LAYOUTS) {
    const b = make("button", { type: "button", textContent: name, title });
    b.dataset.layoutPreset = command;
    b.addEventListener("click", () => tool.command(command));
    group.append(b);
  }
  bar.after(group);
}

export function numberPanel(element) {
  const button = element.querySelector("[data-numbers]");
  if (!button) return;
  const panel = make("aside", { className: "fe-numbers", hidden: true });
  panel.setAttribute("aria-label", "Number systems");
  const head = make("div", { className: "fe-numbers-head" });
  const shut = make("button", { type: "button", className: "btn btn-sm fe-btn", textContent: "Close" });
  head.append(make("span", { className: "label-mono", textContent: "Number systems" }), shut);
  const body = make("div", {});
  panel.append(head, body);
  element.querySelector(".fe").append(panel);
  let mounted = null;
  const show = async (yes) => {
    panel.hidden = !yes;
    button.setAttribute("aria-expanded", String(yes));
    if (!yes) { button.focus(); return; }
    mounted ??= numberSystems.mount(body).catch((e) => { mounted = null; body.textContent = `Could not open Number systems: ${e.message}`; });
    await mounted;
    panel.querySelector("input")?.focus();
  };
  button.addEventListener("click", () => show(panel.hidden));
  shut.addEventListener("click", () => show(false));
  // The editor's single-key commands stay quiet while the panel has the keyboard.
  panel.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") show(false); });
}
