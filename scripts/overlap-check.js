// Files changed vs main in both branches; exit 1 on overlap.  quarto run scripts/overlap-check.js <branchA> <branchB>
export function overlap(a, b) { const s = new Set(b); return a.filter((f) => s.has(f)); }
const changed = async (br) => {
  const o = await new Deno.Command("git", { args: ["diff", "--name-only", `main...${br}`], stdout: "piped", stderr: "null" }).output();
  return new TextDecoder().decode(o.stdout).split("\n").map((s) => s.trim()).filter(Boolean);
};
if (import.meta.main) {
  const [a, b] = Deno.args;
  if (!a || !b) { console.error("usage: overlap-check.js <branchA> <branchB>"); Deno.exit(2); }
  const o = overlap(await changed(a), await changed(b));
  console.log(o.length ? `OVERLAP (${o.length}):\n${o.join("\n")}` : "no overlap");
  Deno.exit(o.length ? 1 : 0);
}
