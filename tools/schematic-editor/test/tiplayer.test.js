// SCHLAYOUT step 1: the Export button's tooltip drew behind the canvas. The button sits in the toolbar's sticky last group
// (shell.css: z-index 1), which tied with .fe-sec (z-index 1, later in the DOM), so the stage painted over its tip.
// The toolbar now owns a stacking context above every layer of the editor body, so any toolbar tip or menu is on top.
import { assert } from "./helpers.js";

const read = (p) => Deno.readTextFile(new URL(p, import.meta.url));
const editor = await read("../editor.css"), shell = await read("../../shared/editor-shell.css");
const rule = (css, sel) => (css.match(new RegExp("^" + sel.replace(/[.[\]"=>():]/g, "\\$&") + " \\{([^}]*)\\}", "m")) ?? [])[1] ?? "";
const z = (body) => Number((body.match(/z-index: (\d+)/) ?? [])[1] ?? NaN);

Deno.test("toolbar: own stacking context in the editor root", () => {
  const bar = rule(editor, ".fe > .fe-toolbar");
  assert(/position: relative/.test(bar), "positioned so z-index applies");
  assert(Number.isFinite(z(bar)), "has a z-index");
});

Deno.test("toolbar: above every body layer (stage, rail, docked pane, resizer, sheet)", () => {
  const bar = z(rule(editor, ".fe > .fe-toolbar"));
  const layers = [
    z(rule(editor, ".fe-sec")) || 1,
    z(rule(editor, ".fe-divider")),
    z(rule(shell, '.fe:not([data-sheet])[data-rail] .fe-rail')),
    z(rule(shell, '.fe:not([data-sheet])[data-rail] .fe-left[data-float="docked"]')),
    z(rule(shell, '.fe:not([data-sheet])[data-rail] .fe-resizer[data-resize="left"]')),
    ...[...shell.matchAll(/\.fe-left\[data-float="sheet"\] \{[^}]*z-index: (\d+)/g)].map((m) => Number(m[1])),
  ].filter(Number.isFinite);
  assert(layers.length >= 5, "found the body layers");
  for (const l of layers) assert(bar > l, `toolbar ${bar} above ${l}`);
});

Deno.test("toolbar: Export button still carries its tip", async () => {
  const app = (await read("../src/app.js")) + (await read("../src/toolbar.js"));   // PERF2: buttons moved to toolbar.js
  assert(/fe-export" data-cmd="export" data-tip="/.test(app));
});
