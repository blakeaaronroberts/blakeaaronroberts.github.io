// SCHLAYOUT step 3 (code.md finding 5): which keys the page's root handler takes from inside a module pane.
// Ctrl+S saves the project from anywhere but a text field or the import dialog; every other key in a module pane
// (Ctrl+Z, Ctrl+Y, Delete, letters) stays with the module, whose own undo stack is not the schematic's.
import { assert, assertEquals } from "./helpers.js";
import { rootSkipsKey, MODULE_PANES, FIELDS } from "../src/hotkeys.js";

const ev = (key, inside, mods = {}) => ({ key, ctrlKey: !!mods.ctrl, metaKey: !!mods.meta, altKey: !!mods.alt, shiftKey: !!mods.shift,
  target: { closest: (sel) => (inside && sel.split(",").map((s) => s.trim()).includes(inside) ? {} : null) } });

Deno.test("Ctrl+S and Cmd+S reach the root from every module pane", () => {
  for (const pane of MODULE_PANES) {
    assertEquals(rootSkipsKey(ev("s", pane, { ctrl: true })), false, pane);
    assertEquals(rootSkipsKey(ev("S", pane, { meta: true })), false, pane);
  }
});
Deno.test("Ctrl+Z, Ctrl+Y and plain keys stay with the module pane", () => {
  for (const pane of MODULE_PANES) for (const [k, m] of [["z", { ctrl: true }], ["y", { ctrl: true }], ["Delete", {}], ["w", {}]]) {
    assertEquals(rootSkipsKey(ev(k, pane, m)), true, `${pane} ${k}`);
  }
});
Deno.test("a text field keeps Ctrl+S; Ctrl+Shift+S and Ctrl+Alt+S are not save", () => {
  for (const f of FIELDS) assertEquals(rootSkipsKey(ev("s", f, { ctrl: true })), true, f);
  assertEquals(rootSkipsKey(ev("s", ".fe-modsec", { ctrl: true, shift: true })), true);
  assertEquals(rootSkipsKey(ev("s", ".fe-modsec", { ctrl: true, alt: true })), true);
});
Deno.test("on the canvas the root takes every key", () => {
  for (const [k, m] of [["s", { ctrl: true }], ["z", { ctrl: true }], ["w", {}]]) assertEquals(rootSkipsKey(ev(k, null, m)), false);
});
Deno.test("app.js uses the helper, not its own selector list", async () => {
  const app = await Deno.readTextFile(new URL("../src/app.js", import.meta.url));
  assert(/if \(rootSkipsKey\(e\)\) return;/.test(app));
  assert(!/fe-modsec, \.fe-mod-pane, \.sim-pane"\)\) return;/.test(app));
});
