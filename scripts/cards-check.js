// Card tree check (docs/cards/DESIGN.md, Checks).
//   quarto run scripts/cards-check.js [--dir docs/cards]
// Fails (exit 1) on: a card body over 250 words; missing required frontmatter; a dead covers/needs/parent
// target; a covered file with a commit newer than `verified` (skipped when verified is a placeholder).
// Also: owner/status/stale-after/role fields, parent must be an area card, role cards may cover directories, skill cards only under tools/ or toys/.
//   --diff <range> --role <role-id>   list files changed in the git range outside the role card's `paths:` (report only).
// Cards are docs/cards/**/*.md except _template.md, DESIGN.md, MATRIX.md and PILOT_NOTES.md.

export const MAX_WORDS = 250;
const SKIP = new Set(["_template.md", "DESIGN.md", "MATRIX.md", "PILOT_NOTES.md"]);
const REQUIRED = ["id", "kind", "owner", "covers", "verified"];

const unquote = (s) => s.replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2");

// Simple YAML subset: `key: scalar`, `key: [a, b]`, and `key:` followed by `- item` lines.
export function parseCard(text) {
  const m = text.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { fm: null, body: text };
  const fm = {};
  let key = null;
  for (const line of m[1].split("\n")) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && key) { (fm[key] ??= []).push(unquote(item[1])); continue; }
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    key = kv[1];
    const v = kv[2].replace(/\s+#.*$/, "").trim();
    if (v === "") fm[key] = [];
    else if (v.startsWith("[")) fm[key] = v.replace(/^\[|\]$/g, "").split(",").map(unquote).filter(Boolean);
    else fm[key] = unquote(v);
  }
  return { fm, body: m[2] };
}

export const wordCount = (body) => body.split(/\s+/).filter(Boolean).length;
export const isPlaceholder = (v) => !v || /^<.*>$|^(tbd|none|todo|-)$/i.test(String(v).trim());
const asList = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

export async function loadCards(dir) {
  const cards = [];
  async function walk(d, rel) {
    for await (const e of Deno.readDir(d)) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory) await walk(`${d}/${e.name}`, r);
      else if (e.name.endsWith(".md") && !SKIP.has(e.name)) {
        const { fm, body } = parseCard(await Deno.readTextFile(`${d}/${e.name}`));
        cards.push({ file: r, pathId: r.replace(/\.md$/, ""), fm, body });
      }
    }
  }
  await walk(dir, "");
  return cards.sort((a, b) => (a.file < b.file ? -1 : 1));
}

async function exists(p) { try { await Deno.stat(p); return true; } catch { return false; } }

async function gitNewer(root, verified, path) {
  const o = await new Deno.Command("git", { args: ["-C", root, "log", "--format=%h", `${verified}..HEAD`, "--", path], stdout: "piped", stderr: "piped" }).output();
  if (!o.success) return { error: new TextDecoder().decode(o.stderr).trim().split("\n")[0] };
  return { commits: new TextDecoder().decode(o.stdout).trim().split("\n").filter(Boolean) };
}

async function listDir(d) { const out = []; try { for await (const e of Deno.readDir(d)) out.push(e); } catch { /* absent */ } return out.sort((a, b) => (a.name < b.name ? -1 : 1)); }

// Parts that need a card: each dir under tools/ (tools/logic/* separately), each toys/*.qmd, and toys/test.
export async function requiredParts(root) {
  const parts = [];
  for (const e of await listDir(`${root}/tools`)) {
    if (!e.isDirectory) continue;
    if (e.name === "logic") { for (const m of await listDir(`${root}/tools/logic`)) if (m.isDirectory) parts.push(`tools/logic/${m.name}`); }
    else parts.push(`tools/${e.name}`);
  }
  for (const e of await listDir(`${root}/toys`)) {
    if (e.isFile && e.name.endsWith(".qmd")) parts.push(`toys/${e.name}`);
    else if (e.isDirectory && e.name === "test") parts.push("toys/test");
  }
  return parts;
}

// scripts/cards-exempt.json: [{ "path": ..., "reason": ... }]
async function loadExempt(root) {
  try { return JSON.parse(await Deno.readTextFile(`${root}/scripts/cards-exempt.json`)).map((e) => e.path); } catch { return []; }
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const today = () => new Date().toISOString().slice(0, 10);
const dirOk = (kind, p) => kind === "role" || /^(tools|toys)\//.test(p);

// Role `paths:` matching. `*` stays in one segment, `**` crosses; a plain entry matches itself and anything below it.
export function pathMatcher(entry) {
  const e = entry.replace(/\/$/, "");
  const re = new RegExp("^" + e.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\u0000/g, ".*") + "(/.*)?$");
  return (f) => re.test(f);
}
export function outsidePaths(files, paths) {
  const inc = paths.filter((p) => !p.startsWith("!")).map(pathMatcher), exc = paths.filter((p) => p.startsWith("!")).map((p) => pathMatcher(p.slice(1)));
  return files.filter((f) => !(inc.some((m) => m(f)) && !exc.some((m) => m(f))));
}
export async function diffOutside({ cardsDir, root, range, role }) {
  const card = (await loadCards(cardsDir)).find((c) => c.pathId === `roles/${role}` || c.fm?.id === role);
  if (!card?.fm) return { error: `no role card "${role}"` };
  if (card.fm.paths === undefined) return { error: `role card "${role}" has no paths` };
  const o = await new Deno.Command("git", { args: ["-C", root, "diff", "--name-only", range], stdout: "piped", stderr: "piped" }).output();
  if (!o.success) return { error: new TextDecoder().decode(o.stderr).trim().split("\n")[0] };
  return { outside: outsidePaths(new TextDecoder().decode(o.stdout).split("\n").filter(Boolean), asList(card.fm.paths)) };
}

