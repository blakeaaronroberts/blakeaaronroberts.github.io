// UX2SL: slides use shared ui-select and floating labels, focus role, md radius.
const read = (u) => Deno.readTextFileSync(new URL(u, import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
Deno.test("UX2SL: no native selects left in the app", () => {
  assert(!/<select/.test(read("../src/app.js")), "native select");
  for (const a of ["data-bg", "data-fg", "data-emoji", "data-theme"]) assert(read("../src/app.js").includes(`"${a}": ""`), a);
});
Deno.test("UX2SL: text fields float labels", () => {
  const a = read("../src/app.js");
  assert(a.includes("syncFloat") && a.includes("ui-float-text"), "float");
});
Deno.test("UX2SL: css focus role and md radius", () => {
  const c = read("../slides.css");
  assert(c.includes("var(--role-focus)") && !c.includes("--ui-r-sm"), "css");
});
