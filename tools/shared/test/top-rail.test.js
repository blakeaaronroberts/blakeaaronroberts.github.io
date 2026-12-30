// RAIL1: the top rail's group order, no 0x button, and the text items are the allowed set.
import { createShell } from "../src/editor/shell/index.js";
import { normalizeRail } from "../src/editor/shell/rail.js";
import { TOP_RIGHT, TOP_TEXT, TOP_ICONS, textItems } from "../src/editor/shell/top-rail.js";
import { fakeEnv, element } from "./shell-dom.js";
import { demoSpec } from "./form-config.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();

const ic = (id) => `<svg class="fe-icon"><path d="${id}"/></svg>`;
const b = (cmd, extra = "") => `<button type="button" class="btn" data-cmd="${cmd}" aria-label="${cmd}">${ic(cmd)}${extra}</button>`;
const spec = () => ({
  label: "Test", openable: true, panes: [], sections: [{ name: "figure", html: "" }], status: {}, inputs: `<input type="file" class="fe-file" hidden>`,
  groups: [
    { raw: `<div class="fe-name"><span class="fe-name-title">Untitled figure</span><span class="fe-save"><span class="fe-save-text">Not saved yet</span></span></div>` },
    { label: "Tool", html: b("select") + b("wire") }, { label: "Grid", html: b("gridhalf") },
    { label: "File", html: b("new") + b("importsv") },
    { label: "Cycles", role: "navigation", end: true, html: `<span class="fe-stepper">${b("frameprev")}<span class="fe-stepword">Cycle</span><span class="fe-stepno">1/8</span>${b("framenext")}</span>` },
    { label: "Help", html: b("help") },
    { label: "Open, save and export", html: b("openproject") + b("save") + b("export", "Export").replace('class="btn"', 'class="btn fe-export"') },
  ],
});
function mount() {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, spec(), { win: env.win, doc: env.doc });
  shell.mountPanes({ rail: normalizeRail(undefined), getView: () => "form", sheet: false, save: () => {} }).railShow();
  return { root, bar: shell.toolbar };
}

Deno.test("top rail: frame selector first, tools in the centre, the file group at the right in order", () => {
  const { bar } = mount();
  const kids = bar.children.map((c) => c.attrs["aria-label"] ?? c.className.split(" ")[0]);
  assert(kids[0] === "Workspace" && kids[1] === "Guide" && kids[2] === "Cycles", `wrench then frames, got ${kids}`);
  assert(kids.indexOf("fe-name") > 0 && kids.indexOf("fe-name") < kids.indexOf("Tool"), "title after the selector, before the tools");
  const last = bar.children.filter((c) => c.className.includes("fe-rail-ctl"))[0];
  assert(last && bar.children.indexOf(last) > bar.children.findIndex((c) => c.attrs["aria-label"] === "Help"), "file group right of the tools");
  eq(last.querySelectorAll("[data-cmd]").map((x) => x.dataset.cmd), TOP_RIGHT.filter((c) => !["saveProject", "saveJson", "exportpng", "exportsteps", "exportWindow"].includes(c)));
  assert(last.className.includes("fe-group-end"), "pushed right");
  eq(bar.querySelectorAll('[data-cmd="undo"]').length, 1, "one undo in the bar");
});

Deno.test("top rail: no 0x button anywhere in the toolbar", () => {
  const { bar } = mount();
  assert(!bar.querySelector("[data-numbers]") && !textItems(bar).some((e) => e.textContent.trim() === "0x"), "no 0x");
});

Deno.test("top rail: the text items are the allowed set", () => {
  const { bar } = mount();
  const classes = textItems(bar).map((e) => e.className.split(" ").find((c) => TOP_TEXT.includes(c)));
  assert(classes.every(Boolean), `unlisted text item: ${textItems(bar).map((e) => e.className + "=" + e.textContent)}`);
  eq(classes.length, 5, "title, save state, frame word, frame number, Export");
});

Deno.test("top rail: icons for the commands that had text", () => {
  for (const id of ["gridhalf", "gridfull", "openproject", "frameprev", "framenext"]) assert(TOP_ICONS[id], id);
});

Deno.test("top rail: the phone strip keeps Undo, Redo and Open", () => {
  const { root } = mount();
  eq(root.querySelector(".fe-strip").querySelectorAll("[data-cmd]").map((x) => x.dataset.cmd), ["undo", "redo", "open"]);
});
