// REV2b-S2: Slides loads MathJax only through the shared loader, which pins a version and sets integrity + crossorigin.
import { MATHJAX_URL, MATHJAX_SRI } from "../../schematic-editor/src/mathjax.js";
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };
const read = (u) => Deno.readTextFile(new URL(u, import.meta.url));
Deno.test("MathJax URL is version-pinned and has a SHA-384 hash that scripts/third-party.json holds", async () => {
  assert(/@\d+\.\d+\.\d+\//.test(MATHJAX_URL), MATHJAX_URL);
  assert(/^sha384-[A-Za-z0-9+/]{64}$/.test(MATHJAX_SRI), MATHJAX_SRI);
  const table = JSON.parse(await read("../../../scripts/third-party.json")).scripts;
  assert(table[MATHJAX_URL] === MATHJAX_SRI, "third-party.json differs");
});
Deno.test("the shared loader sets integrity and crossOrigin; Slides adds no script tag of its own", async () => {
  const loader = await read("../../shared/src/editor/typeset.js");
  assert(/\.integrity\s*=\s*MATHJAX_SRI/.test(loader) && /\.crossOrigin\s*=\s*"anonymous"/.test(loader), "loader lacks SRI");
  for (const f of ["app.js", "deck.js", "figures.js", "outputs.js"]) {
    const t = await read(`../src/${f}`);
    assert(!/createElement\(\s*["']script/.test(t) && !/mathjax@|cdn\.jsdelivr/.test(t), `${f} loads a script itself`);
  }
});
