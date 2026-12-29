// EMB1.1: the simulator in an outside page keeps its own storage, apart from the site's.
import { storageFor } from "../src/index.js";
import { assertEquals, assert } from "./fixtures.js";

Deno.test("standalone keeps the shared key; an embed gets its own", () => {
  assertEquals(storageFor(""), "simulator/");
  assertEquals(storageFor("?open=x"), "simulator/");
  assertEquals(storageFor("?embed"), "embed/simulator/");
  assertEquals(storageFor("?a=1&embed=1"), "embed/simulator/");
});

Deno.test("the page starts the embed and picks the key through storageFor", async () => {
  const q = await Deno.readTextFile(new URL("../index.qmd", import.meta.url));
  assert(q.includes('startEmbed("simulator")') && q.includes("storageFor(location.search)"));
  assert(!q.includes('storage: "simulator/"'));
});

Deno.test("the link to the Workbench is marked as leaving", async () => {
  const p = await Deno.readTextFile(new URL("../src/pane.js", import.meta.url));
  assert(/leaving\(make\("a", \{ className: "sim-btn", hidden: true, textContent: S\.inWorkbench/.test(p));
});

// That the page opens on the first example is tested by running it, in dock.test.js.
Deno.test("BUG31b: Run without a circuit has its own message", async () => {
  const p = await Deno.readTextFile(new URL("../src/pane.js", import.meta.url));
  assert(p.includes("runNoCircuit"));
});
