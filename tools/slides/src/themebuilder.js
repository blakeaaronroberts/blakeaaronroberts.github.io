// SL2d2: theme builder. Turns a few choices (colours, fonts, sizes) into a Marp theme CSS the loader (themes.js validateTheme)
// accepts, and reads those choices back from a theme it made. No DOM. Colours default to the suite's tokens (essentials.js TOKENS).
import { validateTheme } from "./themes.js";

export const DEFAULTS = {
  name: "my-theme", background: "var(--fig-background)", ink: "var(--fig-ink)", accent: "var(--fig-accent)", shade: "var(--fig-shade)",
  font: "var(--fig-font)", mono: "var(--fig-font-mono)", size: 30, h1: 1.7, h2: 1.35,
};
const COLOUR = /^(?:var\(--fig-[a-z-]+\)|#[0-9a-fA-F]{3,8})$/;
const FONT = /^(?:var\(--fig-font(?:-mono)?\)|[A-Za-z0-9 ,'"_-]{1,80})$/;
const NAME = /^[A-Za-z0-9_-]{1,40}$/;

/** { ok, spec, errors } with every field checked and filled from DEFAULTS. */
export function cleanSpec(input = {}) {
  const spec = { ...DEFAULTS, ...Object.fromEntries(Object.entries(input).filter(([, v]) => v !== "" && v != null)) }, errors = [];
  if (!NAME.test(spec.name)) errors.push("Name: letters, digits, - and _ only.");
  for (const k of ["background", "ink", "accent", "shade"]) if (!COLOUR.test(String(spec[k]))) errors.push(`${k}: use a suite colour or a #hex value.`);
  for (const k of ["font", "mono"]) if (!FONT.test(String(spec[k]))) errors.push(`${k}: plain font names only.`);
  spec.size = Number(spec.size); spec.h1 = Number(spec.h1); spec.h2 = Number(spec.h2);
  if (!(spec.size >= 16 && spec.size <= 60)) errors.push("Size: 16 to 60 px.");
  for (const k of ["h1", "h2"]) if (!(spec[k] >= 0.8 && spec[k] <= 4)) errors.push(`${k}: 0.8 to 4 em.`);
  return { ok: errors.length === 0, spec, errors };
}

/** Theme CSS for a spec. Throws only through errors in cleanSpec; use buildTheme for the checked result. */
function css(s) {
  return `/* @theme ${s.name} */
/* builder ${JSON.stringify(s)} */
section { background: ${s.background}; color: ${s.ink}; font-family: ${s.font}; font-size: ${s.size}px; line-height: 1.4; padding: 56px 72px; }
h1, h2, h3 { margin: 0 0 .6em; font-family: ${s.font}; font-weight: 600; }
h1 { font-size: ${s.h1}em; color: ${s.accent}; }
h2 { font-size: ${s.h2}em; color: ${s.accent}; }
a { color: ${s.accent}; }
code, pre { font-family: ${s.mono}; }
pre { background: ${s.shade}; padding: .6em .8em; font-size: .75em; }
`;
}

/** { ok, css, name, errors }: the CSS passes validateTheme (taken = names already loaded). */
export function buildTheme(input, taken = []) {
  const c = cleanSpec(input);
  if (!c.ok) return { ok: false, css: "", name: c.spec.name, errors: c.errors };
  const text = css(c.spec), v = validateTheme(text, taken);
  return { ok: v.ok, css: v.ok ? text : "", name: c.spec.name, errors: v.errors };
}

/** The spec a built theme was made from, or null (a theme from elsewhere has no builder line). */
export function readSpec(cssText) {
  const m = /\/\* builder (\{[^\n]*\}) \*\//.exec(String(cssText));
  if (!m) return null;
  try { const c = cleanSpec(JSON.parse(m[1])); return c.ok ? c.spec : null; } catch { return null; }
}
