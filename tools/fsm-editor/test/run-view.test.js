// F23.4: the Run pane steps the machine through an input sequence and marks the current state in the live drawing. No browser.
import * as D from "../src/doc.js";
import { config, createConfig } from "../src/config.js";
import { createRun } from "../src/run.js";
import { mount } from "../src/index.js";
import { page } from "./dom.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const eq = (a, b, m = "") => assert(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const example = async (name) => D.fromFsm(JSON.parse(await Deno.readTextFile(new URL(`../../shared/src/logic/model/examples/fsm/${name}.json`, import.meta.url))));
const info = (p) => p.root.querySelector('[data-info="run"]');
const type = (p, value) => info(p).fire("change", { target: { dataset: { field: "sequence" }, value } });
const press = (p, action) => { const target = { dataset: { action }, closest: () => target }; info(p).fire("click", { target }); };
const marked = (p) => [...p.svg().querySelector(".fe-content").innerHTML.matchAll(/data-current="([^"]*)"/g)].map((m) => m[1]);
const open = async (doc) => { const p = page(), ed = await mount(p.root, { actions: false }); ed.load("fsm", D.toFsmText(doc)); return { p, ed }; };

Deno.test("Run: start marks the reset state; step, back, reset and stop move the mark; the document and Undo are untouched", async () => {
  const d = await example("detector_1011"), { p, ed } = await open(d), before = ed.save("fsm"), undo = ed.canUndo;
  eq(marked(p), [], "nothing marked before a run");
  type(p, "1011"); press(p, "run-start");
  eq(marked(p), [d.machine.reset], "the run starts in the reset state");
  const s1 = d.arcs.find((a) => a.from === d.machine.reset && a.to !== a.from).to;
  press(p, "run-step"); eq(marked(p), [s1], "one step on a 1");
  press(p, "run-back"); eq(marked(p), [d.machine.reset]);
  press(p, "run-step"); press(p, "run-step"); press(p, "run-reset"); eq(marked(p), [d.machine.reset]);
  for (let i = 0; i < 9; i++) press(p, "run-step");
  assert(/End of the sequence/.test(info(p).innerHTML), "says it is at the end"); eq(marked(p).length, 1);
  press(p, "run-stop"); eq(marked(p), [], "stop takes the mark away");
  eq(ed.save("fsm"), before, "document"); eq(ed.canUndo, undo, "Undo");
});

Deno.test("Run: each cycle's state, inputs, outputs and next state are listed; the Mealy output comes with its input", async () => {
  const d = await example("detector_1011"), run = createRun();
  run.onField(d, "sequence", "1011"); run.onAction(d, "run-start"); for (let i = 0; i < 3; i++) run.onAction(d, "run-step");
  const v = run.view(d);
  eq(v.rows.length, 4); eq(v.rows[3].outputs, { [d.machine.outputs[0]]: "1" }, "1011 is found in cycle 3"); eq(v.state, v.rows[3].state);
});

Deno.test("Run: a gap, an unreadable sequence and an empty one each give a sentence, never a throw", () => {
  let d = D.newDoc("G"); const r = D.addState(d, [300, 100]); d = D.addArc(r.doc, "S0", r.id).doc; d = D.setWhen(d, "a1", "x");
  const run = createRun(); run.onAction(d, "run-start");
  assert(/Type an input sequence/.test(run.html(d)), "empty"); eq(run.view(d).state, null);
  run.onField(d, "sequence", "1a"); assert(/not made of 0s and 1s/.test(run.html(d)), "unreadable");
  run.onField(d, "sequence", "11"); run.onAction(d, "run-step"); eq(run.view(d).state, "S1");
  run.onAction(d, "run-step"); run.onAction(d, "run-step");
  assert(/S1 has no transition for x=1/.test(run.html(d)), "gap"); eq(run.view(d).state, "S1", "it stays where it stopped");
  assert(/data-action="run-step"[^>]* disabled/.test(run.html(d)), "no step past a gap");
  run.onAction(d, "run-back"); eq(run.view(d).state, "S0", "one Back is enough");
});

Deno.test("Run: a Moore state's outputs are said for the state it ends in", () => {
  let d = D.newDoc("M"); const r = D.addState(d, [300, 100]); d = D.addArc(r.doc, "S0", r.id).doc; d = D.setStateOutput(D.setWhen(d, "a1", "x"), "S1", "z", "1");
  const run = createRun(); run.onField(d, "sequence", "1"); run.onAction(d, "run-start"); assert(/State S0, z=0\./.test(run.html(d)));
  run.onAction(d, "run-step"); assert(/State S1, z=1\. End of the sequence\./.test(run.html(d)), run.html(d));
});

Deno.test("Run: an edit under a run is followed; a machine without inputs steps without a sequence", () => {
  let d = D.newDoc("C"); d = D.setMachine(d, "inputs", ""); const r = D.addState(d, [300, 100]); d = D.addArc(D.addArc(r.doc, "S0", r.id).doc, r.id, "S0").doc;
  const run = createRun(); run.onAction(d, "run-start"); run.onAction(d, "run-step"); eq(run.view(d).state, "S1");
  eq(run.view(D.renameState(d, "S1", "B")).state, "B"); eq(run.view(D.removeState(d, "S1")).state, "S0");
});

Deno.test("Run: exports carry no mark, and two editors run apart", async () => {
  const d = await example("detector_1011"), a = await open(d), b = await open(d);
  type(a.p, "1"); press(a.p, "run-start");
  eq(marked(a.p).length, 1); eq(marked(b.p).length, 0, "the other editor");
  assert(!config.exports.svg(d, { cache: new Map() }).includes("data-current"), "export");
  assert(createConfig().shell.info.run.icon, "the pane has an icon");
});
