// BUG43: loading bar uses the accent role; the start preview follows the site theme; palette tiles have room around the symbol.
import { assert } from "./helpers.js";

const css = await Deno.readTextFile(new URL("../editor.css", import.meta.url));
const rule = (sel) => { const i = css.split("\n").findIndex((l) => l.startsWith(sel + " {")); if (i < 0) return ""; const from = css.split("\n").slice(i).join("\n"); return from.slice(from.indexOf("{") + 1, from.indexOf("}")); };

Deno.test("BUG43: the loading bar is the accent role, thick enough to read", () => {
  const r = rule(".fe-sk-progress i");
  assert(/background:\s*var\(--role-accent/.test(r), r);
  assert(/height:\s*3px/.test(rule(".fe-sk-progress")), "3px");
  assert(!/#[0-9a-f]{3,6}\b/i.test(r), "no literal colour");
});

Deno.test("BUG43: the start preview follows the site's roles, light and dark", () => {
  assert(/background:\s*var\(--role-background\)/.test(rule(".fe-start-preview")), "preview paper is the site background");
  assert(/body\.quarto-dark \.fe-start-preview img\s*\{[^}]*filter:\s*invert/.test(css), "dark inverts the figure's ink");
});

Deno.test("BUG43: a palette tile has room around its symbol", () => {
  assert(/padding:\s*\.7rem \.5rem \.5rem/.test(rule(".fe-part")), "tile padding");
  assert(/padding:\s*\.3rem/.test(rule(".fe-thumb")) && /box-sizing:\s*border-box/.test(rule(".fe-thumb")), "thumb inset");
});

Deno.test("BUG44: a module tool in a Workbench tab shows no second toolbar or status bar", () => {
  const r = css.split("\n").find((l) => /^\.fe \.fe-modsec \.fe > :is\(.*fe-toolbar.*fe-statusbar.*\) \{ display: none !important; \}/.test(l));
  assert(r, "nested toolbar and status bar are hidden");
});
