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

Deno.test("BUG35: a machine edit built into the circuit makes the follow resume without echoing the machine back", async () => {
  const log = []; let r = { text: "A" };
  const f = createFsmFollow({ read: () => r, load: (t) => log.push(t) });
  await f.update(); f.markEdited(); r = { text: "B" };   // a hand edit; the circuit built from it reads back as B
  f.pushed();
  assertEquals(f.edited, false); assertEquals(await f.update(), false);   // B is already shown: no echo
  r = { text: "C" }; assertEquals(await f.update(), true);   // a later circuit edit loads into the machine
  assertEquals(log, ["A", "C"]);
});

Deno.test("BUG35: a machine that cannot be built stays hand-edited: the circuit does not overwrite it", async () => {
  const log = []; let r = { text: "A" };
  const f = createFsmFollow({ read: () => r, load: (t) => log.push(t) });
  await f.update(); f.markEdited(); r = { text: "B" };
  assertEquals(await f.update(), false); assertEquals(log, ["A"]);
});

Deno.test("BUG35b: an unbuildable machine gets a short notice; a built one clears it", async () => {
  const { unbuiltNote } = await import("../src/fsmfollow.js");
  assertEquals(unbuiltNote("A JK flip-flop has no circuit symbol yet."), "The circuit is unchanged: A JK flip-flop has no circuit symbol yet.");
  assertEquals(unbuiltNote(""), ""); assertEquals(unbuiltNote(undefined), "");
});
