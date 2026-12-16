// BUG28b: the FSM tab follows the circuit until edited by hand.
import { createFsmFollow } from "../src/fsmfollow.js";
import { assertEquals } from "./helpers.js";

Deno.test("loads the circuit's machine; skips repeats; ignores a circuit that is not a machine", async () => {
  const log = []; let r = { text: "A" };
  const f = createFsmFollow({ read: () => r, load: (t) => log.push(t) });
  assertEquals(await f.update(), true); assertEquals(await f.update(), false);
  r = { error: "not a machine" }; assertEquals(await f.update(), false);
  r = { text: "B" }; await f.update();
  assertEquals(log, ["A", "B"]);
});

Deno.test("never overwrites a hand-edited machine", async () => {
  const log = []; let r = { text: "A" };
  const f = createFsmFollow({ read: () => r, load: (t) => log.push(t) });
  await f.update(); f.markEdited(); r = { text: "B" };
  assertEquals(await f.update(), false); assertEquals(log, ["A"]);
});
