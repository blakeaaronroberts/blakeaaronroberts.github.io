---
name: handback
description: Steward procedure when a builder, designer, reviewer or other agent reports back. Decides clear-or-keep, defaults to clearing the agent and starting a fresh one for the next task. Use on every agent hand-back or task notification.
---
# Hand-back rule (Blake, 2026-12-09)

Run this on EVERY agent hand-back, before replying to Blake or anything else.

1. **Classify the agent.**
   - *Finished its task* (report says done, committed, or its goal is delivered): **clear it.** Default.
   - *Mid-task and needs something* (a decision, an answer, a fix to its own work, a piece of the same job): **keep it**, answer through `SendMessage`, and note why in one line.
   - *Blocked on Blake*: pause it; ask Blake with `AskUserQuestion`; keep it until answered.
2. **If clearing:** log it (`quarto run scripts/efficiency.js add --agent <agentId> ...`, see `docs/efficiency/README.md`), record state per the syncandclear skill (handoff row, dispatch log), then never `SendMessage` it again. A sub-agent that has finished is simply left done; do not resume it for new work.
3. **Next task = new agent.** Dispatch it fresh (dispatch skill) with a brief from the handoff row and `docs/batches/`. Do not give a finished agent a second goal. Exception: finishing the same job's leftovers ("touch a job once") may resume the agent only while its context is still small and the leftovers are part of the original goal.
4. **Same-pass rule:** before clearing, check its report for leftovers, open items or "not done" lines. Fold them into the same agent's current work (keep) or into the next brief; never leave them as a vague follow-up.
5. **Merge decisions** still go to Blake via `AskUserQuestion`; clearing does not need his approval.
6. State the outcome to Blake in one line: `Cleared: ID` or `Kept: ID (reason)`.

## Efficiency rules (Blake, 2026-12-11, EFF1)
- **Always pass every required field** to `efficiency.js add` in one call (line 7 of `docs/efficiency/README.md`: --agent --id --role --model --effort --min --msgs --d --done --briefed --rework --outcome --flags --note; `n/a` if unknown). Blake, 2026-12-23.
- Batch every pending decision from one hand-back (merge, strings, follow-up dispatch) into a single `AskUserQuestion`.
- Call `quarto run scripts/bookkeeping-commit.js` with each merge (handoff row, dispatch log, efficiency log in one commit). Scripts arrive with the `eff1` branch; until merged, commit by hand.
