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
export function untriaged(md) {
  let n = 0, on = false;
  for (const l of md.split("\n")) {
    if (/^## /.test(l)) on = /^## (Startup Tasks|Bugs|Features|Other)\b/.test(l);
    else if (on && /^\s*\d+\.\s+\S/.test(l)) n++;
  }
  return n;
}

export async function brief(root) {
  const h = read(`${root}/docs/STEWARD_HANDOFF.md`), u = read(`${root}/docs/UPDATES_FROM_BLAKE.md`);
  return ["== Open batches ==", ...openRows(h), "== Last messages ==", ...lastMessages(h),
    "== git ==", await git("-C", root, "status", "-sb"), "== worktrees ==", await git("-C", root, "worktree", "list"),
    `== Untriaged items in UPDATES_FROM_BLAKE.md: ${untriaged(u)} ==`].join("\n");
}

if (import.meta.main) {
  try { console.log(await brief(new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, ""))); } catch { /* fail open */ }
  Deno.exit(0);
}
