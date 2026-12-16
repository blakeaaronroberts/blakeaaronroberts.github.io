// BUG27: in the Workbench the host docks the editor's panes (their contents move out of the editor's root). The palette
// must still work: pick Square in the docked pane, click the canvas, a box is drawn.
import { config } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { mouse, page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("a palette button in a docked pane still starts a box", () => {
  const p = page(), m = mouse(p);
  const ed = createEditor(p.root, config, { actions: false, className: "bd", storage: undefined });
  const dock = p.env.doc.createElement("div");   // the host's rail
  const panes = p.root.querySelectorAll(".fe-pane");
  assert(panes.length > 0, "the editor has panes");
  for (const pane of panes) for (const child of [...pane.children]) if (child.tagName !== "summary") { child.remove(); dock.append(child); }
  const square = dock.querySelectorAll("button").find((b) => /square/i.test(b.textContent) || /square/i.test(b.attrs?.["aria-label"] ?? "") || b.dataset?.cmd === "square");
  assert(square, "a Square button is in the dock");
  square.fire("click", { target: square });
  m.click(100, 100);
  assert(ed.doc.blocks.length === 1, `one box drawn, got ${ed.doc.blocks.length}`);
});

Deno.test("the interface set key follows the host prefix; a hash names a block", async () => {
  const { interfacesKeyFor } = await import("../src/links.js");
  assert(interfacesKeyFor("block-diagram/") === "interface-definition/interfaces", "alone");
  assert(interfacesKeyFor("figure-editor/block-diagram/") === "figure-editor/interface-definition/interfaces", "workbench");
  const { toolHref } = await import("../../shared/src/design/nav.js");
  assert(toolHref("diagram", "b1", { workbench: true }) === "../workbench/?view=blocks#b1", "href");
});
