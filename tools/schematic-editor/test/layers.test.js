// SCHLAYOUT3: the toolbar's layer (editor.css) is above every body layer inside .fe, the phone sheet (editor-shell.css) included,
// so a toolbar menu or tip is never drawn behind a pane. Read from the CSS itself; no browser needed.
import { assert } from "./helpers.js";

const read = (rel) => Deno.readTextFileSync(new URL(rel, import.meta.url));
const editor = read("../editor.css"), shell = read("../../shared/editor-shell.css");

Deno.test("the toolbar's z-index is above the sheet pane, the rail, the docked pane and the tab bar", () => {
  const toolbar = Number(/\.fe > \.fe-toolbar \{[^}]*z-index: (\d+)/.exec(editor)?.[1]);
  const sheet = Number(/\.fe-left\[data-float="sheet"\] \{[^}]*z-index: (\d+)/.exec(shell)?.[1]);
  assert(Number.isFinite(toolbar) && Number.isFinite(sheet), "both rules were found");
  assert(toolbar > sheet, `toolbar ${toolbar} over sheet ${sheet}`);
  for (const sel of [".fe-rail {", '.fe-left[data-float="docked"] {', ".fe-tabbar {"]) {
    const line = (editor + "\n" + shell).split("\n").find((l) => l.includes(sel) && /z-index: \d+/.test(l));
    const z = /z-index: (\d+)/.exec(line ?? "")?.[1];
    assert(z !== undefined && Number(z) < toolbar, `${sel} z-index ${z} is under the toolbar ${toolbar}`);
  }
});
