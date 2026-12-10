// The tool wrapper: meta, load and save "fsm", the refusals, and change events in the suite's format.
import * as I from "../src/index.js";
import { page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const detector = () => Deno.readTextFile(new URL("../../shared/src/logic/model/examples/fsm/detector_1011.json", import.meta.url));

Deno.test("meta: the tool reads and writes fsm, says what it cannot show", () => {
  eq([I.meta.id, I.meta.interface, I.meta.reads, I.meta.writes], ["fsm-editor", 1, ["fsm"], ["fsm"]]);
  eq(I.meta.cannotShow, ["not-a-state-machine"]);
});

Deno.test("load and save fsm: the machine comes back unchanged; the wrong format is refused", async () => {
  const t = await I.mount(page().root, { actions: false }), text = await detector();
  const r = t.load("fsm", text);
  assert(!r?.cannotShow, "loaded");
  eq(JSON.parse(t.save("fsm")), JSON.parse(text));
  for (const f of ["circuit", "fsm-diagram"]) { try { t.load(f, text); } catch { continue; } throw new Error(`took ${f}`); }
  try { t.save("circuit"); } catch { return; }
  throw new Error("saved circuit");
});

Deno.test("a file that is not a state machine is cannot-show, and the tool keeps what it had", async () => {
  const t = await I.mount(page().root, { actions: false }), text = await detector();
  t.load("fsm", text);
  const r = t.load("fsm", "not json");
  assert(JSON.stringify(r).includes("not-a-state-machine"), JSON.stringify(r));
  eq(JSON.parse(t.save("fsm")), JSON.parse(text), "unchanged");
});

Deno.test("change events: in format fsm, none for a load or a move, one for an edit", async () => {
  const t = await I.mount(page().root, { actions: false }), seen = [];
  t.on("change", (e) => seen.push(e));
  t.load("fsm", await detector());
  eq(seen.length, 0, "no event for a load");
  const s0 = t.doc.states[0];
  t.commit({ ...t.doc, states: t.doc.states.map((s, i) => (i ? s : { ...s, x: s.x + 20 })) }, "moved");
  eq(seen.length, 0, "no event for a move");
  t.commit({ ...t.doc, machine: { ...t.doc.machine, title: "Renamed" } }, "renamed");
  eq(seen.length, 1); eq(seen[0].format, "fsm");
  assert(JSON.parse(seen[0].text ?? seen[0].data ?? t.save("fsm")).title === "Renamed");
  assert(s0);
});

Deno.test("commands: the list, new clears to one state, an unknown one is refused", async () => {
  const t = await I.mount(page().root, { actions: false });
  eq(t.commands(), ["new", "export", "exportPng", "undo", "redo"]);
  t.load("fsm", await detector()); t.command("new"); eq(t.doc.states.length, 1);
  try { t.command("nope"); } catch { return; }
  throw new Error("took nope");
});
