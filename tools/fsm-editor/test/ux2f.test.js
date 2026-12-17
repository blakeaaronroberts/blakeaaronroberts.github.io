// UX2F: fsm editor UX2 look: floating-label pane fields, focus role, md radius, flat cards, float-field.css linked.
const read = (u) => Deno.readTextFileSync(new URL(u, import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
import { floatInput } from "../src/floatpane.js";
Deno.test("UX2F: pane field is a visible label around the input, no placeholder text", () => {
  const h = floatInput("Name", "name");
  assert(/^<label class="ui-label ui-float/.test(h) && h.includes('<span class="ui-float-text">Name</span>'), "label");
  assert(h.includes('data-field="name"') && h.includes('placeholder=" "'), "field");
});
Deno.test("UX2F: config uses floating fields, qmd links float-field.css", () => {
  assert(read("../src/config.js").includes("floatInput(\"Name\""), "config");
  assert(read("../index.qmd").includes("float-field.css"), "qmd");
});
Deno.test("UX2F: css uses focus role, md radius, no accent ring or ink borders", () => {
  const c = read("../src/fsm-editor.css");
  assert(c.includes("var(--role-focus)") && c.includes("var(--ui-r-md)"), "tokens");
  assert(!/role-accent|role-ink\)/.test(c.replace(/color: var\(--role-ink\)/g, "")), "no accent/ink border");
});
