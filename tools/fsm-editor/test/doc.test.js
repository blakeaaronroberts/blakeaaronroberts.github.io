// The FSM editor's document: pure, no DOM.
import * as D from "../src/doc.js";
import { diagramSvg } from "../src/draw.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
const eq = (a, b, m = "") => assert(JSON.stringify(canon(a)) === JSON.stringify(canon(b)), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const example = async (name) => JSON.parse(await Deno.readTextFile(new URL(`../../shared/src/logic/model/examples/fsm/${name}.json`, import.meta.url)));

Deno.test("an fsm/0.1 file comes back out unchanged: Mealy and Moore", async () => {
  for (const name of ["detector_1011", "traffic_light"]) {
    const fsm = await example(name);
    eq(D.toFsm(D.fromFsm(fsm)), fsm, name);
  }
});

Deno.test("positions: given ones are kept, the others come from the suite's layout; all on the grid, none shared", async () => {
  const fsm = await example("traffic_light");
  const auto = D.fromFsm(fsm);
  assert(auto.states.every((s) => s.x % D.GRID === 0 && s.y % D.GRID === 0), "on the grid");
  assert(new Set(auto.states.map((s) => `${s.x},${s.y}`)).size === auto.states.length, "no two on one spot");
  const kept = D.fromFsm(fsm, { AGo: [500, 300] });
  eq([kept.states[0].x, kept.states[0].y], [500, 300], "given position kept");
  eq(kept.states[1].x === 500 && kept.states[1].y === 300, false);
  eq(D.toLayout(kept).AGo, [500, 300], "the side file is keyed by state id");
  eq(Object.keys(D.toLayout(kept)), fsm.states.map((s) => s.id));
});

Deno.test("fsm/0.1 stays free of positions: toFsm has no x, y or layout", () => {
  const f = D.toFsm(D.newDoc("T"));
  assert(!JSON.stringify(f).includes('"x":') && !JSON.stringify(f).includes('"y":') && !("layout" in f));
  eq(Object.keys(f).sort(), ["id", "inputs", "kind", "outputs", "reset", "schema", "states", "title", "transitions"].sort());
});

Deno.test("a new state takes the first free S<n>, outputs all 0; an arc takes a fresh id and keeps it", () => {
  let d = D.newDoc("T"), id;
  ({ doc: d, id } = D.addState(d, [53, 47]));
  eq(id, "S1"); eq([d.states[1].x, d.states[1].y], [50, 50]); eq(d.states[1].outputs, { z: "0" });
  d = D.removeState(d, "S0");
  eq(D.addState(d).id, "S0", "a freed name is used again");
  let a1, a2;
  ({ doc: d, id: a1 } = D.addArc(d, "S1", "S1"));
  ({ doc: d, id: a2 } = D.addArc(d, "S1", "S1"));
  assert(a1 !== a2);
  d = D.removeArc(d, a1);
  ({ doc: d, id: a1 } = D.addArc(d, "S1", "S1"));
  assert(a1 !== a2 && ![a2].includes(a1), "an id is never reused");
});

Deno.test("rename: arcs, reset and user codes follow; a bad or taken name changes nothing", () => {
  let d = D.newDoc("T"), b;
  ({ doc: d, id: b } = D.addState(d, [200, 0]));
  d = D.addArc(d, "S0", b).doc;
  d = D.setCode(d, "S0", "11");
  const r = D.renameState(d, "S0", "Idle");
  eq([r.machine.reset, r.arcs[0].from, r.machine.encoding.codes.Idle, r.machine.encoding.codes.S0], ["Idle", "Idle", "11", undefined]);
  for (const bad of ["S1", "1x", "a b", "", "a-b"]) assert(D.renameState(d, "S0", bad) === d, `"${bad}" is refused`);
});

Deno.test("remove: arcs touching it go, reset and codes follow, the last state stays", () => {
  let d = D.newDoc("T"), b;
  ({ doc: d, id: b } = D.addState(d, [200, 0]));
  d = D.addArc(d, "S0", b).doc; d = D.addArc(d, b, b).doc; d = D.setCode(d, b, "1");
  const r = D.removeState(d, "S0");
  eq(r.states.map((s) => s.id), [b]); eq(r.arcs.length, 1, "only the loop on the other state is left"); eq(r.machine.reset, b);
  eq(r.machine.encoding.codes, { S1: "1" });
  assert(D.removeState(r, b) === r, "the last state is not removed");
});

Deno.test("machine fields: kind keeps both kinds' outputs; the output list refits states and arcs; bad input lists are refused", () => {
  let d = D.newDoc("T"), b;
  ({ doc: d, id: b } = D.addState(d, [200, 0]));
  d = D.addArc(d, "S0", b).doc;
  d = D.setStateOutput(d, "S0", "z", "1"); d = D.setArcOutput(d, d.arcs[0].id, "z", "1");
  const mealy = D.setMachine(d, "kind", "mealy");
  eq(D.toFsm(mealy).transitions[0].outputs, { z: "1" }); assert(!("outputs" in D.toFsm(mealy).states[0]), "Mealy: none on states");
  eq(D.toFsm(D.setMachine(mealy, "kind", "moore")).states[0].outputs, { z: "1" }, "back to Moore: the level is still there");
  const two = D.setMachine(d, "outputs", "z, y");
  eq(two.states[0].outputs, { z: "1", y: "0" }); eq(two.arcs[0].outputs, { z: "1", y: "0" });
  eq(D.setMachine(two, "outputs", "y").states[0].outputs, { y: "0" });
  for (const [k, v] of [["inputs", "ab"], ["inputs", "a, a1, 2"], ["inputs", "a b c d e f g h i1"], ["outputs", "1z"], ["kind", "x"], ["reset", "Nope"], ["encoding", "ring"]]) assert(D.setMachine(d, k, v) === d, `${k} = ${v} refused`);
  eq(D.setMachine(d, "inputs", "A, B1 C").machine.inputs, ["A", "B1", "C"]);
});

Deno.test("encoding: binary is the default; a code edit makes it a user encoding with every state's code; codeOf follows", () => {
  let d = D.newDoc("T"), b;
  ({ doc: d, id: b } = D.addState(d, [200, 0]));
  eq([D.codeOf(d, "S0"), D.codeOf(d, b)], ["0", "1"]);
  d = D.setEncoding(d, "one_hot"); eq([D.codeOf(d, "S0"), D.codeOf(d, b)], ["01", "10"]);
  d = D.setCode(d, b, "11");
  eq(d.machine.encoding.type, "user"); eq(d.machine.encoding.codes, { S0: "01", S1: "11" });
  assert(D.setCode(d, b, "2") === d && D.setCode(d, b, "") === d, "only 0 and 1");
  eq(D.setEncoding(d, "binary").machine.encoding, undefined, "binary is the default and is not written");
});

Deno.test("condition text: patterns become a list, anything else stays an expression", () => {
  eq(D.whenOf("01, 1-"), ["01", "1-"]); eq(D.whenOf("01"), ["01"]); eq(D.whenOf("1"), "1"); eq(D.whenOf("A'B + C"), "A'B + C");
  eq(D.whenText(["01", "1-"]), "01, 1-");
  let d = D.addArc(D.newDoc("T"), "S0", "S0");
  d = D.setWhen(d.doc, d.id, "  "); eq(d.arcs[0].when, "1", "empty is always");
});

Deno.test("problems: none for a complete machine; a missing transition, an unreadable condition and a bad pattern are named", async () => {
  const d = D.fromFsm(await example("detector_1011"));
  eq(D.problems(d), []);
  const cut = D.removeArc(d, d.arcs[0].id);
  assert(/no transition/.test(D.problems(cut)[0]), D.problems(cut)[0]);
  const bad = D.setWhen(d, d.arcs[0].id, "A +* B");
  assert(/cannot be read/.test(D.problems(bad)[0]), D.problems(bad)[0]);
  const short = D.setWhen(d, d.arcs[0].id, "00, 11");
  assert(/cannot be read/.test(D.problems(short)[0]), "a pattern of the wrong length");
});

Deno.test("the editor file round-trips; a file that is not one, or does not hold together, is refused in plain words", async () => {
  const d = D.fromFsm(await example("traffic_light"));
  eq(D.parse(D.serialize(d)), d);
  for (const [text, re] of [["x", /not a state machine/], ['{"format":"other"}', /not a fsm-diagram/], [JSON.stringify({ ...d, arcs: [{ id: "a", from: "AGo", to: "Zed", when: "1" }] }), /state that is not there/], [JSON.stringify({ ...d, machine: { ...d.machine, reset: "Zed" } }), /reset/], [JSON.stringify({ ...d, states: [d.states[0], d.states[0]] }), /distinct/]]) {
    try { D.parse(text); } catch (e) { assert(re.test(e.message), e.message); continue; }
    throw new Error(`accepted ${text.slice(0, 40)}`);
  }
});

Deno.test("readAny: an fsm/0.1 file with its side file, an fsm/0.1 file alone, an editor file; layout text round-trips", async () => {
  const fsm = await example("traffic_light"), d = D.fromFsm(fsm, { AGo: [500, 300] });
  const fromSide = D.readAny(JSON.stringify(fsm), D.layoutText(d));
  eq(D.toLayout(fromSide), D.toLayout(d));
  eq(D.toFsm(D.readAny(JSON.stringify(fsm))), fsm);
  eq(D.readAny(D.serialize(d)), d);
  eq(D.readLayout("not json"), {}); eq(D.readLayout('{"schema":"other"}'), {});
  try { D.readAny('{"schema":"circuit/0.2"}'); } catch (e) { assert(/not an fsm/.test(e.message)); return; }
  throw new Error("took a circuit");
});

Deno.test("BUG9: arc corners save in fsm-diagram/0.3 and the side file; older files open unchanged; fsm/0.1 has none", async () => {
  let d = D.newDoc("T"), id;
  ({ doc: d, id } = D.addState(d, [500, 100]));
  ({ doc: d } = D.addArc(d, "S0", id, [[300, 300]]));
  eq(JSON.parse(D.serialize(d)).format, "fsm-diagram/0.3");
  eq(D.parse(D.serialize(d)).arcs[0].via, [[300, 300]]);
  const old = JSON.parse(D.serialize(d)); old.format = "fsm-diagram/0.2"; delete old.arcs[0].via;
  eq(D.parse(JSON.stringify(old)).arcs[0].via, undefined);
  assert(!D.toFsmText(d).includes("via"));
  eq(D.readAny(D.toFsmText(d), D.layoutText(d)).arcs[0].via, [[300, 300]], "project reopen keeps corners");
  const oldSide = JSON.stringify({ schema: "fsm-layout/0.1", states: D.toLayout(d) });
  eq(D.readAny(D.toFsmText(d), oldSide).arcs[0].via, undefined);
  eq(D.pasteStates(d, D.copyStates(d, ["S0", id]), [10, 20]).doc.arcs[1].via, [[310, 320]]);
  const svg = diagramSvg(d);
  assert(/M [^"]*L 300 300 L /.test(svg), "export goes through the corner");
});

Deno.test("BUG50: removeState can reconnect the touching arcs to a chosen state", () => {
  let d = D.newDoc("R"); const r1 = D.addState(d, [300, 100]), r2 = D.addState(r1.doc, [600, 100]);
  d = D.addArc(r2.doc, "S0", r1.id).doc; d = D.addArc(d, r1.id, r2.id).doc;
  const gone = D.removeState(d, r1.id);
  assert(gone.arcs.length === 0, "delete drops the arcs");
  const kept = D.removeState(d, r1.id, "reconnect", r2.id);
  assert(kept.arcs.length === 2 && kept.arcs.every((a) => a.from !== r1.id && a.to !== r1.id), "arcs kept, none on the removed state");
  assert(kept.arcs[1].from === r2.id && kept.arcs[1].to === r2.id, "an arc between the two becomes a loop");
  assert(D.removeState(d, r1.id, "reconnect", "nope").arcs.length === 0, "a bad target falls back to delete");
});

Deno.test("BUG50: removing-states pane sets the rule; each fsm rail pane has its own icon", async () => {
  const { removePrefs, removingPane, removeByPref } = await import("../src/panes.js");
  const { config } = await import("../src/config.js");
  const info = Object.entries(config.shell.info);
  assert(info.length === 6 && info.every(([, x]) => x.icon) && new Set(info.map(([, x]) => x.icon)).size === info.length, "distinct own icons");
  assert(config.shell.controls.some((c) => c.pane === "symbols" && c.title === "Removing states"), "removing rule is a States-pane control");
  assert(removePrefs.how === "delete", "default delete");
  let d = D.newDoc("R"); const r = D.addState(d, [300, 100]); d = D.addArc(r.doc, "S0", r.id).doc;
  removingPane.onField(d, "onRemove", "reconnect"); removingPane.onField(d, "reconnectTo", "S0");
  assert(removeByPref(d, r.id).arcs.length === 1, "reconnect keeps the arc");
  removingPane.onField(d, "onRemove", "delete");
  assert(removeByPref(d, r.id).arcs.length === 0, "delete drops it");
});

Deno.test("STAB1: reconnect with a stale target state still reconnects (to the first other state)", async () => {
  const { removePrefs, removingPane, removeByPref } = await import("../src/panes.js");
  let d = D.newDoc("R"); const r = D.addState(d, [300, 100]); d = D.addArc(r.doc, "S0", r.id).doc;
  removingPane.onField(d, "onRemove", "reconnect"); removingPane.onField(d, "reconnectTo", "gone");
  assert(removeByPref(d, r.id).arcs.length === 1, "stale target falls back to a live state, not delete");
  removePrefs.how = "delete"; removePrefs.to = "";
});

Deno.test("STAB1: shell view is a rail view name (fsm), so saved rail state and first-visit pane apply", async () => {
  const { config } = await import("../src/config.js");
  const src = await Deno.readTextFile(new URL("../../shared/src/editor/shell/rail.js", import.meta.url));
  const views = src.match(/const VIEWS = \[([^\]]*)\]/)[1];
  assert(config.shell.view === "fsm" && views.includes('"fsm"'), `view ${config.shell.view}`);
});
