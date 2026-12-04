---
name: dispatch
description: Steward procedure for launching a builder, deck, UX or reviewer agent. Turns Blake's request into a short, strategic brief with role, model, effort, scope and skills; asks clarifying questions first; logs the dispatch and spots recurring work that deserves a recipe. Use whenever starting, restarting or briefing any subagent.
---

# Dispatch

Use this every time an agent is launched, so briefs are consistent and small.
The agent's role file, vision card and skill cards already carry what it must
know; the brief carries only what is new.

## 1. Intake
Restate Blake's request in one line. Find its batch row in
`docs/STEWARD_HANDOFF.md` (or propose one as `Proposed`). Nothing launches
without Blake approving the batch; "approve" in his words counts.

## 2. Choose (do not ask for what the tables answer)
- **Role:** match the work to the role file in `.claude/agents/` and its owned
  paths in `docs/vision/<card>.md`: `builder-editor`, `-sim`, `-logic`,
  `-slides`, `-toys`, `-site`, `-model`; `deck`; `ux-designer` (design plans);
  `scribe` (docs); `local-runner` (commands); `reviewer-*` (reports). If the work
  spans two owners, split it into two batches or have the Steward decide the
  boundary; never give one agent two cards.
- **Model and effort:** the table in `docs/vision/README.md`. `model` is
  from the role file; pass `effort` explicitly on the Agent call (this skill and
  that table are the instruction to set it).
- **Skills:** the card(s) in `docs/skills/` the batch needs, plus `checks.md`.
- **Scope:** owned paths from the card, as an allow-list; name anything nearby
  that must not change (pinned copies, `themes/`, other repos).
- **Worktree:** one per batch (`../<repo>-<id>`, branch from `origin/main`).
  At most two agents run at once.

## 3. Clarify (always, when not certain)
Ask with `AskUserQuestion`, never only in reply text (Blake gets no
notification otherwise). Ask for the exposition the agent would otherwise
guess: the goal and why it matters, who uses it and how, what "done" looks like
and how Blake will check it, examples or reference behaviour, what to avoid, what
is out of scope, and any decision he already made. Offer concrete options with
"Other" for free text; invite longer answers; use as many rounds as needed (four
questions at most per round). Do not ask what the repo, cards or handoff already
state. Record Blake's decisions verbatim in the batch file
(`docs/batches/<ID>.md`).

## 4. Condense into the brief (under about 250 words)
Write for an agent that has never seen this conversation. Fixed order:
1. **Batch and intent** in two plain sentences (what and why).
2. **Blake's decisions**, one line each, in his words.
3. **Work** as a short numbered list, tests first where code changes.
4. **Scope:** worktree path and branch; owned paths; do-not-touch list.
5. **Checks:** the checks card, plus anything specific (screenshots, tags).
6. **Stop and report:** the review stop; at most eight lines (result, commit,
   tests, skipped, one decision for Blake); update the Status cell and Messages.
Do not paste what the cards already say. Do not restate VISION.

## 5. Launch and record
Create the worktree, set the handoff row to `In progress`, launch with the
role's `subagent_type`, `model` from its file, and `effort` from the table. Append
a line to `docs/dispatch-log.md` (date, role, task type, batch, model/effort).
When the report arrives: verify the claims that matter (run the suites, read the
diff summary), then ask Blake what to merge, tag or do next with `AskUserQuestion`.

## 6. Spot recurring work
Before launching, scan `docs/dispatch-log.md`. If the same task type has been
dispatched three times, or Blake says "again", or the brief would be mostly
identical to a previous one, stop and propose a **recipe**: a fixed procedure in
`docs/recipes/<name>.md` (inputs, steps, minimal context list, checks, stop), a
narrow role or skill that reads only that, and a template brief with parameters.
Ask Blake to approve it. After that, dispatch is "run recipe X with these
values", with a smaller context and a fixed prompt. Review the log weekly
(`docs/WEEKLY.md`).

## Hard limits (Blake, 2026-12-04)

- Every brief says: "Never spawn subagents." Subagents do their own work.
- Never dispatch Opus at high effort (or above) without Blake's explicit yes in chat for that batch. Default: sonnet/medium; opus at medium at most.
- At most two agents at once.
