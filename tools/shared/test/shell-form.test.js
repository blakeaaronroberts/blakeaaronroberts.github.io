// SHELL2.8: viewport "custom" (no camera, no zoom cell) and the form-tool chrome, on the shell's DOM stand-in.
import { createShell } from "../src/editor/shell/index.js";
import { normalizeRail } from "../src/editor/shell/rail.js";
import { setWarnings } from "../src/editor/shell/form.js";
import { targetList } from "../src/editor/shell/export-helpers.js";
import { fakeEnv, element } from "./shell-dom.js";
import { demoSpec } from "./form-config.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);

globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame ??= (f) => f();

function mount(extra, opts = {}) {
  const env = fakeEnv(), root = element("div", env.doc);
  const shell = createShell(root, demoSpec(extra), { win: env.win, doc: env.doc, ...opts });
  const rail = normalizeRail(undefined);
  const ctl = shell.mountPanes({ rail, getView: () => "form", sheet: false, save: () => {} });
  ctl.railShow();
  return { root, shell, ctl, rail };
}

Deno.test("form shell: the toolbar is Export and Keys; Undo, Redo and Open are the rail's (SHELL3)", () => {
  const { shell } = mount();
  eq(shell.toolbar.querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd), ["help", "undo", "redo", "open", "exportWindow"]);
  eq(shell.toolbar.querySelectorAll(".fe-group").map((g) => g.getAttribute("aria-label")), ["Help", "Open, save and export"]);
});

Deno.test("form shell: exportable false leaves out Export", () => {
  eq(mount({ exportable: false }).shell.toolbar.querySelectorAll("[data-cmd]").map((b) => b.dataset.cmd), ["help", "undo", "redo", "open"]);
});

Deno.test("form shell: openable turns the rail's Open on", () => {
  const { root } = mount({ openable: true });
  eq(root.querySelectorAll(".fe-rail-ctl [data-cmd]").map((b) => b.disabled), [true, true, false, false]);
});

Deno.test("export targets: figures can be left out (Data only)", () => {
  eq(targetList({ data: true, figures: false, hardware: false }).map((t) => t.id), ["data"]);
  eq(targetList({ hardware: false }).map((t) => t.id), ["figures"]);
});

Deno.test("viewport custom: the tool's own DOM, no drawing, no zoom cell even if asked for", () => {
  const { root, shell } = mount({ cells: [{ cls: "fe-sb-zoom", text: "100%" }, { cls: "demo-count", text: "1 row" }] });
  eq(shell.el.getAttribute("data-viewport"), "custom");
  assert(root.querySelector('.fe-sec[data-sec="form"] .demo-main'), "the tool's DOM");
  assert(!root.querySelector(".fe-canvas") && !root.querySelector(".fe-sb-zoom"), "no canvas, no zoom cell");
  assert(root.querySelector(".fe-sbar-right .demo-count"), "other cells stay");
});

Deno.test("form shell: Inputs and Results panes on the rail, Inputs open first", () => {
  const { root, rail } = mount();
  eq(root.querySelectorAll(".fe-rail [data-pane]").map((b) => b.dataset.pane), ["inputs", "results"]);
  eq(rail.open.form, ["inputs"]);
  assert(root.querySelector(".fe-inputs-pane .demo-bits") && root.querySelector(".fe-results-pane .demo-result"), "content");
});

Deno.test("form shell: warnings are listed in the Results pane as text", () => {
  const { root } = mount();
  const list = root.querySelector(".fe-results-pane .fe-form-warnings");
  assert(list.hidden, "hidden while empty");
  setWarnings(root, ["a <b> problem", "second"]);
  assert(!list.hidden);
  eq(list.querySelectorAll("li").map((li) => li.textContent), ["a <b> problem", "second"]);
  setWarnings(root, []);
  assert(list.hidden);
});

Deno.test("row 16 data-fit on a form shell: the width class follows the editor's box", () => {
  const { shell, ctl } = mount();
  for (const [w, fit] of [[500, "narrow"], [800, "compact"], [1000, "medium"], [1400, "wide"]]) { shell.el.clientWidth = w; ctl.railSync(); eq(shell.el.dataset.fit, fit, `${w}`); }
});

Deno.test("form shell: an embed cuts links in the tool's own DOM", () => {
  const { root } = mount({ main: `<a href="https://example.org/">out</a>` }, { embed: true });
  assert(!root.querySelector("a").getAttribute("href"), "link cut");
});
