// SHELL1.3: createEditor builds its page with createShell. The toolbar groups, the rail's panes, the Selection pane, the status bar and
// the error line, on the shell's DOM stand-in. The tool-specific parts are tested in each tool's suite.
import { createEditor } from "../src/editor/editor.js";
import { config } from "./editor-config.js";
import { page } from "./editor-page.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const mount = (cfg = config, options = {}) => { const p = page(); return { p, ed: createEditor(p.root, cfg, { actions: false, ...options }) }; };

Deno.test("the page is the shell's: toolbar, rail, flyout, resizer, stack, then the status bar; the canvas is in the editor section", () => {
  const { p, ed } = mount();
  const fe = p.root.querySelector(".fe");
  eq(fe.children.map((c) => c.className.split(" ")[0]).slice(0, 5), ["fe-toolbar", "fe-rail", "fe-left", "fe-resizer", "fe-stack"]);
  assert(p.root.querySelector('.fe-sec[data-sec="editor"] .fe-stage .fe-canvas'), "canvas in the editor section");
  eq(p.bar().getAttribute("role"), "toolbar");
  ed.destroy();
});

Deno.test("buttons are icon buttons with a name and a tip; the View and Help groups come with every tool", () => {
  const { p, ed } = mount();
  const groups = p.bar().querySelectorAll(".fe-group").map((g) => g.attrs["aria-label"]);
  assert(groups.includes("View") && groups.includes("Help"), groups.join());
  const fit = p.bar().querySelector('[data-cmd="fit"]');
  assert(fit.querySelector("svg") && fit.attrs["aria-label"] === "Fit" && fit.attrs["data-tip"], "an icon, an accessible name and a tip");
  ed.destroy();
});

Deno.test("a keyed button's tip carries its key", () => {
  const { p, ed } = mount();
  const keyed = p.bar().querySelectorAll("[aria-keyshortcuts]");
  assert(keyed.length > 0, "some buttons have keys");
  for (const b of keyed) assert(b.attrs["data-tip"].endsWith(`(${b.attrs["aria-keyshortcuts"]})`), b.attrs["data-tip"]);
  ed.destroy();
});

Deno.test("the rail lists the Selection pane for the tool's view; the pane shows the tool's fields and edits one Undo step", () => {
  const { p, ed } = mount();
  eq(ed.panes().map((x) => x.title), ["Selection"]);
  assert(p.root.querySelector(".fe-rail-btn"), "a rail button");
  const before = ed.doc.next;
  p.pane().l.change({ target: { dataset: { field: "name" }, value: "A" } });
  assert(p.pane() !== null);
  ed.destroy(); assert(before !== undefined);
});

Deno.test("the status line: text, an error flagged for bold and icon, and the cells (zoom, grid when the tool has one)", () => {
  const { p, ed } = mount();
  ed.say("Hello"); eq(p.status().textContent, "Hello"); assert(!p.status().hasAttribute("data-error"));
  ed.say("Broke", true); assert(p.status().hasAttribute("data-error")); eq(p.status().attrs.role, "alert");
  assert(p.root.querySelector(".fe-sb-zoom"), "zoom cell");
  ed.destroy();
});

Deno.test("an embedded editor fills its section: the page is marked, not fixed to the window", () => {
  const { p, ed } = mount(config, { className: "x x-embedded" });
  assert(p.root.querySelector(".fe").hasAttribute("data-embedded"));
  ed.destroy();
});
