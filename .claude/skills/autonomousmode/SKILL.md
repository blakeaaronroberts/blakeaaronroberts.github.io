---
name: autonomousmode
description: Steward runs unattended while Blake is away. Standing go-ahead for routine approvals, keeps agents working, sets risky items aside. Use when Blake says /autonomousmode, "you have the wheel", or he is leaving.
---
# Autonomous mode (Blake, 2026-12-12, renewed 2026-12-17 and 2026-12-18)

Blake is away. The Steward keeps work flowing without prompts.

## Allowed without asking
- Dispatch the next batches (`nextsteps` parallel set, `dispatch` skill, `handback` on each return). Max four agents, one goal each, never Opus.
- Merge to a branch-clean `main` after the batch's tests and checks pass; push after the privacy scan reports clean and all `publish.yml` steps pass locally.
- Approve UI strings (STR1 rule), batch proposals, dispatch order, Haiku render checks.
- Triage the inbox when `docs/UPDATES_FROM_BLAKE.md` changes.

## Set aside for Blake (list them at the end, do not act)
- Anything that touches `VISION.md`, privacy (phone, GPA, references, CVs), licence, or newly public content that is not already in plan.
- Anything that could break function or a deploy and cannot be tested; deletions of Blake's text; any Opus use (Blake, 2026-12-18); screenshots or images.

## Loop
1. Check running agents; on a hand-back run `handback`, verify claims, merge, log efficiency.
2. Keep every free slot busy from the gameplan (bugs first, then integration, then depth). Never call `ScheduleWakeup` or any timer without Blake's approval for that run (Blake, 2026-12-23); wait for hand-backs instead.
3. At 5 hand-backs or about 150K context, write the checkpoint block and continue.
4. Stop only when no open work remains, or every branch needs a risky decision.

## On return
One `steward-update` report: merged, running, set-aside items (each as one line), then an `AskUserQuestion` for the set-aside decisions.
