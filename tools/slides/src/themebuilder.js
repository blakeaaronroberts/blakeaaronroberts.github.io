// SL2d2 / SL2c2: theme builder. Turns a few choices into a Marp theme CSS the loader (themes.js validateTheme) accepts, and reads
// those choices back from a theme it made. No DOM. Colours are only the suite's figure tokens (essentials.js TOKENS); fonts are only
// the site's two font tokens. A literal colour or a typed font name is refused, so a built theme always follows the site.
import { validateTheme } from "./themes.js";
import { TOKENS } from "./essentials.js";

/** [value, label] choices for the colour selects: the suite tokens only. */
export const COLOURS = TOKENS.map(([label, value]) => [value, label]);
/** [value, label] choices for the font select: the site's two font tokens only. */
export const FONTS = [["var(--fig-font)", "Site text font"], ["var(--fig-font-mono)", "Site code font"]];
export const DEFAULTS = {
  name: "my-theme", background: "var(--fig-background)", ink: "var(--fig-ink)", accent: "var(--fig-accent)", shade: "var(--fig-shade)",
  font: "var(--fig-font)", mono: "var(--fig-font-mono)", size: 30, h1: 1.7, h2: 1.35,
};
/** The builder's form: [key, label, kind]. `mono` is fixed to the site code font, so it has no field. */
export const BUILDER_FIELDS = [
  ["name", "Name", "text"], ["background", "Background", "colour"], ["ink", "Text colour", "colour"], ["accent", "Accent", "colour"],
  ["shade", "Code shade", "colour"], ["font", "Font", "font"], ["size", "Size px", "number"], ["h1", "H1 em", "number"], ["h2", "H2 em", "number"],
];
const COLOUR_VALUES = new Set(COLOURS.map(([v]) => v));
const FONT_VALUES = new Set(FONTS.map(([v]) => v));
const NAME = /^[A-Za-z0-9_-]{1,40}$/;

/** { ok, spec, errors } with every field checked and filled from DEFAULTS. */
export function cleanSpec(input = {}) {
  const spec = { ...DEFAULTS, ...Object.fromEntries(Object.entries(input).filter(([, v]) => v !== "" && v != null)) }, errors = [];
  if (!NAME.test(spec.name)) errors.push("Name: letters, digits, - and _ only.");
  for (const k of ["background", "ink", "accent", "shade"]) if (!COLOUR_VALUES.has(String(spec[k]))) errors.push(`${k}: pick a suite colour.`);
  if (!FONT_VALUES.has(String(spec.font))) errors.push("Font: pick a site font.");
  if (spec.mono !== DEFAULTS.mono) errors.push("Code font: the site code font only.");
  spec.size = Number(spec.size); spec.h1 = Number(spec.h1); spec.h2 = Number(spec.h2);
  if (!(spec.size >= 16 && spec.size <= 60)) errors.push("Size: 16 to 60 px.");
  for (const k of ["h1", "h2"]) if (!(spec[k] >= 0.8 && spec[k] <= 4)) errors.push(`${k}: 0.8 to 4 em.`);
  return { ok: errors.length === 0, spec, errors };
}

/** Theme CSS for a spec. Only called with a spec cleanSpec passed. */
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

/** CSS for the live preview: the buildTheme CSS without the name and taken checks (a preview may use any name). "" if the choices are invalid. */
export function previewCss(input) {
  const c = cleanSpec(input);
  return c.ok ? css(c.spec) : "";
}

/** The spec a built theme was made from, or null (a theme from elsewhere has no builder line). */
export function readSpec(cssText) {
  const m = /\/\* builder (\{[^\n]*\}) \*\//.exec(String(cssText));
  if (!m) return null;
  try { const c = cleanSpec(JSON.parse(m[1])); return c.ok ? c.spec : null; } catch { return null; }
}
