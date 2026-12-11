// Commit only docs/dispatch-log.md and docs/efficiency/log.jsonl if modified.  quarto run scripts/bookkeeping-commit.js
export const FILES = ["docs/dispatch-log.md", "docs/efficiency/log.jsonl"];
export const MESSAGE = "Steward: bookkeeping\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>";
export function modified(porcelain) {
  return porcelain.split("\n").filter(Boolean).map((l) => l.slice(3).trim()).filter((f) => FILES.includes(f));
}
const git = async (cwd, ...a) => { const o = await new Deno.Command("git", { args: a, cwd, stdout: "piped", stderr: "piped" }).output(); return { code: o.code, out: new TextDecoder().decode(o.stdout) }; };
export async function run(cwd) {
  const st = await git(cwd, "status", "--porcelain", "--", ...FILES);
  const fs = modified(st.out);
  if (!fs.length) return "nothing to commit";
  const c = await git(cwd, "commit", "-m", MESSAGE, "--only", "--", ...fs);
  return c.code === 0 ? `committed ${fs.join(", ")}` : "commit failed";
}
if (import.meta.main) console.log(await run(Deno.cwd()));
