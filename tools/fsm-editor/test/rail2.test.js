// RAIL2: the FSM's selects are menus in the top rail, with the same data-field names; the side pane has no select left.
import { config } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("RAIL2: Type, Reset state and Encoding are rail menus; the side pane holds no ui-select", () => {
  const p = page();
  const ed = createEditor(p.root, config, { actions: false, className: "fsm", storage: undefined });
  const bar = p.root.querySelector(".fe-rail-menus");
  assert(bar, "a menu group is in the rail");
  const names = bar.querySelectorAll("[data-field]").map((e) => e.dataset.field);
  for (const n of ["kind", "reset", "encoding"]) assert(names.includes(n), `rail menu ${n}`);
  assert(!p.root.querySelector(".fe-props-body").innerHTML.includes("data-ui-select"), "no select in the side pane");
  assert(ed.doc.machine.kind, "doc intact");
});

Deno.test("RAIL2: a rail menu change edits the machine like the old pane select", () => {
  const p = page();
  const ed = createEditor(p.root, config, { actions: false, className: "fsm", storage: undefined });
  const kind = p.root.querySelector(".fe-rail-menus").querySelectorAll("[data-field]").find((e) => e.dataset.field === "kind");
  kind.value = "mealy";
  kind.fire("change", { target: kind });
  assert(ed.doc.machine.kind === "mealy", `got ${ed.doc.machine.kind}`);
});
