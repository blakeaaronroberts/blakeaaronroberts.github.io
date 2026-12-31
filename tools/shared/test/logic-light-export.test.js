// A logic output saved or exported while the site is dark carries the light colours (SLIDES2 S2i).
import { inLight } from "../src/logic/output.js";

const assert = (condition, message) => { if (!condition) throw new Error(message ?? "assertion failed"); };
const classes = (...names) => {
  const set = new Set(names);
  return { contains: (n) => set.has(n), toggle: (n, on) => { if (on) set.add(n); else set.delete(n); } };
};

Deno.test("inLight runs with the light classes and sheets, then puts the page back", () => {
  const attrs = { "data-bs-theme": "dark", "data-canvas": "dark" }, sheet = { disabled: false }, added = [];
  const body = { classList: classes("quarto-dark"), offsetWidth: 0 };
  const doc = {
    body,
    documentElement: { getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; } },
    querySelectorAll: () => [{ sheet }],
    createElement: () => ({ remove() { added.pop(); } }),
    head: { append: (e) => added.push(e) },
  };
  const state = () => `${body.classList.contains("quarto-dark")} ${body.classList.contains("quarto-light")} ${attrs["data-bs-theme"]} ${attrs["data-canvas"]} ${attrs["data-shell-theme"]} ${sheet.disabled}`;
  const before = state();
  let during = "";
  assert(inLight(doc, () => { during = state(); return 7; }) === 7);
  assert(during === "false true light light light true", during);
  assert(state() === before && !added.length, state());
  try { inLight(doc, () => { throw new Error("x"); }); } catch { /* expected */ }
  assert(state() === before && !added.length, "restored after a throw");
});
