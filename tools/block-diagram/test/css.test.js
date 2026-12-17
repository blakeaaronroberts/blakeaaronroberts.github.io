// BD3: in the Workbench the host docks the editor's panes into its rail, outside the .bd root. No rule that styles
// a pane's contents may depend on a .bd ancestor, or the shape tiles lose their layout there.
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("pane rules do not need the .bd root (docked panes live outside it)", async () => {
  const css = await Deno.readTextFile(new URL("../src/block-diagram.css", import.meta.url));
  const bad = css.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map((r) => r.split("{")[0].trim()).filter((s) => /(^|,\s*)\.bd\s+\.fe-(pane|symbols|sym)/.test(s));
  assert(bad.length === 0, `rooted pane selectors: ${bad.join(" | ")}`);
  assert(/\.bd-art/.test(css), "tile art is styled");
});
