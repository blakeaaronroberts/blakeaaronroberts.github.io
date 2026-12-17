// BUG44: one mount makes one editor: one shell, one canvas, one Export pane with one set of output actions.
import { config } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("BUG44: a mount makes one shell, one canvas, one output group", () => {
  const p = page();
  createEditor(p.root, config, { className: "bd", storage: undefined });
  const n = (sel) => p.root.querySelectorAll(sel).length;
  assert(n(".fe") === 1, `.fe ${n(".fe")}`);
  assert(n(".fe-canvas") === 1, `.fe-canvas ${n(".fe-canvas")}`);
  assert(n(".fe-export-pane") === 1, `.fe-export-pane ${n(".fe-export-pane")}`);
  assert(n(".fe-output-actions") === 1, `.fe-output-actions ${n(".fe-output-actions")}`);
});

Deno.test("BUG44: the tool's mount (standalone and docked) makes one of each", async () => {
  const { mount } = await import("../src/index.js");
  for (const options of [{}, { embedded: true, chrome: true }]) {
    const p = page();
    await mount(p.root, options);
    const n = (sel) => p.root.querySelectorAll(sel).length;
    const text = [...p.root.querySelectorAll("[data-cmd]")].map((b) => b.dataset.cmd).join(",");
    assert(n(".fe") === 1, `${JSON.stringify(options)} .fe ${n(".fe")}`);
    assert(n(".fe-output-actions") === 1, `${JSON.stringify(options)} actions ${n(".fe-output-actions")} cmds ${text}`);
    assert(n(".fe-canvas") === 1, `${JSON.stringify(options)} canvas ${n(".fe-canvas")}`);
  }
});

Deno.test("BUG44: each block is drawn once on the canvas and once in the SVG output", async () => {
  const { sample } = await import("./sample.js");
  const { diagramSvg } = await import("../src/draw.js");
  const { serialize } = await import("../src/doc.js");
  const s = sample();
  const count = (text) => (text.match(/class="bd-block"/g) ?? []).length;
  assert(count(diagramSvg(s.doc)) === 3, `svg ${count(diagramSvg(s.doc))}`);
  const p = page(), ed = createEditor(p.root, config, { actions: false });
  ed.load("block-diagram", serialize(s.doc));
  const live = p.root.querySelector(".fe-content").innerHTML;
  assert(count(live) === 3, `canvas ${count(live)}`);
});
