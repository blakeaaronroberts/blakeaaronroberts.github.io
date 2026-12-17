// UX2B: block diagram UX2 look. Float-field CSS linked, role focus, md radius, no ink borders, no own text inputs to float.
const read = (u) => Deno.readTextFileSync(new URL(u, import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
Deno.test("UX2B: qmd links the shared float-field.css", () => {
  assert(/\.\.\/shared\/src\/editor\/float-field\.css/.test(read("../index.qmd")), "float-field.css link");
});
Deno.test("UX2B: CSS uses focus role, md radius, no ink borders or accent bars", () => {
  const css = read("../src/block-diagram.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert(/var\(--role-focus\)/.test(css) && !/--role-accent/.test(css), "focus role");
  assert(/var\(--ui-r-md\)/.test(css) && !/--ui-r-sm/.test(css), "md radius");
  assert(!/border(-left|-top)?:\s*[1-9]\d*px[^;]*--role-ink/.test(css), "no ink borders");
});
Deno.test("UX2B: block diagram source builds no text inputs of its own (labels float via the shared shell)", () => {
  for (const f of ["config.js", "index.js", "views.js", "draw.js"]) assert(!/createElement\("(input|textarea)"\)[^;]*type:\s*"text"/.test(read(`../src/${f}`)), f);
});
