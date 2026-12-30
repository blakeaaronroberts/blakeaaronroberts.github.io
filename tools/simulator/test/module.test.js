// The simulator as a tool: its declaration and mount interface.
import { metaProblems } from "../../shared/src/tool.js";
import { meta } from "../src/index.js";
import { assert, assertEquals } from "./fixtures.js";

Deno.test("the simulator's meta is complete, and it imports without a DOM", () => {
  assertEquals(metaProblems(meta), []);
  assertEquals([meta.id, meta.interface], ["simulator", 1]);
  assert(meta.reads.includes("circuit") && meta.reads.includes("scenario"));
  assert(meta.writes.includes("scenario") && meta.writes.includes("trace"));
});
