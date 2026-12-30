// BDHOT1: on the Workbench's Block Diagram tab the top bar has every command the tool's own page has, and they act on the diagram.
// The host's bar is the real markup (index.js shell); the tool mounts as it does in its tab.
import { MODULES, legacy } from "../src/modules.js";
import { shell } from "../src/index.js";
import { toolbarShows } from "../src/tabs.js";
import { toolbarGroups } from "../../schematic-editor/src/toolbar.js";
import { arrangeTopRail } from "../../shared/src/editor/shell/top-rail.js";
import { railControlsHtml } from "../../shared/src/editor/shell/rail-controls.js";
import { mount as standalone } from "../../block-diagram/src/index.js";
import { page as dom } from "../../block-diagram/test/dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const cmds = (bar, shown = () => true) => [...bar.querySelectorAll("[data-cmd]")].filter(shown).map((b) => b.dataset.cmd);

async function tab(view = "blocks") {
  const p = dom(), root = p.root;
  root.innerHTML = shell(toolbarGroups());
  root.querySelector(".fe-toolbar").insertAdjacentHTML("afterend", railControlsHtml());
  arrangeTopRail(root);   // as the host's panes.js does
  root.dataset.workspace = view;
  const bar = root.querySelector(".fe-toolbar"), sec = root.querySelector('[data-sec="blocks"]');
  const modsec = root.ownerDocument.createElement("div"), element = root.ownerDocument.createElement("div");
  modsec.className = "fe-modsec"; modsec.dataset.mod = "blocks"; element.className = "fe-mod";
  sec.append(modsec); modsec.append(element);
  const show = (v) => { root.dataset.workspace = v; for (const g of bar.querySelectorAll("[data-tb]")) g.hidden = !toolbarShows(g.dataset.tb, v); };   // as the host's setView
  show(view);
  const hostRan = [];
  root.addEventListener("click", (e) => { if (!e.target.closest(".fe-modsec, .fe-mod-pane")) hostRan.push(e.target.closest("[data-cmd]")?.dataset.cmd); });   // the host's own rule (app.js)
  const tool = await MODULES.find((m) => m.key === "blocks").mount(element, { embedded: true, links: true, storage: undefined, pack: undefined });
  const seen = (b) => { for (let n = b; n && n !== bar; n = n.parentNode ?? n.parent) if (n.hidden) return false; return true; };
  return { bar, tool, show, seen, hostRan, element, shown: () => cmds(bar, seen) };
}

Deno.test("BDHOT1: the Block Diagram tab's top bar has every command of the tool's own page, once", async () => {
  const own = dom(); await standalone(own.root, {});
  const want = cmds(own.root.querySelector(".fe-toolbar"));
  const { shown } = await tab(), got = shown();
  const alias = (id) => (id === "exportWindow" ? "export" : id);   // the host's one Export button opens the tool's own window (moduleCommand)
  eq(want.filter((id) => !got.includes(alias(id))), [], "missing");
  eq(want.filter((id) => got.filter((x) => x === id).length > 1), [], "twice");
});
Deno.test("BDHOT1: the buttons act on the diagram, not on the Workbench's circuit, and show the tool's state", async () => {
  const { bar, seen, hostRan } = await tab();
  const b = [...bar.querySelectorAll('[data-cmd="connect"]')].find(seen);
  b.fire("click");
  eq(b.getAttribute("aria-pressed"), "true", "Connect is on");
  eq(hostRan, [], "the host ran nothing");
  b.fire("click"); eq(b.getAttribute("aria-pressed"), "false", "one click runs once");
});
Deno.test("BDHOT1: the other tabs keep their bar; closing the tool puts the host's bar back", async () => {
  const { bar, show, shown, tool } = await tab();
  show("figure");
  const figure = shown();
  assert(!figure.includes("connect") && !figure.includes("saveJson"), "none of the diagram's on Schematic");
  for (const id of ["select", "open", "new", "save"]) assert(figure.filter((x) => x === id).length === 1, `${id} on Schematic`);
  tool.destroy();
  assert(!cmds(bar).includes("connect"), "gone"); show("blocks");
  assert(shown().includes("open"), "the host's Open is back");
});
Deno.test("BDHOT1: a tool that finishes loading after its tab was left stays out of sight", async () => {
  const { shown } = await tab("figure");
  assert(!shown().includes("connect") && shown().includes("open"));
});
Deno.test("BDHOT1: every lent button hears its own click once, Open too, and the tool's keys while it has the focus", async () => {
  const { bar } = await tab();
  const lent = [...bar.querySelectorAll(".fe-mod-pane")].flatMap((g) => [...g.querySelectorAll("[data-cmd]")]);
  assert(lent.some((b) => b.dataset.cmd === "open"));
  eq(lent.filter((b) => b.listeners?.click?.length !== 1).map((b) => b.dataset.cmd), [], "clicks");
  const b = lent.find((x) => x.dataset.cmd === "connect"), key = (k, o = {}) => { let took = false; for (const f of b.listeners?.keydown ?? []) f({ key: k, target: b, preventDefault() { took = true; }, ...o }); return took; };
  b.fire("click"); eq(b.getAttribute("aria-pressed"), "true");
  key("Escape"); eq(b.getAttribute("aria-pressed"), "false", "Escape leaves Connect");
  assert(!key("s", { ctrlKey: true }) && !key(" "), "Ctrl+S is the host's, Space the button's");
});
Deno.test("BDHOT1: the host's Undo and Redo reach the diagram", async () => {
  const { tool } = await tab(), at = await legacy.blocks.mount();
  eq([at.canUndo(), at.canRedo()], [false, false]);
  const d = JSON.parse(tool.save("block-diagram")); d.blocks = [{ id: "b1", x: 0, y: 0, w: 120, h: 80, label: "A", shape: "box" }];
  tool.load("block-diagram", JSON.stringify(d));
  tool.command("new"); eq(at.canUndo(), true);
  at.undo(); eq([at.canUndo(), at.canRedo()], [false, true]);
  at.redo(); eq(at.canUndo(), true);
});
