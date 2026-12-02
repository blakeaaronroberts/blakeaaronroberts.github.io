// SIM1.4: initial state and forces in the scenario, poking an input, undo, the Workbench opening an example's scenario.
import { toGrid, removeStep, fit, forceNets, newScenario, pokeInput, removeForce, run, setForce, setInitial, stateElements, addStep } from "../src/scenario.js";
import { createHistory } from "../src/history.js";
import { assert, assertEquals, assertThrows, circuit, flipflopScenario } from "./fixtures.js";

const levelAt = (trace, signal, t) => { let v = "X"; for (const c of trace.changes) if (c.signal === signal && c.t <= t) v = c.value; return v; };

Deno.test("stateElements lists the elements with stored state, and forceNets the nets a force may name", () => {
  const c = circuit("d_flipflop");
  assertEquals(stateElements(c), [{ id: "ff", type: "d_flipflop" }]);
  assertEquals(forceNets(c), ["D", "CLK", "Q", "Qn"]);
  assertEquals(stateElements(circuit("nand_sr_latch")), [], "a gate-level latch has no stored state");
});

Deno.test("an initial state is the flip-flop's state before the first clock edge", () => {
  const c = circuit("d_flipflop");
  const base = flipflopScenario(c);
  assertEquals(levelAt(run(c, base).trace, "Q", 0), "X");
  const s = setInitial(base, "ff", "1");
  assertEquals(s.initial, { ff: "1" });
  const r = run(c, s);
  assert(r.ok, r.error);
  assertEquals(levelAt(r.trace, "Q", 0), "1", "Q starts at the initial state");
  assertEquals(setInitial(s, "ff", null).initial, undefined, "clearing the last one removes the field");
  assertEquals(base.initial, undefined, "the original is not changed");
  assertThrows(() => setInitial(base, "ff", "Z"), /0, 1 or X/);
  assertEquals(run(c, setInitial(base, "nope", "1")).error.includes("not an element"), true, "the engine judges the element");
});

Deno.test("a force holds a net at a level over steps, and the trace says so", () => {
  const c = circuit("d_flipflop"), base = flipflopScenario(c);
  const s = setForce(base, { net: "D", level: "0", from: 0, to: 2 });
  assertEquals(s.force, [{ net: "D", level: "0", from: 0, to: 2 }]);
  const r = run(c, s);
  assert(r.ok, r.error);
  assertEquals(r.trace.forced, [{ net: "D", from: 0, to: 2 }]);
  assertEquals(run(c, setForce(base, { net: "nope", level: "0", from: 0, to: 1 })).error.includes("not a net"), true, "the engine judges the net");
  assertThrows(() => setForce(base, { net: "D", level: "2", from: 0, to: 1 }), /level must be/);
  assertThrows(() => setForce(base, { net: "D", level: "0", from: 3, to: 1 }), /before/);
  assertThrows(() => setForce(base, { net: "D", level: "0", from: 0, to: 99 }), /step/);
  assertEquals(removeForce(s, 0).force, undefined);
  assertThrows(() => removeForce(s, 4), /no force/);
});

Deno.test("removing steps trims forces; fit drops initial and forces whose element or net is gone", () => {
  const c = circuit("d_flipflop");
  let s = setForce(setInitial(flipflopScenario(c), "ff", "0"), { net: "D", level: "1", from: 2, to: 5 });
  assertEquals(removeStep(s, 5).force, [{ net: "D", level: "1", from: 2, to: 4 }], "a force is cut to the steps that remain");
  const other = circuit("nand_sr_latch");
  const fitted = fit(other, { ...s, inputs: ["Sn", "Rn"], steps: [{ duration: 1, values: { Sn: "1", Rn: "1" } }] });
  assertEquals([fitted.initial, fitted.force], [undefined, undefined]);
  assertEquals(fit(c, s).initial, { ff: "0" });
});

Deno.test("poking an input appends a step that holds the playhead's inputs with that input flipped", () => {
  const c = circuit("d_flipflop"), s = flipflopScenario(c);
  assertEquals(s.steps.length, 6);
  const p = pokeInput(s, "D", 3);   // at step 3: D = 1, so the poke makes it 0
  assertEquals(p.steps.length, 7);
  assertEquals(toGrid(p).rows[6].cells, { D: "0", CLK: "1" }, "CLK at step 3 is 1; D is flipped");
  assertEquals(p.steps[6].duration, s.steps[5].duration);
  assertEquals(s.steps.length, 6, "the original is not changed");
  assert(run(c, p).ok);
  const q = pokeInput(p, "D", 6);   // X or Z becomes 0, 0 becomes 1
  assertEquals(toGrid(q).rows[7].cells.D, "1");
  assertThrows(() => pokeInput(s, "nope", 0), /not an input/);
});

Deno.test("history undoes and redoes whole scenarios, and a new edit clears redo", () => {
  const c = circuit("d_flipflop"), a = newScenario(c), b = addStep(a), d = addStep(b);
  const h = createHistory();
  assertEquals([h.canUndo, h.canRedo], [false, false]);
  h.push(a); h.push(b);               // each push records the scenario that was current before an edit
  assertEquals(h.undo(d), b);
  assertEquals(h.undo(b), a);
  assertEquals(h.undo(a), null, "nothing left");
  assertEquals(h.redo(a), b);
  h.push(a);
  assertEquals(h.canRedo, false);
  for (let i = 0; i < 300; i++) h.push(a);
  assert(h.size <= 200, "bounded");
  h.clear();
  assertEquals(h.canUndo, false);
});

Deno.test("the Workbench opens an example's scenario with its circuit", () => {
  const src = Deno.readTextFileSync(new URL("../../workbench/index.qmd", import.meta.url));
  assert(/openScenario/.test(src), "index.qmd hands the scenario URL to the mount");
  const app = Deno.readTextFileSync(new URL("../../schematic-editor/src/app.js", import.meta.url));
  assert(/options\.openScenario/.test(app) && /simSection\.load\("scenario"/.test(app), "the editor loads it into the Simulator section");
});
