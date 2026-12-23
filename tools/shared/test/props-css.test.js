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
Deno.test("SHELL5 grid, dock-left push: R F g S g P, props outermost", () => {
  assert(rule(R + " {").includes("grid-template-columns: var(--fe-rail-w) var(--fe-fly) var(--fe-grip) minmax(0, 1fr) var(--fe-pgrip) var(--fe-props)"));
  assert(rule(R + " .fe-right[data-open]").includes("grid-column: 6"), "props col 6");
  assert(rule(R + ' .fe-resizer[data-resize="right"]').includes("grid-column: 5"), "props grip col 5");
  assert(rule(R + '[data-push="yes"] .fe-stack').includes("grid-column: 4 / 5"), "stack col 4 alone on push");
});
Deno.test("SHELL5 grid, dock-left no push: the stack spans every column, F and P overlay", () => {
  assert(rule(R + " .fe-stack").includes("grid-column: 1 / -1"));
});
Deno.test("SHELL5 grid, dock-right push: S g P g F R, rail far right, props between stack and flyout", () => {
  assert(rule(R + '[data-dock="right"] {').includes("minmax(0, 1fr) var(--fe-pgrip) var(--fe-props) var(--fe-grip) var(--fe-fly) var(--fe-rail-w)"));
  assert(rule(R + '[data-dock="right"] .fe-rail').includes("grid-column: 6"), "rail col 6");
  assert(rule(R + '[data-dock="right"] .fe-left[data-float="docked"]').includes("grid-column: 5"), "flyout col 5");
  assert(rule(R + '[data-dock="right"] .fe-right[data-open]').includes("grid-column: 3"), "props col 3");
  assert(rule(R + '[data-dock="right"] .fe-resizer[data-resize="right"]').includes("grid-column: 2"), "props grip col 2");
  assert(rule(R + '[data-dock="right"][data-push="yes"] .fe-stack').includes("grid-column: 1 / 2"), "stack col 1 alone on push");
});
Deno.test("SHELL5 grid, dock-right no push: the stack runs under F and P (S R)", () => {
  assert(rule(R + '[data-dock="right"] .fe-stack').includes("grid-column: 1 / 6"));
});
Deno.test("SHELL5 grid, props closed: tracks are 0px and pane and grip are not drawn (today's grid)", () => {
  assert(rule(R + " {").includes("--fe-props: 0px") && rule(R + " {").includes("--fe-pgrip: 0px"));
  assert(rule(R + '[data-props="open"][data-float="docked"]').includes("--fe-props: min(var(--fe-right-width, 15rem), 70%)"));
  assert(css.includes(".fe-right:not([data-open])") && css.includes(':not([data-props="open"]) .fe-resizer[data-resize="right"]'));
});
Deno.test("SHELL5 grid: the moved block holds no literal colour", () => {
  const block = css.split("\n").filter((l) => l.includes(R) || l.includes("fe-fly-head")).join("\n");
  assert(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(block), "literal colour");
});
