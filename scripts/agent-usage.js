// Token usage of subagents, from their saved transcripts. Prints one line per agent; never prints transcript text.
// Run: quarto run scripts/agent-usage.js [agentId ...]    (no ids: every agent touched in the last 6 hours)
// Columns: turns, out = output tokens, new = input + cache-created tokens, cached = cache-read tokens (re-read context),
//          ctx = size of the latest context window, age = minutes since last write, desc = description.
const home = Deno.env.get("USERPROFILE") || Deno.env.get("HOME");
const root = `${home}/.claude/projects`;
const want = new Set(Deno.args.map((a) => a.replace(/^agent-/, "")));
const found = {}; // id -> {path, size}
for (const p of Deno.readDirSync(root)) {
  if (!p.isDirectory) continue;
  for (const s of Deno.readDirSync(`${root}/${p.name}`)) {
    if (!s.isDirectory) continue;
    const sub = `${root}/${p.name}/${s.name}/subagents`;
    let ents; try { ents = [...Deno.readDirSync(sub)]; } catch { continue; }
    for (const e of ents) {
      const m = e.name.match(/^agent-(.+)\.jsonl$/);
      if (!m) continue;
      const id = m[1], path = `${sub}/${e.name}`, st = Deno.statSync(path);
      if (want.size ? !want.has(id) : Date.now() - st.mtime.getTime() > 6 * 3600e3) continue;
      if (!found[id] || st.size > found[id].size) found[id] = { path, size: st.size, mtime: st.mtime };
    }
  }
}
const k = (n) => (n / 1000).toFixed(1) + "k";
for (const [id, f] of Object.entries(found)) {
  const seen = new Map();
  for (const line of Deno.readTextFileSync(f.path).split("\n")) {
    if (!line.includes('"usage"')) continue;
    let j; try { j = JSON.parse(line); } catch { continue; }
    const u = j.message?.usage; if (!u) continue;
    seen.set(j.message.id || line.length + ":" + seen.size, u);
  }
  let out = 0, nw = 0, cached = 0, ctx = 0;
  for (const u of seen.values()) {
    out += u.output_tokens || 0;
    nw += (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0);
    cached += u.cache_read_input_tokens || 0;
    ctx = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0);
  }
  let desc = ""; try { desc = JSON.parse(Deno.readTextFileSync(f.path.replace(/\.jsonl$/, ".meta.json"))).description || ""; } catch {}
  const age = Math.round((Date.now() - f.mtime.getTime()) / 60000);
  if (Deno.env.get("AGENT_USAGE_JSON")) { console.log(JSON.stringify({ id, turns: seen.size, out, new: nw, cached, ctx })); continue; }
  console.log(`${id.slice(0, 9)} turns=${seen.size} out=${k(out)} new=${k(nw)} cached=${k(cached)} ctx=${k(ctx)} age=${age}m ${desc}`);
}
if (!Object.keys(found).length) console.log("no matching agents");
