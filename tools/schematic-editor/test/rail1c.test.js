// RAIL1c: a floating pane is absolutely placed (the grid rule must not beat it) and the rail reserves no column, so the module keeps the full width.
import { assert } from "./helpers.js";
// SHELL5: the rail grid moved from editor.css to the shared editor-shell.css.
const css = await Deno.readTextFile(new URL("../../shared/editor-shell.css", import.meta.url));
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
Deno.test("RAIL1c: a sheet pane is placed against the whole editor grid; no floating pane rule is left", async () => {
  const sh = await Deno.readTextFile(new URL("../../shared/editor-shell.css", import.meta.url));
  const l = sh.split("\n").find((x) => x.includes('.fe-left[data-float="sheet"]') && x.includes("position"));
  assert(/position:\s*absolute;\s*grid-area:\s*auto/.test(l), l);
  assert(!sh.includes('data-float="float"') && !sh.includes("fe-fly-resize"), "floating pane CSS removed");
});
Deno.test("BUG53: the rail is placed against the whole grid and sits opposite the dock", async () => {
  const sh = await Deno.readTextFile(new URL("../../shared/editor-shell.css", import.meta.url));
  assert(/\[data-rail\]\[data-slide\][^{]*\.fe-rail\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/.test(sh), "rail spans the grid so dock right cannot place it in a zero-width column");
  assert(/\[data-dock="left"\] \.fe-rail\s*\{[^}]*right:\s*var\(--ui-s2\)/.test(sh) && /\[data-dock="right"\] \.fe-rail\s*\{[^}]*left:\s*var\(--ui-s2\)/.test(sh), "opposite side");
});
Deno.test("BUG53: tab highlights have padding around the letters", async () => {
  const sh = await Deno.readTextFile(new URL("../../shared/editor-shell.css", import.meta.url));
  assert(/\.fe-tab\s*\{[^}]*padding:\s*0 var\(--ui-s4\)/.test(sh), "tab padding");
});
Deno.test("BUG53: toolbar icons share one row and the compact menus do not clip", async () => {
  const sh = await Deno.readTextFile(new URL("../../shared/editor-shell.css", import.meta.url));
  assert(/\.fe-toolbar\s*\{[^}]*align-items:\s*center/.test(sh), "toolbar row centred");
  assert(/fe-menu-compact|fe-left :is/.test(sh) || /max-width:\s*100%/.test(sh), "compact menus");
});
Deno.test("BUG53: the bug icon sits in the navbar's row at the same height as the other icons", async () => {
  const fr = await Deno.readTextFile(new URL("../../shared/frame.css", import.meta.url));
  assert(/quarto-navbar-tools-item\s*\{[^}]*align-items:\s*center/.test(fr) && /\.beta-btn\s*\{[^}]*position:\s*static/.test(fr), "bug icon in the row");
});
