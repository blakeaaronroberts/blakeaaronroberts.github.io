// BD3: in the Workbench the host docks the editor's panes into its rail, outside the .bd root. No rule that styles
// a pane's contents may depend on a .bd ancestor, or the shape tiles lose their layout there.
const assert = (c, m) => { if (!c) throw new Error(m ?? "assertion failed"); };

Deno.test("pane rules do not need the .bd root (docked panes live outside it)", async () => {
  const css = await Deno.readTextFile(new URL("../src/block-diagram.css", import.meta.url));
  const bad = css.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map((r) => r.split("{")[0].trim()).filter((s) => /(^|,\s*)\.bd\s+\.fe-(pane|symbols|sym)/.test(s));
  assert(bad.length === 0, `rooted pane selectors: ${bad.join(" | ")}`);
  assert(/\.bd-art/.test(css), "tile art is styled");
});

Deno.test("the shell spec is openable (the rail shows Open; the open command picks a file)", async () => {
  const { config } = await import("../src/config.js");
  assert(config.shell.openable === true, "shell.openable");
  assert(config.buttons.some?.((b) => b.id === "open") ?? true, "open command exists");
});

Deno.test("BD3: tiles use the shared role tokens, no raw colours, and show the placing tile pressed", async () => {
  const css = (await Deno.readTextFile(new URL("../src/block-diagram.css", import.meta.url))).replace(/\/\*[\s\S]*?\*\//g, "");
  assert(!/#[0-9a-f]{3,8}\b|rgb\(|color-mix/i.test(css), "raw colour");
  assert(/var\(--role-surface\)/.test(css) && /aria-pressed="true"/.test(css), "hover and pressed tokens");
  assert(/\.bd-art/.test(css) && /\.fe-part:has\(\.bd-art\) \.fe-label|\.fe-part-label|font-size/.test(css), "tile label sized");
});
