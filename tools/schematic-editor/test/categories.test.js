// F16: the Elements pane's sections come from one data file.
import { CATEGORIES, openSection, sections, toggled } from "../src/categories.js";
import { assert, assertEquals } from "./helpers.js";

Deno.test("every type is in exactly one section, unlisted ones under Other", () => {
  const types = ["and_gate", "d_latch", "resistor", "brand_new"];
  const s = sections(types);
  assertEquals(s.flatMap((x) => x.types).sort(), [...types].sort());
  assertEquals(s.find((x) => x.id === "other").types, ["brand_new"]);
  assert(s.some((x) => x.presets), "the Blocks section stays");
});
Deno.test("empty sections are dropped; no type is listed twice in the data", () => {
  assert(!sections(["and_gate"]).some((x) => x.id === "sequential"));
  const all = CATEGORIES.flatMap((c) => c.types ?? []);
  assertEquals(new Set(all).size, all.length);
});

// SE2: the Elements pane is an accordion, closed by default.

Deno.test("no section is open by default, and opening one closes the others", () => {
  assert(!CATEGORIES.some((c) => c.open), "no section is marked open in the data");
  assertEquals(sections(["and_gate", "resistor"]).some((s) => s.open), false);
  assertEquals(openSection({}, ["logic", "passive"]), null);
  assertEquals(openSection(undefined, ["logic"]), null);
  let state = toggled({}, "logic", true);
  state = toggled(state, "passive", true);
  assertEquals(state, { passive: true });
  assertEquals(openSection(state, ["logic", "passive"]), "passive");
  assertEquals(openSection(toggled(state, "passive", false), ["logic", "passive"]), null);
});
Deno.test("an old saved state with several sections open shows only the first that exists", () => {
  assertEquals(openSection({ logic: true, passive: true }, ["passive", "logic"]), "passive");
  assertEquals(openSection({ gone: true }, ["logic"]), null);
});

Deno.test("partName: gates short, others traditional (BUG47)", async () => {
  const { partName } = await import("../src/categories.js");
  assertEquals(["and_gate", "buffer", "d_latch", "d_flipflop", "mux", "half_adder"].map(partName), ["AND", "BUF", "D Latch", "D Flip-Flop", "MUX", "Half Adder"]);
});

Deno.test("SYM1: the lamp-schematic symbols have a section and a name", async () => {
  const { partName } = await import("../src/categories.js");
  const listed = CATEGORIES.flatMap((c) => c.types ?? []);
  for (const t of ["terminal_open", "fluorescent_tube", "fluorescent_tube_2pin"]) assertEquals(listed.includes(t), true, t);
  assertEquals(["terminal_open", "fluorescent_tube", "fluorescent_tube_2pin"].map(partName), ["Open Terminal", "Fluorescent Tube", "Fluorescent Tube (2-pin)"]);
});
