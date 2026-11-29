// Blake, 2026-11-29: "make it so timing diagram tick labeling and title are off by default". New and generated
// diagrams carry no head (no title, no tick or tock numbers); the Title and ticks controls still add them, and a saved
// diagram that sets them keeps them through load, the host's look reset and save.

import { empty, fromWaveDrom, resetTimingLook, setBand, toWaveDrom } from "../../timing/src/model.js";
import { sweep } from "../src/sweep.js";
import { truthTable, parseTruthTable } from "../src/demo.js";
import { parse } from "../src/doc.js";
import { pack } from "./helpers.js";

const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const noBands = (v, what) => assert(v.head === undefined && v.foot === undefined, `${what}: ${JSON.stringify({ head: v.head, foot: v.foot })}`);

const fa = parse(await Deno.readTextFile(new URL("../examples/full-adder.json", import.meta.url))).doc;

Deno.test("a new diagram has no title and no tick labels", () => {
  noBands(empty(), "empty()");
  noBands(toWaveDrom(empty()), "saved new diagram");
});

Deno.test("generated diagrams (the simulator's sweep, the example's truth table, a table check) have no title and no tick labels", () => {
  noBands(sweep(fa, pack).timing, "sweep");
  noBands(truthTable(fa, pack, ["A", "B", "Cin"], ["S", "Cout"]).timing, "truthTable");
  const table = "A,B,Cin,S,Cout\n0,0,0,0,0\n0,0,1,1,0\n0,1,0,1,0\n0,1,1,0,1\n1,0,0,1,0\n1,0,1,0,1\n1,1,0,0,1\n1,1,1,1,1";
  noBands(parseTruthTable(table, fa, pack).timing, "truth-table check");
  noBands(resetTimingLook(fromWaveDrom(sweep(fa, pack).timing)), "a generated diagram after the host's look reset");
});

Deno.test("the controls still turn them on, and a saved diagram that sets them keeps them", () => {
  const on = setBand(empty(), "head", { text: "Adder", tick: 0, tock: true });
  assert(on.head?.text === "Adder" && on.head.tick === 0 && on.head.tock === 0, JSON.stringify(on.head));
  const saved = { signal: [{ name: "a", wave: "01" }], head: { text: "Mine", tock: 1 } };
  const back = toWaveDrom(resetTimingLook(fromWaveDrom(saved)));
  assert(back.head?.text === "Mine" && back.head.tock === 1, JSON.stringify(back.head));
  assert(sweep(fa, pack, { title: "Full adder" }).timing.head?.text === "Full adder", "a title asked for is kept");
});
