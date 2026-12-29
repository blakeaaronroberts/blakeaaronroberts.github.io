// Privacy scan (CLAUDE.md, Privacy). Fails if tracked files or the rendered site hold what must never be published:
// CV files, phone numbers, email addresses Blake has not put on the site himself, or GPAs.
//   quarto run scripts/privacy-scan.js            scan git-tracked files (and _site if it exists)
//   quarto run scripts/privacy-scan.js --staged   scan only what is about to be committed (scripts/githooks/pre-commit)
// Allowed emails go in scripts/privacy-allow.json (Blake decides; empty by default). Output names the file and the
// kind of match only, never the matched text.

const root = new URL("../", import.meta.url);
const base = decodeURIComponent(root.pathname).replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
const cfg = JSON.parse(await Deno.readTextFile(new URL("privacy-allow.json", import.meta.url)));
const allow = cfg.emails.map((e) => e.toLowerCase()), vendored = cfg.vendored ?? [];

const staged = Deno.args.includes("--staged");
// A git failure throws, so the scan never passes on an empty list.
async function git(...args) {
  const o = await new Deno.Command("git", { args: ["-C", base, ...args], stdout: "piped", stderr: "inherit" }).output();
  if (!o.success) throw new Error(`git ${args[0]} failed`);
  return new TextDecoder().decode(o.stdout);
}
const tracked = (await git(...(staged ? ["diff", "--cached", "--name-only", "--no-renames", "--diff-filter=d", "-z"] : ["ls-files", "-z"]))).split("\0").filter(Boolean);

const TEXT = /\.(qmd|md|html|htm|yml|yaml|json|js|mjs|css|scss|svg|txt|csl|xml|tex|bib)$/i;
const rules = [
  ["phone number", /(?<![\d.])(?:\+?1[\s.-]?)?\(?\b[2-9]\d{2}\)?[\s.-]\d{3}[\s.-]\d{4}\b(?![\d.])/],
  ["GPA", /\bGPA\b[^\n]{0,24}\d\.\d/i],
];
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
// Package and scope names such as @types/node or user@host in code are not addresses; only mail-like TLDs count and
// image names like icon@2x.png are skipped.
const NOT_MAIL = /\.(png|jpe?g|gif|svg|webp|js|mjs|css|json|map|woff2?)$/i;

// Phone-rule exemption (Blake, 2026-12-23): MathJax SVG fixture; viewBox and path numbers match the pattern. Exact path only.
const PHONE_EXEMPT = ["tools/schematic-editor/test/fixtures/mathjax.json"];

const problems = [];
const note = (file, kind) => problems.push(`${file}: ${kind}`);

for (const f of tracked) if (/_CV_.*\.pdf$/i.test(f)) note(f, "CV file is tracked");

async function* walk(dir) {
  for await (const e of Deno.readDir(dir)) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory) yield* walk(p); else yield p;
  }
}
const files = tracked.map((f) => `${base}/${f}`);
let site = false;
if (!staged) try { for await (const p of walk(`${base}/_site`)) { files.push(p); site = true; if (/_CV_.*\.pdf$/i.test(p)) note(p.slice(base.length + 1), "CV file in rendered site"); } } catch { /* not rendered */ }

for (const path of files) {
  const rel = path.slice(base.length + 1);
  if (!TEXT.test(rel) || /^tools\/shared\/(src\/sim|test\/model)\//.test(rel) || rel === "scripts/privacy-scan.js") continue;
  let text;
  if (staged) text = await git("show", `:${rel}`);
  else try { text = await Deno.readTextFile(path); } catch { continue; }
  for (const [kind, re] of rules) if (!(kind === "phone number" && PHONE_EXEMPT.includes(rel)) && re.test(text)) note(rel, kind);
  for (const m of vendored.some((v) => rel.startsWith(v)) ? [] : text.match(EMAIL) ?? []) {
    if (NOT_MAIL.test(m) || /@\d+x\./.test(m)) continue;
    if (!allow.includes(m.toLowerCase())) { note(rel, "email address not on the allow list"); break; }
  }
}
if (problems.length) { console.error(`privacy scan: ${problems.length} problem(s)\n` + [...new Set(problems)].join("\n")); Deno.exit(1); }
console.log(staged ? `privacy scan: clean (${tracked.length} staged files)` : `privacy scan: clean (${tracked.length} tracked files${site ? ", rendered site" : ", no rendered site"})`);
