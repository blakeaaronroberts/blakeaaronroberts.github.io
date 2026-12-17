// Move Triage lines older than the last N from docs/UPDATES_FROM_BLAKE.md to docs/updates-archive.md.
// Decision lines stay. Idempotent.  quarto run scripts/archive-triage.js [keep=10]
export function archive(md, keep = 10) {
  const lines = md.split("\n");
  const s = lines.findIndex((l) => /^## Triage\s*$/.test(l));
  if (s < 0) return { main: md, moved: [] };
  let e = lines.findIndex((l, i) => i > s && /^## /.test(l));
  if (e < 0) e = lines.length;
  const isItem = (l) => /^-\s/.test(l) && !/^-\s*Decision\b/i.test(l);
  const idx = []; for (let i = s + 1; i < e; i++) if (isItem(lines[i])) idx.push(i);
  const mv = new Set(idx.slice(0, Math.max(0, idx.length - keep)));
  return { main: lines.filter((_, i) => !mv.has(i)).join("\n"), moved: [...mv].map((i) => lines[i]) };
}
if (import.meta.main) {
  const root = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
  const f = `${root}/docs/UPDATES_FROM_BLAKE.md`, a = `${root}/docs/updates-archive.md`;
  const { main, moved } = archive(Deno.readTextFileSync(f), +(Deno.args[0] ?? 10));
  if (moved.length) {
    let cur = ""; try { cur = Deno.readTextFileSync(a); } catch { cur = "# Updates archive\n\nTriage lines moved out of UPDATES_FROM_BLAKE.md (scripts/archive-triage.js).\n\n"; }
    Deno.writeTextFileSync(a, cur.replace(/\n*$/, "\n") + moved.join("\n") + "\n");
    Deno.writeTextFileSync(f, main);
  }
  if (moved.length) console.log(`archived ${moved.length}`);
}