const norm = (p) => p.replace(/\/\*+$/, "").replace(/\/$/, "");
export const covered = (part, covers) => covers.some((c) => { c = norm(c); return c === part || part.startsWith(c + "/") || c.startsWith(part + "/"); });

// Returns a list of problem strings (empty when clean).
export async function checkCards({ cardsDir, root, git = gitNewer, now = today() }) {
  const cards = await loadCards(cardsDir), ids = new Set(cards.map((c) => c.pathId)), problems = [];
  for (const c of cards) {
    const say = (m) => problems.push(`${c.file}: ${m}`);
    if (!c.fm) { say("no frontmatter"); continue; }
    for (const k of REQUIRED) if (isEmpty(c.fm[k])) say(`missing frontmatter "${k}"`);
    if (c.fm.id && c.fm.id !== c.pathId) say(`id "${c.fm.id}" does not match path "${c.pathId}"`);
    const words = wordCount(c.body);
    if (words > MAX_WORDS) say(`body is ${words} words (max ${MAX_WORDS})`);
    for (const k of ["needs", "parent"]) for (const t of asList(c.fm[k])) if (!ids.has(t)) say(`dead ${k} target "${t}"`);
    if (c.fm.status !== undefined && !["draft", "approved"].includes(c.fm.status)) say(`status "${c.fm.status}" must be draft or approved`);
    if (c.fm["stale-after"] !== undefined) {
      if (!DATE.test(c.fm["stale-after"])) say(`stale-after "${c.fm["stale-after"]}" is not a YYYY-MM-DD date`);
      else if (c.fm["stale-after"] < now) say(`stale: stale-after ${c.fm["stale-after"]} has passed; Scribe must recheck dated facts`);
    }
    if (c.fm.kind === "role") {
      for (const k of ["model", "effort"]) if (isEmpty(c.fm[k])) say(`role card missing "${k}"`);
      if (c.fm.paths === undefined) say('role card missing "paths" (use [] for none)');
      if (c.pathId !== "roles/steward" && !asList(c.fm.needs).includes("skills/report")) say('role card "needs" must include skills/report');
    }
    const covers = asList(c.fm.covers);
    for (const p of covers) {
      const q = norm(p);
      if (!/[*?]/.test(p) && (await exists(`${root}/${q}`)) && (await Deno.stat(`${root}/${q}`)).isDirectory && !dirOk(c.fm.kind, q)) say(`covers directory "${p}": skill cards may cover only directories under tools/ or toys/ (list files)`);
    }
    for (const p of covers) if (!/[*?]/.test(p) && !(await exists(`${root}/${p}`))) say(`dead covers path "${p}"`);
    if (!isPlaceholder(c.fm.verified)) {
      for (const p of covers) {
        if (/[*?]/.test(p) || !(await exists(`${root}/${p}`))) continue;
        const r = await git(root, c.fm.verified, p);
        if (r.error) { say(`cannot compare "${p}" with verified "${c.fm.verified}": ${r.error}`); break; }
        if (r.commits.length) say(`"${p}" changed after verified ${c.fm.verified} (${r.commits.length} commit(s), newest ${r.commits[0]})`);
      }
    }
  }
  const exempt = new Set(await loadExempt(root)), all = cards.flatMap((c) => asList(c.fm?.covers));
  for (const part of await requiredParts(root)) {
    if (!exempt.has(part) && !covered(part, all)) problems.push(`uncovered: ${part} has no card (add a card or an entry in scripts/cards-exempt.json)`);
  }
  return problems;
}
const isEmpty = (v) => v === undefined || v === "" || (Array.isArray(v) && v.length === 0);

if (import.meta.main) {
  const root = decodeURIComponent(new URL("../", import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
  const i = Deno.args.indexOf("--dir");
  const cardsDir = i >= 0 ? Deno.args[i + 1] : `${root}/docs/cards`;
  const d = Deno.args.indexOf("--diff");
  if (d >= 0) {
    const r = Deno.args.indexOf("--role");
    const res = r < 0 ? { error: "--diff needs --role <role-id>" } : await diffOutside({ cardsDir, root, range: Deno.args[d + 1], role: Deno.args[r + 1] });
    if (res.error) { console.error(`cards diff: ${res.error}`); Deno.exit(1); }
    if (res.outside.length) { console.error(`cards diff: ${res.outside.length} file(s) outside ${Deno.args[r + 1]} paths\n` + res.outside.join("\n")); Deno.exit(1); }
    console.log("cards diff: all changed files inside role paths"); Deno.exit(0);
  }
  const problems = await checkCards({ cardsDir, root });
  if (problems.length) { console.error(`cards check: ${problems.length} problem(s)\n` + problems.join("\n")); Deno.exit(1); }
  console.log(`cards check: clean (${(await loadCards(cardsDir)).length} cards)`);
}
