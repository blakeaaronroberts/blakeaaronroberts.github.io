// UX2T: timing CSS uses the focus role and md radius on fields; no accent focus rings.
const css = Deno.readTextFileSync(new URL("../src/timing.css", import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
Deno.test("UX2T: focus ring is the focus role", () => {
  assert(!/outline:[^;]*var\(--role-accent\)/.test(css), "accent outline left");
});
Deno.test("UX2T: fields use md radius", () => {
  assert(/\.td-add-name \{[^}]*--ui-r-md/.test(css), "td-add-name");
  assert(/\.td-inplace \{[^}]*--ui-r-md/.test(css), "td-inplace");
});
