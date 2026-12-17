// UX2H: schematic editor UX2 look. Focus role, md radius, floating fields in the pane, shared selects, float-field.css linked.
const read = (u) => Deno.readTextFileSync(new URL(u, import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
Deno.test("UX2H: editor.css focus uses the focus role, no accent ring", () => {
  const css = read("../editor.css");
  assert(!/outline: 2px solid var(--role-accent)/.test(css.replace(/^.*is-custom.*$/m, "")), "accent ring left");
  assert(css.includes(".fe :focus-visible { outline: 2px solid var(--role-focus)"), "focus role");
});
Deno.test("UX2H: pane floats override the compact row layout and use md radius", () => {
  const css = read("../editor.css");
  assert(/.fe-props [^{]*ui-float[^{]*\{[^}]*display: block/.test(css), "float layout");
  assert(/.fe-props [^{]*ui-float[^{]*\{[^}]*height: 52px/.test(css), "float height");
  assert(css.includes("var(--ui-r-md)"), "md radius");
  assert(/\.fe-part:hover \{ background: var\(--role-hover\)/.test(css), "SYS1 hover fill");
});
Deno.test("UX2H: float-field.css is linked, no native select remains", () => {
  assert(read("../index.qmd").includes("../shared/src/editor/float-field.css"), "qmd link");
  for (const f of ["../src/app.js", "../src/svpanel.js"]) assert(!/<select\b|createElement\(["']select/.test(read(f)), f);
});
