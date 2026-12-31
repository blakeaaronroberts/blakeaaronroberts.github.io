// STAB2, check 28: the LaTeX and Markdown switches are named with the text they show ("TeX: copy as LaTeX").
Deno.test("STAB2: a copy switch's name starts with its visible text", async () => {
  const src = await Deno.readTextFile(new URL("../src/output-actions.js", import.meta.url));
  if (!src.includes('setAttribute("aria-label", fill(OUTPUT.copyAs, { text, label: OUTPUT_FORMATS[kind].label }))')) throw new Error("the name does not start with the text");
});
