// BUG28b: the shell follows the Quarto light/dark toggle: initial state, body-class flips, storage events.
import { followSiteTheme, isDark } from "../src/theme.js";
const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };

function page({ cls = [], stored = null } = {}) {
  const classes = new Set(cls), attrs = {}, store = { "quarto-color-scheme": stored };
  const links = [{ rel: "disabled-stylesheet", classList: { contains: () => true } }, { rel: "stylesheet", classList: { contains: () => false } }];
  let observer = null, onStorage = null;
  const doc = {
    body: { classList: { contains: (c) => classes.has(c), toggle: (c, on) => { on ? classes.add(c) : classes.delete(c); observer?.(); } } },
    documentElement: { dataset: {}, setAttribute: (k, v) => { attrs[k] = v; } },
    querySelectorAll: (q) => links,
  };
  const win = { localStorage: { getItem: (k) => store[k] }, addEventListener: (t, f) => { if (t === "storage") onStorage = f; }, MutationObserver: class { constructor(f) { observer = f; } observe() {} disconnect() {} } };
  return { doc, win, attrs, links, classes, store, flip: (c) => { classes.clear(); classes.add(c); observer(); }, storage: (v) => onStorage({ key: "quarto-color-scheme", newValue: v }) };
}

Deno.test("BUG28b: initial state comes from the body class, else storage", () => {
  assert(isDark(page({ cls: ["quarto-dark"] })) === true);
  assert(isDark(page({ stored: "alternate" })) === true);
  assert(isDark(page({ stored: "default" })) === false);
  const p = page({ stored: "alternate" }); followSiteTheme(p);
  assert(p.attrs["data-shell-theme"] === "dark" && p.links[0].rel === "stylesheet" && p.links[1].rel === "stylesheet");
});

Deno.test("BUG28b: flipping the toggle class changes the shell tokens and stylesheets", () => {
  const p = page({ cls: ["quarto-light"] }); followSiteTheme(p);
  assert(p.attrs["data-bs-theme"] === "light" && p.links[0].rel === "disabled-stylesheet");
  p.flip("quarto-dark");
  assert(p.attrs["data-bs-theme"] === "dark" && p.attrs["data-shell-theme"] === "dark" && p.links[0].rel === "stylesheet" && p.links[1].rel === "stylesheet");
  p.flip("quarto-light");
  assert(p.attrs["data-shell-theme"] === "light" && p.links[1].rel === "stylesheet");
});

Deno.test("BUG28b: a storage event from another page flips the shell", () => {
  const p = page({ cls: ["quarto-light"] }); followSiteTheme(p);
  p.storage("alternate"); assert(p.attrs["data-shell-theme"] === "dark" && p.classes.has("quarto-dark"));
  p.storage("default"); assert(p.attrs["data-shell-theme"] === "light" && p.classes.has("quarto-light"));
});

Deno.test("BUG29: site dark + canvas light, chrome, fields and ink agree", async () => {
  const { setTheme } = await import("../src/theme.js");
  const p = page({ cls: ["quarto-dark"] });
  setTheme({ site: true, canvas: false }, p);
  assert(p.attrs["data-canvas"] === "light" && p.attrs["data-shell-theme"] === "light", "one attribute pair");
  setTheme({ site: true }, p);
  assert(p.attrs["data-canvas"] === "dark" && p.attrs["data-shell-theme"] === "dark" && p.classes.has("quarto-dark"));
});

Deno.test("BUG32: the light sheet is never disabled (Quarto layers dark on it), so the flip back needs no re-fetch", () => {
  const p = page({ cls: ["quarto-light"] }); followSiteTheme(p);
  const states = [];
  for (const c of ["quarto-dark", "quarto-light", "quarto-dark", "quarto-light"]) { p.flip(c); states.push(p.links.map((l) => l.rel).join("|")); }
  assert(states.every((s) => s.split("|")[1] === "stylesheet"), `primary sheet stayed enabled: ${states.join(" ; ")}`);
  assert(states[0].split("|")[0] === "stylesheet" && states[1].split("|")[0] === "disabled-stylesheet", "alternate follows the mode");
});
