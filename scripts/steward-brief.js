// SessionStart hook: compact Steward brief. quarto run scripts/steward-brief.js
// Open handoff rows, last 3 Messages, git status/worktrees, untriaged count. Fails open (prints what it can).
const dec = (b) => new TextDecoder().decode(b);
const read = (f) => { try { return Deno.readTextFileSync(f); } catch { return ""; } };
const git = async (...a) => { try { return dec((await new Deno.Command("git", { args: a, stdout: "piped", stderr: "null" }).output()).stdout).trim(); } catch { return ""; } };

export function openRows(md) {
  return md.split("\n").filter((l) => /^\|\s*[A-Z][\w.-]*\s*\|/.test(l) && !/^\|\s*Batch\s*\|/.test(l))
    .filter((l) => { const c = l.split("|"); return !/^\s*(Merged|Done)\b/i.test(c[3] ?? ""); })
    .map((l) => { const c = l.split("|").map((s) => s.trim()); return `${c[1]} | ${c[3].slice(0, 90)}`; });
}
export function lastMessages(md, n = 3) {
  const m = md.split(/^## Messages\s*$/m)[1]?.split(/^## /m)[0] ?? "";
  return m.split("\n").filter((l) => /^\d{4}-\d{2}-\d{2}/.test(l)).slice(-n).map((l) => l.slice(0, 300));
}
const NUMS = (t) => { const out = new Set(); for (const m of t.matchAll(/(\d+)\s*(?:to|-)\s*(\d+)/g)) for (let i = +m[1]; i <= +m[2] && i < 100; i++) out.add(i); for (const m of t.matchAll(/\d+/g)) if (+m[0] < 100) out.add(+m[0]); return out; };
// Item numbers already decided: "Decision ... Startup 1", "Features 1 to 5", "Bug 2" on Decision lines.
export function decidedItems(md) {
  const d = { Startup: new Set(), Bugs: new Set(), Features: new Set(), Other: new Set() };
  for (const l of md.split("\n")) {
    if (!/^\s*-\s*Decision\b/i.test(l)) continue;
    for (const m of l.matchAll(/\b(Startup|Bugs?|Features?|Other)(?: tasks?| items?)?\s+(\d+(?:\s*(?:,|and|to|-)\s*\d+)*)(?![\d-])/gi)) {
      const k = /^st/i.test(m[1]) ? "Startup" : /^b/i.test(m[1]) ? "Bugs" : /^f/i.test(m[1]) ? "Features" : "Other";
      for (const n of NUMS(m[2])) d[k].add(n);
    }
  }
  return d;
}
export function untriaged(md) {
  const dec = decidedItems(md);
  let n = 0, sec = null;
  for (const l of md.split("\n")) {
    if (/^## /.test(l)) sec = (l.match(/^## (Startup Tasks|Bugs|Features|Other)\b/) ?? [])[1]?.split(" ")[0] ?? null;
    else if (sec) {
      const m = l.match(/^\s*(\d+)\.\s+(\S.*)/);
      if (m && !dec[sec].has(+m[1]) && !/\b(done|merged|decided)\b|\[x\]/i.test(m[2].slice(0, 80))) n++;
    }
  }
  return n;
}
export function compactRows(md, { max = 12, since = "2026-12-11" } = {}) {
  const rows = openRows(md).map((r) => r.split(" | "));
  const msgs = (md.split(/^## Messages\s*$/m)[1]?.split(/^## /m)[0] ?? "").split("\n").filter((l) => /^\d{4}-\d{2}-\d{2}/.test(l));
  const act = (id) => msgs.filter((l) => l.slice(0, 10) >= since && l.includes(id)).length;
  const scored = rows.map(([id, st]) => ({ id, st, a: act(id) }));
  const shown = scored.filter((r) => r.a > 0 && !/^open$/i.test(r.st)).sort((x, y) => y.a - x.a).slice(0, max);
  const keep = new Set(shown.map((r) => r.id));
  const old = scored.filter((r) => !keep.has(r.id)).map((r) => r.id);
  return [...shown.map((r) => `${r.id} | ${r.st}`), ...(old.length ? [`${old.length} older open batches: ${old.join(", ")}`] : [])];
}

export function flagLines(handoff, updates) {
  return [`triage needed: ${untriaged(updates) > 0 ? "yes" : "no"}`, `checkpoint block: ${/^## Steward state\s*$/m.test(handoff) ? "yes" : "no"}`];
}

export async function brief(root) {
  const h = read(`${root}/docs/STEWARD_HANDOFF.md`), u = read(`${root}/docs/UPDATES_FROM_BLAKE.md`);
  return [...flagLines(h, u), "== Open batches ==", ...compactRows(h), "== Last messages ==", ...lastMessages(h),
    "== git ==", await git("-C", root, "status", "-sb"), "== worktrees ==", await git("-C", root, "worktree", "list"),
    `== Untriaged items in UPDATES_FROM_BLAKE.md: ${untriaged(u)} ==`].join("\n");
}

if (import.meta.main) {
  try { console.log(await brief(new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, ""))); } catch { /* fail open */ }
  Deno.exit(0);
}
