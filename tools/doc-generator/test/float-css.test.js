// UX2D-G: the page links the shared float-field stylesheet.
Deno.test("doc-generator page links float-field.css", () => {
  const q = Deno.readTextFileSync(new URL("../index.qmd", import.meta.url));
  if (!/^\s*-\s*\.\.\/shared\/src\/editor\/float-field\.css\s*$/m.test(q)) throw new Error("float-field.css not linked");
});

// DOCFIG: the corporate look takes every colour and font from theme tokens; none is hard-coded.
Deno.test("doc-generator css has no literal colours or fonts; every var() is a role/ui theme token", () => {
  const css = Deno.readTextFileSync(new URL("../src/doc-generator.css", import.meta.url)).replace(/\/\*[\s\S]*?\*\//g, "");
  const bad = css.match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|font-family\s*:(?!\s*var\()/g);
  if (bad) throw new Error(`off-theme literals: ${bad.join(", ")}`);
  for (const [, t] of css.matchAll(/var\((--[a-z0-9-]+)/g)) if (!/^--(role|ui)-/.test(t)) throw new Error(`not a theme token ${t}`);
});
