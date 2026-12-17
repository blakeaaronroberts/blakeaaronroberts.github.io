// UX2D-G: the page links the shared float-field stylesheet.
Deno.test("doc-generator page links float-field.css", () => {
  const q = Deno.readTextFileSync(new URL("../index.qmd", import.meta.url));
  if (!/^\s*-\s*\.\.\/shared\/src\/editor\/float-field\.css\s*$/m.test(q)) throw new Error("float-field.css not linked");
});
