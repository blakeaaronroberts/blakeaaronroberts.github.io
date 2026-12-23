// Contrast check for the site themes (UX1a). Run: quarto run scripts/contrast.js
// Also checks every picker palette in themes/palettes.js. Reads $role-* values from themes/{blueprint,okabe-ito}/{light,dark}.scss, evaluates hex, mix() and $var refs,
// and fails when text is under 4.5:1 or a control surface is under 3:1 against its parent.
import { PALETTES } from "../themes/palettes.js";
const THEMES = ["blueprint", "okabe-ito"], MODES = ["light", "dark"];

const hex = (h) => { h = h.replace("#", ""); if (h.length === 3) h = [...h].map((c) => c + c).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
export function parseVars(src) {
  const vars = {};
  for (const m of src.matchAll(/^\s*(\$[\w-]+)\s*:\s*([^;]+?)\s*(?:!default)?\s*;/gm)) vars[m[1]] = m[2].replace(/\s*!default\s*$/, "");
  return vars;
}
export function evalColour(expr, vars, depth = 0) {
  expr = expr.trim();
  if (depth > 20) throw new Error("loop: " + expr);
  if (/^#[0-9a-f]{3,6}$/i.test(expr)) return hex(expr);
  if (expr[0] === "$") { if (!(expr in vars)) throw new Error("undefined " + expr); return evalColour(vars[expr], vars, depth + 1); }
  let m = expr.match(/^mix\((.+),\s*([^,]+),\s*([\d.]+)%\)$/);
  if (m) { const a = evalColour(m[1], vars, depth + 1), b = evalColour(m[2], vars, depth + 1), p = +m[3] / 100; return a.map((v, i) => v * p + b[i] * (1 - p)); }
  throw new Error("cannot evaluate: " + expr);
}
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mixc = (a, b, p) => a.map((v, i) => v * p + b[i] * (1 - p));

export function checks(vars) {
  const c = (n) => evalColour(vars["$role-" + n], vars);
  const bg = c("background"), raised = c("raised"), sunken = c("sunken"), ink = c("ink"), muted = c("muted"),
    accent = c("accent"), onAccent = c("on-accent"), focus = c("focus");
  const edge = mixc(muted, bg, 0.75);   // same mix as --role-edge in custom.scss
  const hover = mixc(ink, bg, 0.06), soft = mixc(accent, bg, 0.14);
  const T = 4.5, K = 3;
  return [
    ["ink on background", ratio(ink, bg), T], ["ink on raised", ratio(ink, raised), T], ["ink on sunken", ratio(ink, sunken), T],
    ["ink on hover", ratio(ink, hover), T], ["ink on accent-soft", ratio(ink, soft), T],
    ["muted on background", ratio(muted, bg), T], ["muted on raised", ratio(muted, raised), T], ["muted on sunken", ratio(muted, sunken), T],
    ["accent text on background", ratio(accent, bg), T], ["on-accent on accent", ratio(onAccent, accent), T],
    ["field edge on background", ratio(edge, bg), K], ["field edge on raised", ratio(edge, raised), K],
    ["button fill (accent) on background", ratio(accent, bg), K], ["button fill (accent) on raised", ratio(accent, raised), K],
    ["focus ring on background", ratio(focus, bg), K], ["focus ring on raised", ratio(focus, raised), K],
  ];
}

// The picker palettes (themes/palettes.js) as $role-* vars, so checks() covers them too.
export const paletteVars = (set) => Object.fromEntries(Object.entries(set).map(([k, v]) => ["$role-" + k, v]));

if (import.meta.main) {
  let bad = 0;
  for (const t of THEMES) for (const m of MODES) {
    const vars = parseVars(await Deno.readTextFile(`themes/${t}/${m}.scss`));
    for (const [name, r, min] of checks(vars)) if (r < min) { bad++; console.log(`FAIL ${t} ${m}: ${name} ${r.toFixed(2)} < ${min}`); }
  }
  for (const [id, p] of Object.entries(PALETTES)) for (const m of MODES) {
    for (const [name, r, min] of checks(paletteVars(p[m]))) if (r < min) { bad++; console.log(`FAIL palette ${id} ${m}: ${name} ${r.toFixed(2)} < ${min}`); }
  }
  console.log(bad ? `${bad} contrast failure(s)` : "contrast: clean");
  Deno.exit(bad ? 1 : 0);
}
