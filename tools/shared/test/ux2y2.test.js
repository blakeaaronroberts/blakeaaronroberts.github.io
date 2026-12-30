// UX2Y2: rules ui.css must keep for .ui-input, the [data-tip] tooltip and the floating bar.
const assert = (c, m) => { if (!c) throw new Error(m || "assert"); };
const css = Deno.readTextFileSync(new URL("../ui.css", import.meta.url));
Deno.test("ui-input shares the ui-field rules", () => {
  for (const sel of [".ui-input,", ".ui-input::placeholder", ".ui-input:hover", ".ui-input:focus", ".ui-input:disabled", '.ui-input[aria-invalid="true"]']) assert(css.includes(sel), sel);
});
Deno.test("data-tip tooltip and floating bar", () => {
  assert(css.includes("[data-tip]::after") && css.includes("content: attr(data-tip)"));
  assert(!css.includes("ui-tipped"), "no opt-in class");
  assert(/\.ui-floatbar \{[^}]*var\(--ui-shadow-float\)/.test(css));
});
Deno.test("one tooltip implementation: no per-tool tip code or ui-input copy", () => {
  const rd = (p) => Deno.readTextFileSync(new URL(p, import.meta.url));
  assert(!/export function tooltips/.test(rd("../../schematic-editor/src/tourui.js")), "schematic JS tooltip removed");
  assert(!/\.fe-tip/.test(rd("../../schematic-editor/editor.css").replace(/\.fe-tip-target/g, "")), "fe-tip css removed");
  assert(!/\.if \.ui-input\s*\{[^}]*background/.test(rd("../../interface-definition/src/interface-definition.css")), "interface-definition ui-input copy removed");
});
