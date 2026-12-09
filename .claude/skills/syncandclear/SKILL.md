---
name: syncandclear
description: Save state, then clear the session. Use when Blake says "syncandclear". Same procedure for the Steward, every builder, the Scribe and any other agent. Steward runs it across all agents in a fixed order.
---

# Sync and clear

Purpose: nothing lives only in a context window. Write state to the repo, then
clear. Never clear with unsaved work.

## Any agent (builder, Scribe, deck, reviewer)
1. Finish or park the step in hand. Commit to your own branch (builders) or
   docs (Scribe); never merge or push other branches.
2. Write your state: Status cell and Messages line in `docs/STEWARD_HANDOFF.md`,
   and your batch file `docs/batches/<ID>.md`: done, in progress (exact next
   step), blocked (one decision for Blake), files touched, unapproved strings.
3. Reply in at most three lines: `Saved: <ID>. Next: <step>. Blocked: <none|decision>.`
4. Stop. Then the session is cleared (Steward does it, or Blake).

## Steward
Order, always:
1. Ask each running agent to syncandclear (`SendMessage`); wait for each
   "Saved" reply. Do not clear an agent that has not replied; report it.
2. Verify and merge anything finished and verified (checks).
3. Write own state: handoff rows, `docs/dispatch-log.md`, memory notes, and a
   `Resume:` line in Messages (running batches, merges done, open defaults,
   next three dispatches). Rewrite `docs/GAMEPLAN.md`, Blake's short between-runs
   summary (Blake, 2026-12-07): date, where we are, next, later, known issues;
   under one screen. Commit it with the handoff.
4. Log each agent you are about to clear (usage, difficulty, tasks done, rework,
   flags) with `quarto run scripts/efficiency.js add --agent <agentId> ...` (fills usage from the transcript). Fields and scoring are in
   `docs/efficiency/README.md`. Never read `docs/efficiency/log.jsonl`; only the
   process reviewer does, through the script. Also log agents that end without a clear.
5. Clear the builders' sessions (`clear_session`), then your own last.
6. Reply in five lines or fewer: merged, running (none), Resume line, defaults taken.

## Message cap and clearing (Blake, 2026-12-09)
Run each agent on one goal. Around message 10 to 15 ask for a concise recap with
decisions and open items; around 15 to 20 ask for a tight context block for a new
chat, then syncandclear and paste the block into a new thread. Run `/clear`
between tasks.

## Weekly card refresh (Blake deploys the Scribe after the Steward clears)
Steward leaves a `Gameplan change:` line in Messages (what moved this week:
batches merged, areas changed, modules added or retired). The Scribe then runs
`docs/recipes/card-refresh.md`, and is syncandcleared last.

## Standing rule (Blake, 2026-12-04)
Every time a builder, Scribe or any other agent finishes and reports, the
Steward syncandclears it: confirm its state is saved in the handoff, then clear
its session. Do not leave finished agents holding context. When a builder hits
a decision only Blake can make, pause that builder (state saved), dispatch
another batch, and prompt Blake with AskUserQuestion.
