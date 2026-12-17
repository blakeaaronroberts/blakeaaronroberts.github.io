// Specimen page against the UX2 rules. Static checks of index.qmd. No browser.
const src = Deno.readTextFileSync(new URL("../index.qmd", import.meta.url));
const assert = (c, m) => { if (!c) throw new Error(m); };

Deno.test("no native select", () => assert(!/<select/i.test(src), "native <select> present"));
Deno.test("select is ui-select", () => assert(/createUiSelect|data-ui-select/.test(src), "ui-select missing"));
Deno.test("floating labels", () => {
  assert(src.includes("float-field.css"), "float-field.css not loaded");
  assert(/floatField/.test(src), "floatField not used");
  assert(!/class="ui-err"/.test(src), "loose error paragraph; use setFieldError");
});
Deno.test("icon-only buttons carry data-tip equal to aria-label", () => {
  for (const m of src.matchAll(/<button[^>]*is-icon[^>]*>/g)) {
    const a = /aria-label="([^"]+)"/.exec(m[0])?.[1], t = /data-tip="([^"]+)"/.exec(m[0])?.[1];
    assert(a && a === t, `tip mismatch: ${m[0]}`);
  }
});
Deno.test("pane close is the close icon, 'Close pane'", () => {
  assert(!/Hide controls/.test(src) && /aria-label="Close pane"[^>]*><i data-icon="close"/.test(src), "pane close");
});
Deno.test("on-scale spacing in the page's own css", () => {
  const css = src.slice(src.indexOf("<style>"), src.indexOf("</style>"));
  assert(!/\b(2|6|3)px\b/.test(css), "off-scale px in css");
  assert(!/-6px/.test(src), "off-scale inline px");
  assert(/#spec > section \{ margin: 0 0 40px/.test(css), "section gap 40");
  assert(/max-width: 720px/.test(css), "prose 720");
});
Deno.test("state glyph text replaced by icons", () => assert(!/&#10003;|&#10007;/.test(src), "glyph text"));
