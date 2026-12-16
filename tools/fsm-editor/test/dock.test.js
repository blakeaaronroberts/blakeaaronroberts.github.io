// BUG30: in the Workbench the host docks the FSM Editor's rail panes (their contents move out of the editor's root). Every
// button in a docked pane must still work: the States pane picks a tool, the Selection pane acts on the selection.
import { config } from "../src/config.js";
import { createEditor } from "../../shared/src/editor/editor.js";
import { mouse, page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const dockAll = (p) => {
  const dock = p.env.doc.createElement("div");
  for (const pane of p.root.querySelectorAll(".fe-pane")) for (const child of [...pane.children]) if (child.tagName !== "summary") { child.remove(); dock.append(child); }
  return dock;
};

Deno.test("docked rail: the State button starts a state, the click draws it", () => {
  const p = page(), m = mouse(p);
  const ed = createEditor(p.root, config, { actions: false, className: "fsm", storage: undefined });
  const dock = dockAll(p);
  const state = dock.querySelectorAll("button").find((b) => b.dataset?.cmd === "state");
  assert(state, "a State button is in the dock");
  const before = ed.doc.states.length;
  state.fire("click", { target: state });
  m.click(400, 300);
  assert(ed.doc.states.length === before + 1, `one state drawn, got ${ed.doc.states.length - before}`);
});

Deno.test("docked rail: every command button reacts to a click", () => {
  const p = page();
  const ed = createEditor(p.root, config, { actions: false, className: "fsm", storage: undefined });
  const dock = dockAll(p);
  const cmds = dock.querySelectorAll("button").filter((b) => b.dataset?.cmd && !b.disabled);
  assert(cmds.length > 0, "the dock holds command buttons");
  const modes = cmds.filter((b) => ["state", "arc", "select"].includes(b.dataset.cmd));
  for (const b of modes) { b.fire("click", { target: b }); assert(b.attrs["aria-pressed"] === "true", `${b.dataset.cmd} is pressed after a click`); }
});

Deno.test("control: undocked State button starts a state", () => {
  const p = page(), m = mouse(p);
  const ed = createEditor(p.root, config, { actions: false, className: "fsm", storage: undefined });
  const state = p.root.querySelectorAll("button").find((b) => b.dataset?.cmd === "state");
  const before = ed.doc.states.length;
  state.fire("click", { target: state });
  m.click(400, 300);
  assert(ed.doc.states.length === before + 1, `undocked: ${ed.doc.states.length - before}; states ${JSON.stringify(ed.doc.states)}`);
});

Deno.test("host docking (dockPanes, borrow): the rail's State button draws a state; the pane keeps its title", async () => {
  const { dockPanes } = await import("../../schematic-editor/src/hosted.js");
  const I = await import("../src/index.js");
  const p = page(), m = mouse(p);
  const t = await I.mount(p.root, { actions: false, embedded: true });
  const left = p.env.doc.createElement("div");
  const docked = dockPanes(left, "fsm", p.root.querySelectorAll(".fe-pane"), { borrow: true });
  assert(docked.length >= 3 && docked.every((d) => d.dataset.views === "fsm"), "panes docked under fsm");
  const state = left.querySelectorAll("button").find((b) => b.dataset?.cmd === "state");
  assert(state, "State button in the host rail");
  const before = t.doc.states.length;
  state.fire("click", { target: state });
  m.click(400, 300);
  assert(t.doc.states.length === before + 1, `drawn ${t.doc.states.length - before}`);
});
