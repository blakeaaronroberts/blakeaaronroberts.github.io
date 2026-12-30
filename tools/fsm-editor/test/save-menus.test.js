// The top-bar menus set the machine whatever is selected (a state just placed is), and the autosave keeps it over a reload.
import { config } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { mouse, page } from "./dom.js";

const eq = (a, b, m) => { if (a !== b) throw new Error(`${m}: got ${a}, want ${b}`); };
const MENUS = [["kind", "mealy", (m) => m.kind], ["reset", "S1", (m) => m.reset], ["encoding", "one_hot", (m) => m.encoding?.type]];

/** An editor on a kept storage; `reopen()` is a reload. */
function withStorage(fn) {
  const kept = new Map(), real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) }, configurable: true });
  const open = () => { const p = page(); return { p, ed: createEditor(p.root, config, { actions: false, className: "fsm", storage: "t/" }) }; };
  try { fn(open); } finally { if (real) Object.defineProperty(globalThis, "localStorage", real); else delete globalThis.localStorage; }
}
const choose = (p, name, value) => { const el = p.root.querySelector(".fe-rail-menus").querySelectorAll("[data-field]").find((e) => e.dataset.field === name); el.value = value; el.fire("change", { target: el }); };

for (const selected of ["state", "arc", "nothing"]) {
  Deno.test(`Type, Reset state and Encoding are kept over a reload with ${selected} selected`, () => withStorage((open) => {
    const { p, ed } = open();
    if (ed.doc.states.length < 2) { p.press("State"); mouse(p).click(200, 0); }
    eq(ed.doc.states.length >= 2, true, "a state is placed");
    if (selected === "arc") { p.press("Arc"); const [a, b] = ed.doc.states; mouse(p).drag([a.x, a.y], [b.x, b.y]); }
    if (selected === "nothing") ed.select({ state: [], arc: [] });
    else eq(ed.selection[selected].length, 1, `${selected} selected`);
    for (const [name, value, read] of MENUS) { choose(p, name, value); eq(read(ed.doc.machine), value, `${name} in the document`); }
    ed.destroy();
    const again = open().ed;
    for (const [name, value, read] of MENUS) eq(read(again.doc.machine), value, `${name} after a reload`);
    again.destroy();
  }));
}
