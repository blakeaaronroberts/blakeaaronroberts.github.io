// BUG21: the shared editor shell follows the site's light/dark switch, on first load and on toggle.
import { startEmbed } from "../src/embed.js";

const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };
const read = (p) => Deno.readTextFile(new URL(`../../../${p}`, import.meta.url));

Deno.test("BUG21: in dark mode the editor core's drawing stage reads the dark figure roles", async () => {
  const css = await read("tools/shared/editor-shell.css");
  const rule = css.match(/\[data-canvas="dark"\] \.fe-editor \.fe-stage \{([^}]*)\}/)?.[1] ?? "";
  for (const r of ["ink", "background", "grid", "accent", "high", "flow", "highlight", "unknown", "floating"]) assert(rule.includes(`--fig-${r}: var(--fig-dark-${r});`), r);
  assert(/--fig-muted:/.test(rule) && /--fig-rule:/.test(rule), "muted and rule");
  for (const p of ["block-diagram", "fsm-editor", "interface-definition"]) assert((await read(`tools/${p}/index.qmd`)).includes("../shared/editor-shell.css"), p);
  assert((await read("tools/shared/src/editor/editor.js")).includes('const classes = ["fe-editor"'), "the stage's ancestor class");
});

function frame({ dark = false, forced } = {}) {
  const listeners = {}, state = { dark, toggles: 0 }, sheet = { rel: "disabled-stylesheet" };
  const win = {
    location: { search: "?embed", href: "https://example.org/tools/fsm-editor/?embed" },
    MutationObserver: class { observe() {} }, addEventListener: (t, f) => { listeners[t] = f; },
  };
  win.parent = win;
  const doc = {
    readyState: "complete",
    body: { classList: { toggle: (c, on) => { if (c === "quarto-dark") { state.dark = on; state.toggles++; } } } },
    documentElement: { classList: { add() {} }, dataset: forced ? { embedTheme: forced } : {} },
    querySelectorAll: (q) => (q.startsWith("link") ? [sheet] : []),
  };
  startEmbed("fsm-editor", { win, doc });
  return { state, sheet, store: (newValue, key = "quarto-color-scheme") => listeners.storage?.({ key, newValue }) };
}

Deno.test("BUG21: an embedded tool follows the embedding page's switch", () => {
  const f = frame();
  f.store("alternate"); assert(f.state.dark && f.sheet.rel === "stylesheet", "to dark");
  f.store("default"); assert(!f.state.dark && f.sheet.rel === "disabled-stylesheet", "back to light");
  f.store("alternate", "other"); assert(!f.state.dark, "another key is ignored");
});

Deno.test("BUG21: ?theme= pins an embed's colours", () => {
  const f = frame({ forced: "light" });
  f.store("alternate"); assert(f.state.toggles === 0);
});
