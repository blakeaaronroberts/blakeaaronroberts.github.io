// The form-page sheet (tools/shared/form-card.css): its classes exist and it uses tokens only. Each page that loads it tests its own load order.
const assert = (c, m) => { if (!c) throw new Error(m || "assert"); };
const rd = (p) => Deno.readTextFileSync(new URL(p, import.meta.url));
const css = rd("../form-card.css");

Deno.test("IFSTYLE: form-card.css defines the shared form-page classes", () => {
  for (const sel of [".ui-form,", ".ui-form-pane", ".ui-form-card {", ".ui-form-card > section", ".ui-form :is(h2, h3)", ".ui-form .ui-note", ".ui-form-empty",
    ".ui-form .ui-input {", ".ui-form .ui-float .ui-input", ".ui-form .ui-select", ".ui-form .ui-btn:not(.is-primary):not(.is-quiet)", ".ui-form .ui-btn:disabled",
    ".ui-chips {", ".ui-chips .ui-btn", ".ui-chips-head, .ui-form-label", ".ui-form-more > summary", '.fe[data-fit="narrow"] .ui-form', '.fe[data-fit="narrow"] .ui-form-card']) assert(css.includes(sel), sel);
});

Deno.test("IFSTYLE: tokens only; no colour literal, border or glyph content", () => {
  assert(!/#[0-9a-f]{3,8}\b/i.test(css), "colour literal");
  assert(!/(^|[\s;{])border(-[a-z]+)?: *(?! |0\b|none)/m.test(css.replace(/border-radius[^;]*;/g, "")), "a border");
  assert(!/content:\s*"/.test(css), "glyph content");
  assert(/var\(--role-raised\)/.test(css) && /var\(--role-sunken\)/.test(css), "role tokens");
});

Deno.test("DOCSTYLE: one shared sticky chip panel, static on narrow layouts", () => {
  assert(/\.ui-chips\.is-sticky \{[^}]*position: sticky/.test(css), "sticky");
  assert(/\[data-fit="narrow"\] \.ui-chips\.is-sticky \{[^}]*position: static/.test(css), "narrow static");
});
