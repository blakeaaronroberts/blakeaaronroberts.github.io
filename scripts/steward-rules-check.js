// Steward rules check (PROT1). Blake's standing rules are quoted in scripts/steward-rules.md, each with its source file.
// Rejects a change that removes, rewords or moves a listed rule, in the list or in its source, without a new approval line.
//   quarto run scripts/steward-rules-check.js                 every listed rule is in its source file (working tree)
//   quarto run scripts/steward-rules-check.js --staged        the commit about to be made (scripts/githooks/pre-commit)
//   quarto run scripts/steward-rules-check.js --since <rev>   HEAD against where it left <rev>; sees what merges and --no-verify let in
// A tripwire, not a lock: what it cannot stop is listed in scripts/steward-rules.md.

const LIST = "scripts/steward-rules.md";
const HEADING = /^### (\S+) \| (undated|\d{4}-\d\d-\d\d(?: to \d{4}-\d\d-\d\d)?) \| (\S.*?)\s*$/;
const APPROVAL = /^- \d{4}-\d\d-\d\d \| (\S+) \| (reworded|removed) \| Blake: "[^"]*\w[^"]*"$/;

// Line wraps and line endings do not count as wording; text inside an HTML comment is not in force.
const visible = (t) => (t ?? "").replace(/<!--[^]*?(?:-->|$)/g, "");
const squash = (t) => t.replace(/\s+/g, " ").trim();
const holds = (source, rule) => squash(visible(source)).includes(rule.text);

function parse(text) {
  const rules = new Map(), approvals = [], errors = [];
  let rule = null, part = "";
  for (const line of visible(text).split(/\r?\n/)) {
    if (/^## /.test(line)) { part = line.slice(3).trim(); rule = null; continue; }
    if (part === "Rules" && line.startsWith("### ")) {
      const m = line.match(HEADING);
      rule = m && { id: m[1], date: m[2], source: m[3], text: "" };
      if (!m) errors.push(`${LIST}: heading not understood: ${line}`);
      else if (rules.has(rule.id)) errors.push(`${LIST}: ${rule.id} is listed twice`);
      else rules.set(rule.id, rule);
    } else if (part === "Rules" && rule && line.startsWith(">")) rule.text = squash(`${rule.text} ${line.slice(1)}`);
    else if (part === "Approved changes" && line.startsWith("- ")) {
      if (APPROVAL.test(line.trim())) approvals.push(line.trim());
      else errors.push(`${LIST}: approval line not understood: ${line}`);
    }
  }
  for (const r of rules.values()) if (!r.text) errors.push(`${LIST}: ${r.id} has no text`);
  return { rules, approvals, errors };
}

async function git(...args) {
  const o = await new Deno.Command("git", { args, stdout: "piped", stderr: "null" }).output();
  return o.success ? new TextDecoder().decode(o.stdout) : null;
}
// Reader of one version of the repository: "HEAD", another revision, or "" for the index. A missing file reads as null.
const reader = (rev) => {
  const seen = new Map();
  return (path) => seen.get(path) ?? (seen.set(path, git("show", `${rev}:${path}`)), seen.get(path));
};
const count = (list, x) => list.filter((y) => y === x).length;
const file = async (p) => { try { return await Deno.readTextFile(p); } catch { return null; } };

async function compare(before, after, diffArgs) {
  // A branch cut before the list existed is judged by the list beside this script (the main clone's, through the hook).
  const own = await before(LIST), baseText = own ?? await file(new URL("steward-rules.md", import.meta.url));
  if (baseText === null) return [];
  const base = parse(baseText);
  // Most commits touch neither the list nor a source: stop here.
  const changed = (await git("diff", "--name-only", "--no-renames", "-z", ...diffArgs))?.split("\0");
  if (changed && ![LIST, ...[...base.rules.values()].map((r) => r.source)].some((f) => changed.includes(f))) return [];
  const nextText = await after(LIST), next = parse(nextText);
  const problems = nextText === own ? [] : [...next.errors];
  // Counted, so the same words on the same day can approve a second change.
  const fresh = next.approvals.filter((a) => count(next.approvals, a) > count(base.approvals, a)).map((a) => a.match(APPROVAL));
  if (own !== null) for (const a of new Set(base.approvals)) if (count(next.approvals, a) < count(base.approvals, a)) problems.push(`${LIST}: approval line removed or changed: ${a}`);
  for (const r of base.rules.values()) {
    const now = next.rules.get(r.id);
    const listed = own === null || (now && now.text === r.text && now.source === r.source && now.date === r.date);
    const lost = holds(await before(r.source), r) && !holds(await after(r.source), r);
    if (listed && !lost) continue;
    const name = `${r.id} (${r.date}, ${r.source}): "${r.text}"`;
    const action = now ? "reworded" : "removed";
    if (!fresh.some((m) => m[1] === r.id && m[2] === action)) {
      problems.push(`${name}\n    ${lost ? `no longer in ${r.source}` : `changed or removed in ${LIST}`}; no new "${action}" approval line`);
    } else if (now && !holds(await after(now.source), now)) problems.push(`${name}\n    approved, but the new wording in ${LIST} is not in ${now.source}`);
    else if (!now && holds(await after(r.source), r)) problems.push(`${name}\n    approved for removal, but still in ${r.source}`);
  }
  return problems;
}

async function audit() {
  const top = (await git("rev-parse", "--show-toplevel"))?.trim() ?? ".";
  const text = await file(`${top}/${LIST}`);
  if (text === null) return [`${LIST}: missing`];
  const { rules, errors } = parse(text), problems = [...errors];
  if (!rules.size) problems.push(`${LIST}: no rules found`);
  for (const r of rules.values()) if (!holds(await file(`${top}/${r.source}`), r)) problems.push(`${r.id} (${r.date}): not found in ${r.source}: "${r.text}"`);
  return problems;
}

const since = Deno.args.indexOf("--since");
let problems;
if (Deno.args.includes("--staged")) problems = await compare(reader("HEAD"), reader(""), ["--cached"]);
else if (since >= 0) {
  // From the merge base, so rules that <rev> gained since are not reported as removed here.
  const name = Deno.args[since + 1], rev = name && (await git("merge-base", name, "HEAD"))?.trim();
  if (!rev) { console.error(`steward rules: no common history with revision ${name ?? ""}`); Deno.exit(2); }
  problems = await compare(reader(rev), reader("HEAD"), [rev, "HEAD"]);
} else problems = await audit();
if (problems.length) {
  console.error(`steward rules: ${problems.length} problem(s)\n` + problems.map((p) => `  ${p}`).join("\n") + `\nBlake approves such a change first; how to record it: "Approved changes" in ${LIST}.`);
  Deno.exit(1);
}
console.log("steward rules: clean");
