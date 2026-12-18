const assert = (c, m) => { if (!c) throw new Error(m || "assert"); };
const css = Deno.readTextFileSync(new URL("../ui.css", import.meta.url));
Deno.test("ui-input shares the ui-field rules", () => {
  for (const sel of [".ui-input,", ".ui-input::placeholder", ".ui-input:hover", ".ui-input:focus", ".ui-input:disabled", '.ui-input[aria-invalid="true"]']) assert(css.includes(sel), sel);
});
Deno.test("data-tip tooltip and floating bar", () => {
  assert(css.includes(".ui-tipped[data-tip]::after") && css.includes("content: attr(data-tip)"));
  assert(/\.ui-floatbar \{[^}]*var\(--ui-shadow-float\)/.test(css));
});
