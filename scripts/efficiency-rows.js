// Folds a row into a report: one per agent. The SubagentStop hook appends unscored rows; a scored row wins.
export function upsert(rows, row) {
  if (!row.agent) return [...rows, row];
  const same = (r) => r.agent === row.agent || r.id === row.agent;
  const old = rows.filter(same);
  const scored = old.findLast((r) => r.d != null);
  // An unscored row only refreshes the usage of a scored one.
  const usage = Object.fromEntries(["tokens", "cached", "tools"].filter((k) => row[k] != null).map((k) => [k, row[k]]));
  const next = row.d == null && scored ? { ...scored, ...usage, agent: row.agent } : row;
  return [...rows.filter((r) => !same(r)), next];
}

// Flags. T: agent ran over 40 turns. V counts only merged outcomes, never review.
export function fixFlags(row) {
  let f = String(row.flags || "");
  if (row.outcome === "review") f = f.replaceAll("V", "");
  if (row.tools > 40 && !f.includes("T")) f += "T";
  return f;
}
// The SubagentStop hook writes no row when it knows neither usage nor role.
export const skipRow = (row) => row.tokens == null && (!row.role || row.role === "n/a");
// Mean tokens per effort level (rows without effort are left out).
export function tokensByEffort(rows) {
  const g = {};
  for (const r of rows) if (r.effort && r.effort !== "n/a" && r.tokens != null) (g[r.effort] ||= []).push(r.tokens);
  return Object.fromEntries(Object.entries(g).map(([k, a]) => [k, Math.round(a.reduce((s, x) => s + x, 0) / a.length)]));
}
