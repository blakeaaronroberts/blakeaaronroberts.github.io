// UX5: static check that the K-map CSS lets grid children shrink at 375px (no fixed-width overflow).
const css = await Deno.readTextFile(new URL("../src/kmap.css", import.meta.url));
const assert = (x, m) => { if (!x) throw new Error(m); };
Deno.test("K-map CSS: grid children can shrink at narrow widths", () => {
  assert(/\.km-ctl > \*[^{]*\{[^}]*min-width:\s*0/.test(css), "km-ctl children need min-width:0");
  assert(/\.km-legend li > \*[^{]*\{[^}]*max-width:\s*100%/.test(css), "legend children need max-width:100%");
  assert(/\.km-svg \{[^}]*max-width:\s*100%/.test(css), "svg needs max-width:100%");
});
