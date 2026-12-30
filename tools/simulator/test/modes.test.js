// What the pane says and hides in the Workbench's Combinational and Sequential modes.
import { MODE_STRINGS, modeNote, modeOf } from "../src/modes.js";
import { assertEquals } from "./fixtures.js";

Deno.test("no mode: no override, so the full Workbench and standalone keep today's text", () => {
  for (const m of [undefined, null, "", "bogus", () => null]) {
    assertEquals(modeNote("no-inputs", m), null);
    assertEquals(modeNote("no-state-elements", m), null);
  }
});

Deno.test("no input ports: a next step in both modes", () => {
  for (const m of ["combinational", "sequential"]) assertEquals(modeNote("no-inputs", m), { text: MODE_STRINGS.noInputs });
});

Deno.test("no stored state: hidden in Combinational, a next step in Sequential", () => {
  assertEquals(modeNote("no-state-elements", "combinational"), { hidden: true });
  assertEquals(modeNote("no-state-elements", "sequential"), { text: MODE_STRINGS.noStateElements });
});

Deno.test("the mode is read live from a function, as the Workbench passes it", () => {
  let m = "combinational";
  const get = () => m;
  assertEquals(modeOf(get), "combinational");
  m = "sequential";
  assertEquals(modeNote("no-state-elements", get), { text: MODE_STRINGS.noStateElements });
});

Deno.test("no string says 'has no'", () => {
  for (const s of Object.values(MODE_STRINGS)) if (/\bhas no\b/.test(s)) throw new Error(s);
});
