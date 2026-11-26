// Build the all-docs viewer: index.html + docs.json, from the .md and .qmd files on `main` of the site, circuit-model and
// toolbox (manimations) repositories. Read-only on the repositories: files come from `git show main:<path>`, so the working
// trees do not matter. Never touches the private `reviews` repository.
//
//   quarto run docs/viewer/build.js [--out <dir>] [--circuit-model <path>] [--toolbox <path>]
//
// Defaults: the site is the repository this file is in; the other two are its siblings (../circuit-model, ../manimations).
// --out defaults to docs/viewer/out/ (git-ignored by docs/viewer/.gitignore). Needs `quarto` on PATH (its bundled pandoc
// converts the pages). See docs/viewer/README.md for how the page is published.

const arg = (name, fallback) => { const i = Deno.args.indexOf(name); return i >= 0 && i + 1 < Deno.args.length ? Deno.args[i + 1] : fallback; };
const toPath = (u) => decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
const here = new URL(".", import.meta.url);
const siteRoot = toPath(new URL("../../", here));
const REPOS = [
  { id: "site", dir: siteRoot },
  { id: "circuit-model", dir: arg("--circuit-model", toPath(new URL("../../../circuit-model/", here))) },
  { id: "toolbox", dir: arg("--toolbox", toPath(new URL("../../../manimations/", here))) },
];
const out = arg("--out", toPath(new URL("out/", here)));

