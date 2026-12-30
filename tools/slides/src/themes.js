// Marp themes: the three that ship with Marp, and a check for a theme the user brings. No DOM.
// A theme is accepted only if it names itself (`/* @theme name */`) and reaches nothing outside the deck: no remote address,
// no remote @import, no script. Errors are returned as text for the page to show.

/** Marp's own themes, chosen by the `theme:` directive. */
export const BUILTIN_THEMES = ["default", "gaia", "uncover"];
export const MAX_THEME_BYTES = 200_000;

const REMOTE = String.raw`(?:https?:|ftp:|file:|\/\/)`;

/** { ok, name, errors }. `taken` lists names already in use (ours and Marp's are always refused). */
export function validateTheme(css, taken = []) {
  const text = String(css ?? "");
  const errors = [];
  if (!text.trim()) return { ok: false, name: "", errors: ["The theme is empty. Add CSS that starts with /* @theme name */."] };
  if (text.length > MAX_THEME_BYTES) errors.push(`The theme is too large (limit ${MAX_THEME_BYTES / 1000} KB).`);
  const m = /\/\*\s*@theme\s+([A-Za-z0-9_-]+)\s*\*\//.exec(text);
  if (!m) errors.push("The theme has no name. Add /* @theme name */ at the top (letters, digits, - and _).");
  const name = m?.[1] ?? "";
  if (name && [...BUILTIN_THEMES, "suite", "lecture", ...taken].includes(name)) errors.push(`The theme name "${name}" is taken by a built-in or loaded theme. Choose another.`);
  if (new RegExp(String.raw`@import\s+(?:url\(\s*)?["']?\s*${REMOTE}`, "i").test(text)) errors.push("A remote @import is not allowed. Opening a deck must not contact anyone.");
  if (new RegExp(String.raw`url\(\s*(?:&quot;|["'])?\s*${REMOTE}`, "i").test(text)) errors.push("A remote address in url() is not allowed. Use a data: address.");
  if (/expression\s*\(|javascript:|vbscript:/i.test(text)) errors.push("Script in a theme (expression, javascript:) is not allowed.");
  return { ok: errors.length === 0, name, errors };
}

/** The edit that makes `name` the deck's theme in its front matter: { from, to, insert } for the page's applyToBox. */
export function themeEdit(md, name) {
  const text = String(md);
  const fm = /^---[ \t]*\r?\n([\s\S]*?\r?\n)?---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!fm) return { from: 0, to: 0, insert: `---\ntheme: ${name}\n---\n\n` };
  const body = fm[1] ?? "";
  const line = /^theme:.*$/m.exec(body);
  const start = text.indexOf(String.fromCharCode(10)) + 1;
  if (line) return { from: start + line.index, to: start + line.index + line[0].length, insert: `theme: ${name}` };
  return { from: start, to: start, insert: `theme: ${name}\n` };
}
