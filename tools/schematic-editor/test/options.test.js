// Saved view options: level tags (0/1/X/Z text) are on by default (UXFIX-E, colour-only state is not allowed).
// A file saved before the default changed carries levelTags from the old default, so that value is dropped once.

import { DEFAULT_OPTIONS, OPTIONS_VERSION, readOptions } from "../src/options.js";
import { assert, assertEquals } from "./helpers.js";

Deno.test("level tags are on by default", () => {
  assertEquals(DEFAULT_OPTIONS.levelTags, true);
  assertEquals(readOptions(null).levelTags, true);
  assertEquals(readOptions("").levelTags, true);
});

Deno.test("a file saved before options v2 gets the new default, not the old false", () => {
  assertEquals(readOptions('{"levelTags":false,"grid":2}').levelTags, true);
  assertEquals(readOptions('{"levelTags":false}').levelTags, true);
});

Deno.test("an explicit choice saved at options v2 is kept", () => {
  assertEquals(readOptions(JSON.stringify({ optionsVersion: OPTIONS_VERSION, levelTags: false })).levelTags, false);
  assertEquals(readOptions(JSON.stringify({ optionsVersion: OPTIONS_VERSION, levelTags: true })).levelTags, true);
});

Deno.test("other saved options and the rail survive the read", () => {
  const rail = { open: { schematic: ["parts"] } };
  const o = readOptions(JSON.stringify({ grid: 2, netNames: false, rail }));
  assertEquals(o.grid, 2);
  assertEquals(o.netNames, false);
  assertEquals(o.rail, rail);
  assertEquals(o.canvas, "auto");
  assertEquals(o.optionsVersion, OPTIONS_VERSION);
});

Deno.test("unreadable or non-object saved text falls back to the defaults", () => {
  for (const text of ["not json", "[1,2]", "null", "42"]) {
    const o = readOptions(text);
    assertEquals(o.levelTags, true, text);
    assertEquals(o.grid, 1, text);
  }
  assert(readOptions("{}").optionsVersion === OPTIONS_VERSION);
});