// ---- what is left out -------------------------------------------------------------------------------------------------
// Pinned or vendored copies, third-party notices and licence texts, page templates, build output; and, for privacy, the
// About / CV page and the title-block fragment (CV content). Each reason is counted in the summary.
const EXCLUDE = [
  ["template", /(^|\/)docs\/templates\//],
  ["third-party or vendored", /(^|\/)(third_party|node_modules|_site|\.quarto)\//],
  ["pinned copy", /^tools\/(shared\/src\/(sim|sv)|shared\/test\/model|logic\/analyze\/model|schematic-editor\/symbol-pack)\//],
  ["licence text or notice", /(^|\/)(LICEN[CS]E|COPYING|NOTICES?)[^/]*$/i],
  ["CV content", /^(about\.qmd|_title-block\.qmd)$/],
  ["copy of VISION.md", /^VISION\.md$/, (repo) => repo !== "site"],   // identical in every repository; the site's is canonical
];
const PHONE = /(?<![\d.])(?:\+?1[\s.-]?)?\(?\b[2-9]\d{2}\)?[\s.-]\d{3}[\s.-]\d{4}\b(?![\d.])/;
const GPA = /\bGPA\b[^\n]{0,24}\d\.\d/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;

const dec = new TextDecoder();
async function run(cmd, args, stdin) {
  const p = new Deno.Command(cmd, { args, stdin: stdin === undefined ? "null" : "piped", stdout: "piped", stderr: "piped" }).spawn();
  if (stdin !== undefined) { const w = p.stdin.getWriter(); await w.write(new TextEncoder().encode(stdin)); await w.close(); }
  const r = await p.output();
  if (!r.success) throw new Error(`${cmd} ${args.slice(0, 4).join(" ")}: ${dec.decode(r.stderr).trim()}`);
  return dec.decode(r.stdout);
}
const git = (dir, ...args) => run("git", ["-C", dir, ...args]);

// ---- collect ----------------------------------------------------------------------------------------------------------
const pages = [], skipped = {}, notes = [];
const commits = [];
for (const repo of REPOS) {
  commits.push(`${repo.id === "site" ? "site" : repo.id} ${(await git(repo.dir, "rev-parse", "--short", "main")).trim()}`);
  const files = (await git(repo.dir, "ls-tree", "-r", "--name-only", "main")).split("\n").filter((f) => /\.(md|qmd)$/i.test(f));
  for (const path of files) {
    const hit = EXCLUDE.find(([, re, when]) => re.test(path) && (!when || when(repo.id)));
    if (hit) { skipped[hit[0]] = (skipped[hit[0]] ?? 0) + 1; continue; }
    let text = (await git(repo.dir, "show", `main:${path}`)).replace(/\r\n/g, "\n");
    if (PHONE.test(text) || GPA.test(text)) { (skipped["privacy: phone number or GPA"] ??= 0); skipped["privacy: phone number or GPA"]++; notes.push(`left out for privacy: ${repo.id}:${path}`); continue; }
    let emails = 0;
    text = text.replace(EMAIL, () => { emails++; return "[email removed]"; });
    if (emails) notes.push(`${emails} email address(es) removed in ${repo.id}:${path}`);
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(text);
    const body = fm ? text.slice(fm[0].length) : text;
    const t = fm && /^title:\s*(.+)$/m.exec(fm[1]);
    const h1 = /^# +(.+)$/m.exec(body);
    const title = (t ? t[1].trim().replace(/^["']|["']$/g, "") : h1 ? h1[1].trim() : path.split("/").pop()).replace(/[`*_]/g, "");
    pages.push({ id: `${repo.id}-${path}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), repo: repo.id, path, group: groupOf(path), title, body, qmd: /\.qmd$/i.test(path) });
  }
}

function groupOf(path) {
  const d = path.split("/");
  if (d.length === 1) return "Top-level";
  if (d[0] === "docs") {
    if (d.length === 2) return /^(ARCHITECTURE|SUITE_ARCHITECTURE|STYLE|HOW_TO)/.test(d[1]) ? "Docs: architecture and guides" : "Docs: handoffs and project files";
    if (d[1] === "_drafts") return "Docs: drafts";
    if (d[1] === "viewer") return "Docs: architecture and guides";
    return `Docs: ${d[1]}`;
  }
  if (d[0] === "tools") return `Tools: ${d[1]}`;
  return d[0][0].toUpperCase() + d[0].slice(1);
}
const repoOrder = (r) => REPOS.findIndex((x) => x.id === r);
pages.sort((a, b) => repoOrder(a.repo) - repoOrder(b.repo) || (a.group === "Top-level" ? -1 : b.group === "Top-level" ? 1 : 0) || a.group.localeCompare(b.group) || a.path.localeCompare(b.path));

// ---- convert ----------------------------------------------------------------------------------------------------------
const posix = (p) => { const out = []; for (const s of p.split("/")) { if (s === "..") out.pop(); else if (s && s !== ".") out.push(s); } return out.join("/"); };
const byPath = new Map(pages.map((p) => [`${p.repo}:${p.path}`, p]));
const escAttr = (s) => s.replace(/"/g, "&quot;");

function resolve(page, href) {
  const [file, anchor] = href.split("#");
  if (!file) return `#${anchor ?? ""}`;
  const base = posix(file.startsWith("/") ? file : `${page.path.split("/").slice(0, -1).join("/")}/${file}`);
  for (const cand of [base, `${base}.md`, `${base}.qmd`, `${base}/index.qmd`, `${base}/README.md`, `${base}/index.md`]) {
    const hit = byPath.get(`${page.repo}:${cand}`);
    if (hit) return hit === page && anchor ? `#${anchor}` : `#${hit.id}`;
  }
  return null;
}

function clean(page, html) {
  html = html
    .replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<(iframe|object|embed|link|meta|form|input|button)\b[^>]*>(\s*<\/\1>)?/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/<img\b([^>]*)>/gi, (_m, attrs) => { const alt = /\balt="([^"]*)"/.exec(attrs)?.[1]; return `<span class="noimg">[image${alt ? `: ${alt}` : ""}]</span>`; });
  return html.replace(/<a\b([^>]*?)\shref="([^"]*)"([^>]*)>/gi, (m, pre, href, post) => {
    if (/^javascript:/i.test(href)) return `<a class="dead"${pre}${post}>`;
    if (/^https?:\/\//i.test(href)) return `<a${pre} href="${href}"${post} target="_blank" rel="noopener noreferrer">`;
    if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return `<a class="dead"${pre}${post}>`;   // mailto:, file: and the like
    if (href.startsWith("#")) return m;
    const to = resolve(page, href);
    return to ? `<a${pre} href="${escAttr(to)}"${post}>` : `<a class="dead" title="Not in the viewer: ${escAttr(href)}"${pre}${post}>`;
  });
}

for (const page of pages) {
  // Quarto chunk fences ```{ojs} and ```{mermaid} become plain fences; ```{=html} raw blocks are kept (and stripped later).
  let body = page.body.replace(/^```\{([A-Za-z][\w-]*)[^}]*\}[ \t]*$/gm, "```$1").replace(/\{\{<[^>]*>\}\}/g, "[shortcode]");
  const html = await run("quarto", ["pandoc", "-f", page.qmd ? "markdown-auto_identifiers+gfm_auto_identifiers" : "gfm", "-t", "html", "--wrap=none", "--no-highlight"], body);
  page.html = clean(page, html);
  delete page.body; delete page.qmd;
}

// ---- write ------------------------------------------------------------------------------------------------------------
await Deno.mkdir(out, { recursive: true });
const now = new Date(), pad = (n) => String(n).padStart(2, "0");
const built = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
const template = await Deno.readTextFile(new URL("index.html", here));
await Deno.writeTextFile(`${out}/index.html`, template.replace("{{COUNT}}", String(pages.length)).replace("{{BUILT}}", built).replace("{{COMMITS}}", commits.join(", ")));
await Deno.writeTextFile(`${out}/docs.json`, JSON.stringify(pages));

console.log(`${pages.length} pages -> ${out}`);
const per = {}; for (const p of pages) per[p.repo] = (per[p.repo] ?? 0) + 1;
console.log("per repository:", JSON.stringify(per));
console.log("left out:", JSON.stringify(skipped));
for (const n of notes) console.log("note:", n);
console.log("commits:", commits.join(", "));
const mermaid = pages.filter((p) => /class="mermaid"/.test(p.html)).map((p) => p.path);
console.log("pages with Mermaid diagrams:", mermaid.join(", ") || "none");
