// PreToolUse hook (Edit|Write): block edits outside the active role card's `paths:`.
//   quarto run scripts/role-paths-hook.js     (reads the hook JSON on stdin)
// Role = hook input `agent_type`. No role, no card, no `paths:`, a path outside the repo, or any error: allow (fail open).
import { loadCards, outsidePaths, parseCard } from "./cards-check.js";

const asList = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const cardId = (role) => (role.startsWith("reviewer-") ? "reviewers" : role);

// Returns { deny: "reason" } or { allow: true }. `file` may be absolute or relative to `root`.
export async function decide({ role, file, root, cardsDir = `${root}/docs/cards` }) {
  try {
    if (!role || !file || !/^[\w-]+$/.test(role)) return { allow: true };
    const card = (await loadCards(cardsDir)).find((c) => c.pathId === `roles/${cardId(role)}`);
    if (!card?.fm || card.fm.paths === undefined) return { allow: true };
    const r = root.replace(/\\/g, "/").replace(/\/$/, ""), f = file.replace(/\\/g, "/");
    const rel = f.startsWith(r + "/") ? f.slice(r.length + 1) : /^([A-Za-z]:)?\//.test(f) ? null : f.replace(/^\.\//, "");
    if (rel === null || rel.startsWith("../")) return { allow: true };
    if (outsidePaths([rel], asList(card.fm.paths)).length) return { deny: `${rel} is outside the ${role} role card paths; report it to the Steward in Messages instead` };
    return { allow: true };
  } catch { return { allow: true }; }
}

if (import.meta.main) {
  try {
    const input = JSON.parse(await new Response(Deno.stdin.readable).text());
    const root = (input.cwd ?? Deno.cwd());
    const res = await decide({ role: input.agent_type, file: input.tool_input?.file_path, root });
    if (res.deny) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: res.deny } }));
  } catch { /* fail open */ }
  Deno.exit(0);
}
