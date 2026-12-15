// Efficiency log tool. Run: quarto run scripts/efficiency.js <command> [--key value ...]
//   add      append a row (Steward); summary and flags count each --agent once. --agent <agentId> fills tokens (output + new input), tools (turns) and cached from the transcript. Needs --id --role --model --d --done --briefed;
//            optional --effort low|medium|high|n/a --tokens --tools --min --msgs --rework --outcome --flags --note
//   summary  per role+model totals and mean yield (reviewer). Filters: --since YYYY-MM-DD --role X --flag R
//   flags    count of each flag letter (reviewer). Same filters.
//   tail     last N rows, default 10 (--n 20)
// Nobody reads docs/efficiency/log.jsonl directly; use this script.
import { upsert, fixFlags, skipRow, tokensByEffort } from "./efficiency-rows.js";
const LOG = new URL("../docs/efficiency/log.jsonl", import.meta.url);
const [cmd = "summary", ...rest] = Deno.args;
const o = {};
for (let i = 0; i < rest.length; i += 2) o[rest[i].replace(/^--/, "")] = rest[i + 1];
const num = (v) => (v === undefined || v === "n/a" ? null : Number(v));
const read = () => {
  let t = "";
  try { t = Deno.readTextFileSync(LOG); } catch { return []; }
  return t.split("\n").filter(Boolean).map((l) => JSON.parse(l));
};
const score = (r) => {
  const delivered = r.d != null && r.done != null ? r.d * r.done : null;
  const cost = r.tokens != null ? r.tokens / 100000 : null;
  return { delivered, cost, yield: delivered != null && cost ? +(delivered / cost).toFixed(2) : null };
};
// The log is append-only; reports fold each agent's rows into one so it is counted once.
const filt = (rows) => rows.reduce(upsert, []).filter((r) =>
  (!o.since || r.date >= o.since) && (!o.role || r.role === o.role) &&
  (!o.flag || fixFlags(r).includes(o.flag)));
const mean = (a) => { a = a.filter((x) => x != null); return a.length ? +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(2) : null; };
if (cmd === "add") {
  if (o.agent) {
    const script = decodeURIComponent(new URL("./agent-usage.js", import.meta.url).pathname).replace(/^\/(\w:)/, "$1");
    const r = new Deno.Command("quarto", { args: ["run", script, o.agent], env: { AGENT_USAGE_JSON: "1" }, stdout: "piped" }).outputSync();
    try { const u = JSON.parse(new TextDecoder().decode(r.stdout).trim().split("\n").pop()); o.tokens ??= String(u.out + u.new); o.tools ??= String(u.turns); o.cached = u.cached; } catch { console.error("agent-usage failed; pass --tokens"); }
  }
  for (const k of ["id", "role", "model", "d", "done", "briefed"]) if (o[k] === undefined) { console.error("missing --" + k); Deno.exit(1); }
  const row = { date: o.date || new Date().toISOString().slice(0, 10), id: o.id, role: o.role, model: o.model,
    tokens: num(o.tokens), cached: num(o.cached), tools: num(o.tools), min: num(o.min), msgs: num(o.msgs), d: num(o.d),
    done: num(o.done), briefed: num(o.briefed), rework: num(o.rework) ?? 0, outcome: o.outcome || "merged",
    flags: o.flags || "", note: o.note || "" };
  if (o.effort) row.effort = o.effort;
  if (o.agent) row.agent = o.agent;
  if (skipRow(row)) { console.log("skipped: no usage and no role"); Deno.exit(0); }
  row.flags = fixFlags(row);
  Deno.writeTextFileSync(LOG, JSON.stringify(row) + "\n", { append: true });
  console.log("logged", row.id, "yield", score(row).yield);
} else if (cmd === "tail") {
  const rows = read(); const n = num(o.n) ?? 10;
  for (const r of rows.slice(-n)) console.log(JSON.stringify({ ...r, ...score(r) }));
} else if (cmd === "flags") {
  const c = {};
  for (const r of filt(read())) for (const f of fixFlags(r)) c[f] = (c[f] || 0) + 1;
  console.log(JSON.stringify(c));
} else if (cmd === "summary") {
  const g = {}, all = filt(read());
  for (const r of all) (g[r.role + " / " + r.model] ||= []).push(r);
  for (const [k, rs] of Object.entries(g)) {
    const sc = rs.map(score);
    console.log(`${k}: n=${rs.length} tokens_k=${Math.round(rs.reduce((s, r) => s + (r.tokens || 0), 0) / 1000)} ` +
      `yield=${mean(sc.map((s) => s.yield))} msgs=${mean(rs.map((r) => r.msgs))} rework=${mean(rs.map((r) => r.rework))} ` +
      `completion=${mean(rs.map((r) => r.done != null && r.briefed ? r.done / r.briefed : null))}`);
  }
  const e = tokensByEffort(all);
  if (Object.keys(e).length) console.log("mean tokens by effort: " + Object.entries(e).map(([k, v]) => `${k}=${v}`).join(" "));
} else { console.error("unknown command"); Deno.exit(1); }
