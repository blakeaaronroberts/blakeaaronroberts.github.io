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

// RAIL2b: the rail menus are styled like the rail and hidden on the phone strip.
const shellCss = async () => (await Deno.readTextFile(new URL("../../shared/editor-shell.css", import.meta.url))).replace(/\/\*[\s\S]*?\*\//g, "");

Deno.test("RAIL2b: .fe-rail-menus rule uses role tokens, no border, no wrap, rail height", async () => {
  const css = await shellCss();
  const rules = [...css.matchAll(/([^{}]*\.fe-rail-menus[^{}]*)\{([^}]*)\}/g)].filter((m) => !m[1].includes("@media"));
  assert(rules.length, "a .fe-rail-menus rule exists");
  const body = rules.map((m) => m[2]).join(";");
  assert(!/#[0-9a-fA-F]{3,8}\b/.test(body), "no literal colour");
  assert(/border:\s*0/.test(body), "no border");
  assert(/flex-wrap:\s*nowrap/.test(body), "no wrap");
  assert(/--ui-r-(sm|md|lg)/.test(body), "radius token");
  assert(/var\(--role-/.test(body), "role token");
  assert(/height:\s*var\(--ui-h\b/.test(body), "rail-icon height");
});

Deno.test("RAIL2b: the phone strip media rule hides .fe-rail-menus", async () => {
  const css = await shellCss();
  const m = css.match(/@media \(max-width: 600px\) \{([\s\S]*?)\n\}/);
  assert(m && /\.fe-rail-menus\s*\{\s*display:\s*none/.test(m[1]), "menus hidden under 600 px");
});
