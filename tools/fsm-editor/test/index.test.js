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

Deno.test("a page can show a machine from index.js alone: the side file's corners are kept and every arc's label has its output", async () => {
  const file = (n) => Deno.readTextFile(new URL(`../../logic/adder-flagship/examples/${n}`, import.meta.url));
  const doc = I.readAny(await file("serial-adder.fsm.json"), await file("serial-adder.fsm-layout.json"));
  eq(doc.arcs.filter((a) => a.via).map((a) => a.id), ["a2", "a6"], "arcs with corners");
  eq(typeof I.typesetAll, "function", "typesetAll");
  const need = I.typesetNeeded(doc), out = need.filter((t) => t.includes("\\,/\\,"));
  eq(out.map((t) => t.match(/\\mathrm\{(\d)\}$/)?.[1]).sort(), ["0", "0", "0", "1", "1", "1"], "S on each of the six labels");
  // Stand-in glyphs that carry their TeX: the drawing uses the typeset label, not the plain condition.
  const cache = new Map(need.map((t) => [t, { ok: true, nodes: [{ tag: "path", attrs: [["data-tex", t]], children: [] }], width: 2, height: 0.7, depth: 0, left: 0 }]));
  const svg = I.diagramSvg(doc, { typeset: cache });
  for (const t of out) assert(svg.includes(`data-tex="${t}"`), `drawn: ${t}`);
  assert(!svg.includes("<text"), "no plain fallback");
});
