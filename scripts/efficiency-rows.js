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
