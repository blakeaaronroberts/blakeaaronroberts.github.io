---
name: nextsteps
description: Steward master planning skill. Reads the inbox fresh, triages and bundles new items into proposed batches, builds the gameplan, finds work that can run in parallel, and prompts Blake to dispatch. Use whenever the Steward plans next steps, and when Blake says /nextsteps, /updateplan, /gameplan or /parallel, asks what is next, or has edited docs/UPDATES_FROM_BLAKE.md. Replaces the updateplan, gameplan and parallel skills.
---

# Next steps

Steward only. Terse (`steward-update` rules). Run the parts in order (the parallel check comes before the gameplan); skip a part that has nothing to do (say so in one line). Dispatch nothing without Blake's pick, and only through the `dispatch` skill.

## 1. Read state (never trust an earlier read)
- `git pull origin main` (stash only local edits if blocked; never discard Blake's changes).
- Read `docs/UPDATES_FROM_BLAKE.md` in full, even if read earlier this session.
- Read the open rows of `docs/STEWARD_HANDOFF.md` (the full row, never only the hook's truncated line; a row marked merged is not open). Check running agents (`ListAgents`).

## 2. Triage the inbox
An item is new if it sits in Startup Tasks, Bugs, Features or Other (non-empty, not already in Triage). Ignore empty `- ` stubs.
1. Order: Startup Tasks (outrank everything, including queued batches), Bugs (top priority), Features (place next to the batch they fit; `docs/STEWARD_HANDOFF.md`, `docs/GAMEPLAN.md`), Other (most convenient slot).
2. **Move, don't copy.** Cut each item's verbatim text from its section into Triage under `### Triaged <date>` with a `#### <batch ID>: <scope>` heading, leaving the source section an empty `- ` stub. Never delete Blake's text before it is in Triage. Write nothing else into the file (Blake, 2026-12-16).
3. **Bundle before proposing (Blake, 2026-12-18).** Merge same-role, same-area items into one batch for one agent, up to about 5 to 8 items or roughly 60K tokens. Propose it as numbered steps within one batch, each step ending "stop and report". Split a bundle only by difficulty or when it exceeds the budget, never one batch per screen. Different roles or unrelated areas stay separate batches.
4. Each bundle becomes a `Proposed` row (ID, one-line scope, role from `docs/cards/MATRIX.md`). Do not launch.

## 3. Parallel check (before the gameplan, so the plan shows what can really run together)
Skip if four agents are already running.
1. **Dashboard** (compact, before any prompt): `quarto run scripts/agent-usage.js` (agents, turns, tokens, context size, idle minutes); flags (turns over 40, context over about 150K, cached re-reads far above new tokens, idle over 15 minutes while "running"); session counters (hand-backs, dispatches, merges, compactions; checkpoint near at 5 hand-backs or 150K); `quarto run scripts/efficiency.js summary --since <7 days ago>` for sizing; repo state (`git status --short` count, commits ahead of `origin/main`, unmerged branches, worktrees, open approvals); blocked items (waiting on Blake; environment). Never read `docs/efficiency/log.jsonl` directly.
2. **Running now:** each agent's batch file, worktree, `git diff --stat origin/main...<branch>`. Count free slots (max four).
3. **Candidates:** Proposed and queued rows (read the whole row; drop anything already merged), plus approved Triage items. Drop any that wait on a running batch, need a Blake decision, or lack an available agent type.
4. **Conflict test:** map paths with `docs/cards/MATRIX.md` (first table, about 62 lines) and the batch file. Reject a candidate that shares a file or directory with a running agent, shares a shell or rail dependency, or restyles a tool another agent is building. When branches exist run `quarto run scripts/overlap-check.js <branchA> <branchB>`. A candidate needing a running agent's output is "later".
5. **Always safe:** read-only work (reviews, audits, render checks). Offer a Haiku render check after any merge group (standing permission).

## 4. Gameplan (output exactly, after the parallel check)
```
Big picture: <one sentence: where the suite is heading>
Running: ID (purpose), ID (purpose)
Next (in order):
- ID: purpose (<=10 words)
Later / floating: ID, ID (grouped by theme)
Needs you: <only if a decision is pending, via AskUserQuestion; otherwise omit>
```
Group "Next" lines that passed the parallel check as one parallel set (mark it "parallel:" and list the IDs) and order the rest after the batch they depend on; max 8 "Next" lines; group the rest by theme; no status history, no test counts, no file paths. Order: bugs, then integration, then simulator depth, then the rest.

## 4b. Rundown (Blake, 2026-12-18)
Always follow the gameplan with `Where we are:` (at most 6 lines): what is merged and live since the last report, what is built but unmerged or unchecked, what is blocked on Blake, and the size of each proposed batch (files, steps, turns). Give it before the dispatch prompt, so Blake can decide with the whole picture. Never dispatch a batch Blake has not asked for by name; a proposed row is not a request.

## 5. Prompt and dispatch
One `AskUserQuestion` (multi-select, up to four options, recommended first, include "None") covering the proposed batches and parallel picks. Each option: batch ID, role, model and effort, estimated tokens and turns, difficulty, what it unblocks, the paths it owns. Dispatch each pick through the `dispatch` skill (worktree by hand if harness isolation is refused, dispatch-log line, handoff row to `In progress`).

Do not edit `VISION.md`. Run the privacy scan before any push.
