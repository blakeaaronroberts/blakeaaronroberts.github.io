// Pure helpers for scripts/sri.js (kept apart so tests can import them).
// Stylesheets cannot be hash-pinned (Google Fonts varies its CSS per browser), so each external one must be
// declared by exact URL in third-party.json "stylesheets"; anything else is a problem.
const LINK = /<link\b[^>]*>/gi;
const IMPORT = /@import\s+(?:url\(\s*)?(["']?)((?:https?:)?\/\/[^"')\s;]+)\1/gi;
function attr(tag, name) {
  const m = tag.match(new RegExp(String.raw`\b${name}\s*=\s*(?:(["'])(.*?)\1|([^\s"'>]+))`, "i")) ?? [];
  return m[2] ?? m[3];
}
const external = (u) => /^(https?:)?\/\//i.test(u ?? "");

export function stylesheetProblems(html, declared) {
  const out = [], known = (u) => Object.hasOwn(declared, u.replace(/&amp;/g, "&"));
  for (const tag of html.match(LINK) ?? []) {
    const rel = (attr(tag, "rel") ?? "").toLowerCase(), href = attr(tag, "href");
    const isCss = /\bstylesheet\b/.test(rel) || (/\bpreload\b/.test(rel) && (attr(tag, "as") ?? "").toLowerCase() === "style");
    if (isCss && external(href) && !known(href)) out.push(`${href} is an undeclared external stylesheet`);
  }
  for (const [, , url] of html.matchAll(IMPORT)) if (!known(url)) out.push(`${url} is an undeclared @import`);
  return out;
}
