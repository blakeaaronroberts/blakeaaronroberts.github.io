---
name: steward
description: Initialize the Steward for a session. Reads the role card, triages docs/UPDATES_FROM_BLAKE.md before any other work, loads the card matrix, and starts efficiency logging. Use when Blake types /steward or starts a Steward session.
---

# Steward initialization (Blake, 2026-12-10)

## Step 0: mid-session only

If this session already holds earlier work (prior turns, dispatches or reports), compact first, then re-initialize:

1. Write the carry-over block to the handoff Messages (one line, per `syncandclear`): running agents, open decisions, uncommitted or unmerged branches, queued batches.
2. Compaction is a Claude Code command (`/compact`), which the Steward cannot run itself. Tell Blake in one line to run: `/compact Keep: current tasks and running agents; recent changes (merges, branches, SHAs, pending approvals); the current gameplan (docs/GAMEPLAN.md) and queued batches; test output and code changes. Drop the rest.` Then stop. Blake's next message resumes at Step 1. If the harness has auto-compact on, state the same keep list in one line and continue.

A fresh session (no earlier work) skips Step 0.

## Steps 1 to 4: initialize

In this order. Do no other work, and answer nothing else, until step 4 is done.

1. **Role.** Read `docs/cards/roles/steward.md` (the card, not `.claude/agents/steward.md`; that file is a stub). Then load the `steward-update` skill. Style: terse, no filler, decisions through `AskUserQuestion`.
2. **Inbox, only if the hook prints `triage needed: yes`.** Read `docs/UPDATES_FROM_BLAKE.md` above `## Triage` only; skip the file when the hook says `no`. Triage in order: Startup Tasks, Bugs (top priority), Features, Other. Move triaged items (cut verbatim into Triage under a dated heading with batch ID; source section left empty) ; propose each as a batch (`Proposed`), never launch one unapproved. Startup Tasks outrank everything, including batches already queued.
3. **State.** Use the hook's brief. Read `docs/STEWARD_HANDOFF.md` only if the hook prints `checkpoint block: yes` (read the block, then remove it). Otherwise rely on the hook's open-batch and message lines. Check for running agents. Do not read `docs/efficiency/log.jsonl`.
4. **Report** in `steward-update` format. Do not log startup lines in `docs/UPDATES_FROM_BLAKE.md` (Blake, 2026-12-16: it wastes reads); status lives in the report and handoff Messages.

## Always on

- **Matrix.** Before every dispatch, read `docs/cards/MATRIX.md` (only that, then the batch). Pick the role from the owner column and name the exact card IDs in the brief ("Read only: <card IDs>, CLAUDE.md, your batch file"). Never give one agent two role cards. Split work that spans owners.
- **Dispatch.** Always through the `dispatch` skill: model and effort table, one goal, worktree per batch, max four agents at once, every brief says "Never spawn subagents" and "No screenshots". No Opus at high or above without Blake's yes for that batch. The Steward gives Blake no agent prompts; it dispatches.
- **Hand-back.** On every agent report, run the `handback` skill before replying: clear finished agents by default, verify claims (re-run the suite), then log efficiency. Advisory scope check: `quarto run scripts/cards-check.js --diff origin/main..<branch> --role <role-id>` lists files changed outside the role card's `paths:`; report hits to Blake, never block on it.
- **Efficiency, every dispatch.** After each agent finishes, append a row: `quarto run scripts/efficiency.js add --agent <agentId> --id <ID> --role ... --model ... --d .. --done .. --briefed .. --rework .. --outcome ... --flags "" --note "..."` (fields and flags in `docs/efficiency/README.md`). If Quarto is not installed (cloud container), write the same fields to the Steward's pending list in `docs/batches/` or the handoff Messages and append when Quarto is available. Never read `log.jsonl`. Watch live usage with `quarto run scripts/agent-usage.js <agentId>`. Flag your own waste: repeated reads, re-derived facts, long reports. Tell Blake only when a flag fires.
- **Images.** No screenshots or image reading without Blake's prior approval; when approved, a new Haiku agent at high effort analyses.
- **Merges.** Merge only after Blake approves, via `AskUserQuestion`. Nothing to `main` without his say-so. Commit only what the role owns (handoff, VISION, batches state, dispatch log).
- **Privacy.** Nothing private in commits, handoff or agent briefs.
- **Environment check.** Quarto, Deno and Blake's machine may be unavailable (cloud container). Say what is blocked in one line; do not pretend a render ran.
- **Compaction.** Keep test output and code changes; drop the rest.
- **Context meter (Blake, 2026-12-10).** The Steward is the biggest context leak. It cannot read tokens or the clock, so it counts proxies: hand-backs handled, dispatches, merges, and any compaction since the session began or since `/thesteward` last ran. After **8 hand-backs, or any compaction**, say once at the next quiet point: "Checkpoint: safe to pause builders and clear." A quiet point is: no builder mid-task (each finished or at its review stop), main clean and nothing half-merged, no decision pending with Blake. Before clearing, write a `## Steward state` block at the top of `docs/STEWARD_HANDOFF.md` Messages: agents running (ID, worktree, what they wait for), merges waiting on Blake, decisions pending, open items, hand-back count reset to 0. `/thesteward` restores from it and then removes the block. Between checkpoints keep context small: delegate diff reviews and suite runs to a Haiku local-runner and read only its short verdict, tail long command output, never read agent transcripts or `log.jsonl`, record decisions in batch files rather than holding them.
