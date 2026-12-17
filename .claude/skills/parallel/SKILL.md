---
name: parallel
description: Find work that can run alongside the current agents without file conflicts, then prompt Blake to dispatch it. Use when Blake types /parallel or asks what can run in parallel.
---

# Parallel work check

Steward only. Terse (`steward-update` rules). Dispatch nothing without Blake's pick.

0. **Dashboard (print first, in a compact table, before any prompt).**
   - **Agents this session:** `quarto run scripts/agent-usage.js` (no ids; last 6 hours). Per agent: ID, role, state (running, handed back, cleared), turns, output tokens, new input, cached re-reads, context size, minutes since last write. Totals row: agents, turns, output plus new tokens, cached tokens.
   - **Flags:** turns over 40 (flag T), context over about 150K, cached re-reads far above new tokens (context leak), any agent idle more than 15 minutes while "running".
   - **Session counters:** hand-backs, dispatches, merges and compactions so far, the Steward's own context size, and whether the 5-hand-back or 150K checkpoint threshold is near.
   - **History for sizing:** `quarto run scripts/efficiency.js summary --since <7 days ago>`: mean tokens per effort and per role, merged-versus-rework rate. Use it to estimate each candidate's cost; show the estimate as "about N tokens" beside each option.
   - **Repo state:** `git status --short` count, branches ahead of `origin/main` (merged but unpushed commits), unmerged agent branches waiting on Blake, open approvals (strings, merges, decisions), worktrees (flag stale locked ones).
   - **Blocked:** one line each for what waits on Blake and what is blocked by environment (missing agent type, no Quarto, harness worktree refusal).
   Never read `docs/efficiency/log.jsonl` directly; use the scripts.
1. **Running now.** List running agents (ID, role) and the paths each owns: its batch file in `docs/batches/<ID>.md`, its worktree (`git worktree list`) and `git diff --stat origin/main...<branch>` for files already touched. Count slots: max four agents. Zero slots free: say so and stop.
2. **Candidates.** Collect `Proposed` and queued rows in `docs/STEWARD_HANDOFF.md` plus approved items in the Triage section of `docs/UPDATES_FROM_BLAKE.md` (read only the Triage heads, not the whole file). Drop any that wait on a running batch, need a Blake decision, or lack an available agent type (check the Agent tool's list; a missing type means "deferred to next session").
3. **Conflict test.** For each candidate map its paths with `docs/cards/MATRIX.md` (first table, about 62 lines) and its batch file. Reject it if it shares a file or directory with a running agent, shares a shell or rail dependency, or restyles a tool another agent is building. When the branches already exist run `quarto run scripts/overlap-check.js <branchA> <branchB>`. A candidate that needs the output of a running agent is "later", not parallel.
4. **Also safe by default.** Read-only work (reviews, audits, render checks) never conflicts. Offer a Haiku render check after any merge group (standing permission).
5. **Prompt.** One `AskUserQuestion`, multi-select, up to four options. Each option: batch ID, role, model and effort, estimated tokens and turns (from the efficiency summary), difficulty, what it unblocks, and the paths it owns, so Blake sees why it is safe. Recommended first. Include "None". If nothing is safe, say so in one line and skip the prompt.
6. **Dispatch.** For each pick go through the `dispatch` skill (worktree by hand if harness isolation is refused, dispatch log line, handoff row to `In progress`). Run the matching overlap check before launching.
