// WBFX1: the workbench tab bar is crisp: whole pixels, no weight swap, no glow, tokens only.
import { assert } from "./helpers.js";

const css = await Deno.readTextFile(new URL("../editor.css", import.meta.url));
const rule = (sel) => (css.match(new RegExp("^" + sel.replace(/[.[\]"=]/g, "\\$&") + " \\{([^}]*)\\}", "m")) ?? [])[1] ?? "";

Deno.test("tab bar: whole-pixel sizes, no fractional rem padding", () => {
  const tab = rule(".fe-tab");
  assert(/padding: 0 14px/.test(tab), "padding in px");
  assert(!/\d\.\d+rem/.test(tab), "no fractional rem");
  assert(/-webkit-font-smoothing: auto/.test(tab), "native smoothing, not the thin antialiased");
});
Deno.test("tab bar: icons a hair bigger than 16px", () => {
  assert(/width: 18px; height: 18px/.test(rule(".fe-tab-icon")));
});
Deno.test("tab bar: selected tab is a 1px ink rule, no weight change, no blur", () => {
  const sel = rule('.fe-tab[aria-selected="true"]');
  assert(/inset 0 -1px 0 var\(--role-ink\)/.test(sel));
  assert(!/font-weight/.test(sel) && !/text-shadow|blur|filter/.test(sel));
});
