// Write the four example files of the adder flagship:  quarto run tools/logic/adder-flagship/scripts/build.js
//
// full-adder.json             the Schematic Editor's labelled sample, without the levels drawn on its wires
// ripple-carry-adder-4.json   four instances of that full adder (circuit/0.4 module), carry from right to left
// serial-adder.fsm.json       one full adder used once per clock; the state is the carry (Mealy, least significant bit first)
// serial-adder.fsm-layout.json  where that machine's states and two outer self-loops are drawn (fsm-layout/0.2 side file)
//
// The circuits are saved by the Schematic Editor's own serializer, so opening and saving one there changes nothing.
import { parse, serialize } from "../../../schematic-editor/src/doc.js";
import { fromFsm, layoutText, withCorners } from "../../../fsm-editor/src/doc.js";
import { loadPack } from "../../../schematic-editor/src/pack.js";

const schematic = new URL("../../../schematic-editor/", import.meta.url);
const readSchematic = (p) => Deno.readTextFile(new URL(p, schematic));

const WIDTH = 4, PITCH = 18;   // grid steps from one full adder to the next
const PORT_Y = 12;             // how far above and below the row the A, B and S ports sit

/** The sample's document with its wire levels removed and named as the module it becomes. */
function fullAdderDoc(sampleText) {
  const { doc } = parse(sampleText);
  for (const w of doc.wires) delete w.level;
  return { ...doc, id: "full_adder", title: "Full adder" };
}

/** FA3 to FA0 from left to right, so the bits read as the number is written. C1 to C3 are the carries into bits 1 to 3. */
function rippleDoc(module) {
  const pin = (name, label) => ({ name, label: `$${label}$` });
  const doc = {
    schema: "circuit/0.4", id: "ripple_carry_adder_4", title: "Four-bit ripple-carry adder", grid_cm: 0.25,
    elements: [], ports: [], wires: [], junctions: [], labels: [],
    buses: Object.fromEntries(["A", "B", "S"].map((n) => [n, [...Array(WIDTH)].map((_, k) => `${n}${WIDTH - 1 - k}`)])),
    netNames: {}, modules: { full_adder: module },
  };
  const wire = (from, to) => doc.wires.push({ id: `w${doc.wires.length + 1}`, from, to, arrow: "end" });
  for (let i = WIDTH - 1; i >= 0; i--) {
    const x = -PITCH * i, fa = `FA${i}`;
    doc.elements.push({
      id: fa, type: "block", at: [x, 0],
      params: {
        shape: "rect", w: 6, h: 4, label: `$\\mathrm{FA}_${i}$`, module: "full_adder",
        pins: { left: [pin("Cout", "C_{\\mathrm{out}}")], right: [pin("Cin", "C_{\\mathrm{in}}")], top: [pin("A", "A"), pin("B", "B")], bottom: [pin("S", "S")] },
      },
    });
    doc.ports.push(
      { id: `A${i}`, dir: "in", at: [x - 1, PORT_Y], label: `$A_${i}$`, side: "left" },
      { id: `B${i}`, dir: "in", at: [x + 1, PORT_Y], label: `$B_${i}$`, side: "right" },
      { id: `S${i}`, dir: "out", at: [x, -PORT_Y], label: `$S_${i}$`, side: "down" },
    );
    wire(`A${i}`, `${fa}.A`);
    wire(`B${i}`, `${fa}.B`);
    wire(`${fa}.S`, `S${i}`);
  }
  doc.ports.push(
    { id: "Cin", dir: "in", at: [12, 0], label: "$C_{\\mathrm{in}}$", side: "right" },
    { id: "Cout", dir: "out", at: [-PITCH * (WIDTH - 1) - 12, 0], label: "$C_{\\mathrm{out}}$", side: "left" },
  );
  wire("Cin", "FA0.Cin");
  for (let i = 1; i < WIDTH; i++) {
    wire(`FA${i - 1}.Cout`, `FA${i}.Cin`);
    doc.netNames[`C${i}`] = [`FA${i - 1}.Cout`, `FA${i}.Cin`];
  }
  wire(`FA${WIDTH - 1}.Cout`, "Cout");
  return doc;
}

/** S = A xor B xor carry on each transition; the next state is the majority of A, B and the carry. */
const serialAdder = {
  schema: "fsm/0.1", id: "serial_adder", title: "Serial adder: the state is the carry", kind: "mealy",
  inputs: ["A", "B"], outputs: ["S"],
  states: [{ id: "Carry0", title: "Carry is 0" }, { id: "Carry1", title: "Carry is 1" }],
  reset: "Carry0",
  transitions: [
    { from: "Carry0", to: "Carry0", when: ["00"], outputs: { S: "0" } },
    { from: "Carry0", to: "Carry0", when: ["01", "10"], outputs: { S: "1" } },
    { from: "Carry0", to: "Carry1", when: ["11"], outputs: { S: "0" } },
    { from: "Carry1", to: "Carry0", when: ["00"], outputs: { S: "1" } },
    { from: "Carry1", to: "Carry1", when: ["01", "10"], outputs: { S: "0" } },
    { from: "Carry1", to: "Carry1", when: ["11"], outputs: { S: "1" } },
  ],
  encoding: { type: "binary", bits: ["C"] },
};

/** The outer self-loop of each state goes around the inner one and its label; the automatic layout runs it through that label. */
const serialPlaces = { Carry0: [260, 260], Carry1: [260, 460] };
const serialCorners = [
  { from: "Carry0", to: "Carry0", when: ["01", "10"], via: [[130, 90], [390, 90]] },
  { from: "Carry1", to: "Carry1", when: ["11"], via: [[410, 610], [110, 610]] },
];

/** File name to text. */
export async function buildFiles() {
  const pack = await loadPack((p) => readSchematic(`symbol-pack/${p}`));
  const fullAdder = serialize(fullAdderDoc(await readSchematic("examples/full-adder-levels.json")), pack);
  const { schema: _schema, id: _id, grid_cm: _grid, ...module } = JSON.parse(fullAdder);   // a module has no figure-level fields
  return {
    "full-adder.json": fullAdder,
    "ripple-carry-adder-4.json": serialize(rippleDoc(module), pack),
    "serial-adder.fsm.json": `${JSON.stringify(serialAdder, null, 2)}\n`,
    "serial-adder.fsm-layout.json": layoutText(withCorners(fromFsm(serialAdder, serialPlaces), serialCorners)),
  };
}

if (import.meta.main) {
  for (const [name, text] of Object.entries(await buildFiles())) {
    await Deno.writeTextFile(new URL(`../examples/${name}`, import.meta.url), text);
    console.log(`examples/${name}`);
  }
}
