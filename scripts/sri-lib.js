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

const SCRIPT = /<script\b[^>]*\bsrc=(["'])([^"']+)\1[^>]*>(<\/script>)?/gi;
const SITE = "https://this-site.invalid";

/**
 * Pin the script tags of one page. `page` is its path in the site, so that a script this site serves, which Quarto writes
 * relative to the page, is looked up by its path from the site root. `check` only reports. Returns the new text, the
 * problems, how many tags are pinned (hash present, or added now) and how many hashes were added.
 */
export function pinScripts(html, page, { scripts, blocked = [] }, check = false) {
  const problems = []; let pinned = 0, added = 0;
  const out = html.replace(SCRIPT, (tag, _q, src, close = "") => {
    const at = new URL(src.replace(/&amp;/g, "&"), `${SITE}/${page}`), own = at.origin === SITE, address = own ? at.pathname : at.href;
    if (!own && !/^https?:$/.test(at.protocol)) return tag;   // data: and blob: scripts
    if (blocked.includes(address)) return check ? (problems.push(`${address} is blocked`), tag) : "";
    const hash = scripts[address];
    if (!hash) { if (!own) problems.push(`${address} has no pinned hash`); return tag; }
    if (/\bintegrity=/i.test(tag) || check) {
      if (tag.includes(`integrity="${hash}"`)) pinned++; else problems.push(`${address} lacks its integrity attribute`);
      return tag;
    }
    pinned++; added++;
    return tag.slice(0, tag.length - close.length).replace(/\s*>$/, ` integrity="${hash}" crossorigin="anonymous">`) + close;
  });
  return { out, problems, pinned, added };
}
