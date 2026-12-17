// RAIL1c: a floating pane is absolutely placed (the grid rule must not beat it) and the rail reserves no column, so the module keeps the full width.
import { assert } from "./helpers.js";
const css = await Deno.readTextFile(new URL("../editor.css", import.meta.url));
const lines = css.split("\n");
Deno.test("RAIL1c: only a docked pane is position:relative in the grid", () => {
  const l = lines.filter((x) => /\.fe-left\b[^{]*\{[^}]*position:\s*relative/.test(x) && x.includes("[data-rail]"));
  assert(l.length === 1 && l[0].includes('[data-float="docked"]'), l.join("\n"));
});
Deno.test("RAIL1c: no rail column; the module is full width; a flyout column only when docked", () => {
  assert(!lines.some((x) => /\[data-rail="on"\]\s*\{\s*--fe-rail-w/.test(x)), "rail column reserved");
  assert(lines.some((x) => x.startsWith(".fe:not([data-sheet])[data-rail] .fe-stack { grid-column: 1 / -1;")), "stack not full width");
  assert(lines.some((x) => /\[data-fly="open"\]\[data-float="docked"\]\s*\{\s*--fe-fly/.test(x)), "fly column for non-docked");
});
Deno.test("RAIL1c: the Workbench page spans the screen on a phone", async () => {
  const shell = await Deno.readTextFile(new URL("../../shared/shell.css", import.meta.url));
  assert(/body:has\(\.fe-mount\) main\.content\s*\{[^}]*screen-start \/ screen-end/.test(shell), "main.content not full width");
});
Deno.test("RAIL1c: a floating or sheet pane is placed against the whole editor grid, not its flyout cell", async () => {
  const sh = await Deno.readTextFile(new URL("../../shared/editor-shell.css", import.meta.url));
  const l = sh.split("\n").find((x) => x.includes('.fe-left[data-float="float"]'));
  assert(/position:\s*absolute;\s*grid-area:\s*auto/.test(l), l);
});
