// SHELL5 step 3: the grid in editor-shell.css for the properties pane, one test per row of the plan's table. CSS text only.
const css = await Deno.readTextFile(new URL("../editor-shell.css", import.meta.url));
const editor = await Deno.readTextFile(new URL("../../schematic-editor/editor.css", import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const rule = (sel) => css.split("\n").find((l) => l.startsWith(sel)) ?? "";
const R = ".fe:not([data-sheet])[data-rail]";

Deno.test("SHELL5 grid: the rail grid moved out of the Schematic css into the shared css", () => {
  assert(!editor.includes("--fe-rail-w"), "editor.css still has the rail grid");
  assert(rule(R + " {").includes("--fe-rail-w: 0px"), "shared has it");
});
const PANES = (r) => `${r} .fe-right[data-open], ${r} .fe-left[data-float="docked"]`, GRIPS = " .fe-resizer";
Deno.test("BDHOT1 grid, docked left: R F g S; both panes take the one pane track, both grips the one grip track", () => {
  assert(rule(R + " {").includes("grid-template-columns: var(--fe-rail-w) var(--fe-fly) var(--fe-grip) minmax(0, 1fr)"));
  assert(rule(PANES(R)).includes("grid-column: 2"), "panes col 2");
  assert(rule(R + GRIPS).includes("grid-column: 3"), "grips col 3");
  assert(rule(R + " .fe-stack").includes("grid-column: 1 / -1"), "no push: the stack spans");
  assert(rule(R + '[data-push="yes"] .fe-stack').includes("grid-column: 4 / 5"), "push: the stack alone");
});
Deno.test("BDHOT1 grid, docked right: S g F R; the same two tracks, mirrored", () => {
  const D = R + '[data-dock="right"]';
  assert(rule(D + " {").includes("minmax(0, 1fr) var(--fe-grip) var(--fe-fly) var(--fe-rail-w)"));
  assert(rule(PANES(D)).includes("grid-column: 3"), "panes col 3");
  assert(rule(D + GRIPS).includes("grid-column: 2"), "grips col 2");
  assert(rule(D + " .fe-stack").includes("grid-column: 1 / 4"), "no push");
  assert(rule(D + '[data-push="yes"] .fe-stack').includes("grid-column: 1 / 2"), "push");
});
Deno.test("BDHOT1 grid: the open pane sizes the track; Selection closed draws no pane and no grip", () => {
  assert(rule(R + '[data-props="open"][data-float="docked"]').includes("--fe-fly: var(--fe-right-width, fit-content(18rem)); --fe-grip: 6px"));
  assert(css.includes(".fe-right:not([data-open])") && css.includes(':not([data-props="open"]) .fe-resizer[data-resize="right"]'));
  assert(!css.includes("--fe-props") && !css.includes("--fe-pgrip"), "no second pane track is left");
});
Deno.test("SHELL5 grid: the moved block holds no literal colour", () => {
  const block = css.split("\n").filter((l) => l.includes(R) || l.includes("fe-fly-head")).join("\n");
  assert(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(block), "literal colour");
});
