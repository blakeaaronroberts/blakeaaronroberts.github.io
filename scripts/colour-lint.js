// Colour linter (UX1g). themes/ is the only place colours are set (CLAUDE.md). Run: quarto run scripts/colour-lint.js
// Fails when a tracked source file outside themes/ holds more colour literals (#rgb, #rrggbb, rgb(), hsl()) than
// scripts/colour-allow.json allows. The allow list is a ratchet: counts may only go down. Update it with --write.
export const SKIP_DIR = /^(themes|docs|decks|_site|node_modules|infohub|proposals|scripts|\.github|\.claude)\//;
export const SKIP_FILE = /(third_party|\/test\/|\.test\.|\.min\.|assets\/(vendor|wavedrom)\/|package-lock)/;
export const EXT = /\.(scss|css|js|mjs|html|qmd|yml)$/;
const COLOUR = /(?<![\w&/#-])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b(?![-\w])|\b(?:rgba?|hsla?)\(/gi;

export const scanned = (path) => EXT.test(path) && !SKIP_DIR.test(path) && !SKIP_FILE.test(path);
export const countColours = (text) => (text.match(COLOUR) ?? []).length;

// files: { path: text }; allow: { path: maxCount }. Returns messages; [] when clean.
export function lintColours(files, allow = {}) {
  const out = [];
  for (const [path, text] of Object.entries(files)) {
    if (!scanned(path)) continue;
    const n = countColours(text), max = allow[path] ?? 0;
    if (n > max) out.push(`${path}: ${n} colour literal(s), ${max} allowed. Set it through themes/ (a role or token).`);
    else if (n < max) out.push(`${path}: ${n} colour literal(s), allow list says ${max}. Lower it: quarto run scripts/colour-lint.js --write`);
  }
  for (const path of Object.keys(allow)) if (!(path in files)) out.push(`${path}: in the allow list but not scanned. Remove it.`);
  return out;
}

if (import.meta.main) {
  const git = await new Deno.Command("git", { args: ["ls-files"], stdout: "piped" }).output();
  const paths = new TextDecoder().decode(git.stdout).split(/\r?\n/).filter(scanned);
  const files = {};
  for (const p of paths) { try { files[p] = await Deno.readTextFile(p); } catch { /* deleted in the tree */ } }
  const allowUrl = new URL("./colour-allow.json", import.meta.url);
  if (Deno.args.includes("--write")) {
    const next = {};
    for (const [p, t] of Object.entries(files)) { const n = countColours(t); if (n) next[p] = n; }
    await Deno.writeTextFile(allowUrl, JSON.stringify(next, null, 2) + "\n");
    console.log(`colour-allow.json written (${Object.keys(next).length} files)`);
  } else {
    const allow = JSON.parse(await Deno.readTextFile(allowUrl));
    const bad = lintColours(files, allow);
    console.log(bad.length ? bad.join("\n") + `\n${bad.length} colour problem(s)` : "colour-lint: clean");
    Deno.exit(bad.length ? 1 : 0);
  }
}
