// SHELL1.12: polish of the shared editor shell. CSS lint (roles only), role contrast in light and dark read from the theme files (no browser),
// empty state on the DOM stand-in, and the data-fit class at the three widths the shell scenarios use.
import { createEditor } from "../src/editor/editor.js";
import { fitFor } from "../src/editor/shell/rail.js";
import { config } from "./editor-config.js";
import { page } from "./editor-page.js";

const read = (p) => Deno.readTextFile(new URL(`../../../${p}`, import.meta.url));
const assert = (c, m = "assertion failed") => { if (!c) throw new Error(m); };
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

Deno.test("editor-shell.css: no literal colour, no drop shadow, every colour is a role", async () => {
  const css = strip(await read("tools/shared/editor-shell.css"));
  assert(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), "a literal colour");
  assert(!/box-shadow:\s*0\s+[1-9]/.test(css), "a drop shadow");
  for (const m of css.matchAll(/(?:^|[;{\s])(color|background|background-color|border(?:-[a-z]+)?|outline|fill|stroke):\s*([^;}]+)/g)) {
    const v = m[2];
    for (const tok of v.match(/var\(--[a-z-]+/g) ?? []) assert(/^var\(--(role|fig|ui)-/.test(tok), `${m[1]} uses ${tok}`);
    if (/^(color|background|background-color|fill|stroke)$/.test(m[1])) assert(/var\(--(role|fig)-|inherit|none|currentColor|transparent/.test(v), `${m[1]}: ${v} is not a role`);
  }
  assert(!/--bs-/.test(css), "reads a Bootstrap variable");
});

Deno.test("focus: the shell sheet never drops a ring without a replacement; the global ring is in editor.css", async () => {
  const css = strip(await read("tools/shared/editor-shell.css"));
  for (const m of css.matchAll(/([^{}]*)\{([^}]*outline:\s*(?:none|0)\b[^}]*)\}/g)) assert(/box-shadow|border|background/.test(m[2]), `${m[1].trim()} drops the ring`);
  assert(/\.fe :focus-visible \{[^}]*2px solid var\(--role-accent\)/.test(await read("tools/schematic-editor/editor.css")), "the global ring");
});

const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

Deno.test("roles through the theme: ink and muted meet 4.5:1, accent 3:1 on the background, light and dark", async () => {
  for (const mode of ["light", "dark"]) {
    const t = await read(`themes/blueprint/${mode}.scss`);
    const get = (n) => t.match(new RegExp(`\\$${n}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
    const bg = get("body-bg"), ink = get("role-ink"), muted = get("role-muted"), accent = get("role-accent");
    assert(bg && ink && muted && accent, `${mode}: a role is missing`);
    assert(ratio(ink, bg) >= 4.5, `${mode} ink ${ratio(ink, bg).toFixed(2)}`);
    assert(ratio(muted, bg) >= 4.5, `${mode} muted ${ratio(muted, bg).toFixed(2)}`);
    assert(ratio(accent, bg) >= 3, `${mode} accent ${ratio(accent, bg).toFixed(2)}`);
  }
});

Deno.test("typography: nothing under 0.7 rem in the shell sheet", async () => {
  const css = strip(await read("tools/shared/editor-shell.css"));
  for (const m of css.matchAll(/font-size:\s*([\d.]+)rem/g)) assert(+m[1] >= .7, `font-size ${m[1]}rem`);
});

Deno.test("empty state: built from config.shell.empty, shown while is(doc), text from the tool", () => {
  const p = page();
  let empty = true;
  const cfg = { ...config, shell: { ...(config.shell ?? {}), empty: { title: "Empty", hint: "Hint", is: () => empty } } };
  const ed = createEditor(p.root, cfg, { actions: false });
  const el = p.root.querySelector(".fe-empty");
  assert(el, "no empty element");
  assert(el.textContent.includes("Empty") && el.textContent.includes("Hint"), "text");
  assert(el.hidden === false, "visible when empty");
  ed.destroy();
});

Deno.test("data-fit at the scenario widths", () => {
  for (const [w, fit] of [[480, "narrow"], [800, "compact"], [1280, "wide"]]) assert(fitFor(w) === fit, `${w} -> ${fitFor(w)}`);
});
