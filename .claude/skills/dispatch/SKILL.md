---
name: dispatch
description: Steward procedure for launching a builder, deck, UX or reviewer agent. Turns Blake's request into a short, strategic brief with role, model, effort, scope and skills; asks clarifying questions first; logs the dispatch. Use whenever starting, restarting or briefing any subagent.
---

# Dispatch

The agent's role file, vision card and skill cards already carry what it must know; the brief carries only what is new.

## 1. Intake
Restate Blake's request in one line. Find its batch row in `docs/STEWARD_HANDOFF.md` (or propose one as `Proposed`). Nothing launches without Blake approving the batch; "approve" in his words counts.

## 2. Choose (do not ask for what the tables answer)
- **Role:** match the work to the role file in `.claude/agents/` and `docs/cards/MATRIX.md`: `builder-editor`, `-sim`, `-logic`, `-slides`, `-toys`, `-site`, `-model`; `deck`; `ux-designer`; `scribe`; `local-runner`; `reviewer-*`. Work spanning two owners is split into two batches; never give one agent two cards.
- **Model and effort (Blake, 2026-12-09).** `model` comes from the role card; pass `effort` explicitly. Start at the default; raise it only when lower effort is not working.

  | Task | Model | Effort |
  |---|---|---|
  | Summaries, docs, extraction, reviews, decks, UX specs, simple code | Haiku | low (medium routine, high new content) |
  | Builders, writing, research, analysis, coding | Sonnet | low (medium analysis; high only if lower fails) |
  | Multi-step architecture, deep analysis of large messy input | Opus, only with Blake's explicit yes | low (medium only if low fails) |
  | Analysing an image Blake approved | Haiku | high |
- **Skills and scope:** the cards the batch needs plus `checks.md`; owned paths as an allow-list; name anything nearby that must not change.
- **Worktree:** one per batch (`../<repo>-<id>`, branch from `origin/main`) or `isolation: "worktree"`.

## 3. Clarify only when unsure
Ask with `AskUserQuestion` (never only in reply text) for what the agent would otherwise guess: goal, how Blake checks "done", examples, what to avoid, decisions already made. Do not ask what the repo, cards or handoff state. Offer concrete options with "Other". Record Blake's decisions verbatim in `docs/batches/<ID>.md`.

## 4. Brief (under about 250 words, for an agent that has not seen this conversation)
Labels: **Goal** (one sentence), **Inputs** (exact file paths and line ranges, never the thread), **Constraints**, **Format**. Fixed order:
1. Batch and intent in two sentences.
2. Blake's decisions, one line each.
3. Work as a short numbered list, tests first where code changes.
4. Scope: worktree path and branch; owned paths; do-not-touch list.
5. Checks: the checks card plus anything specific.
6. Stop and report: at most eight lines (result, commit, tests, skipped, one decision for Blake); update Status and Messages.

**Browser tests (STAB1; added 2026-12-29 after Blake caught merges without them).** Every brief that changes a page, tool, style or shared code adds: "Before reporting, render the site and run the Playwright checks (`scripts/browser/README.md`), and add or extend a check for what you changed; report the result." Run `quarto render` only if no preview is running. **Merge gate:** never put a merge to Blake until the report shows the browser result; if it is missing, run it first (a `local-runner`) or say in the prompt exactly what was not run.

The batch file named in the brief must exist where the agent can read it: commit it, copy it into the worktree, or give its absolute main-repo path (2026-12-28: untracked batch files were invisible from worktrees and stalled all four builders). Paired critic: launch it first and put its agent ID in the builder brief (see `critics`).
Every brief says: "Never spawn subagents", "No screenshots", "Files to read: <paths>, no repo sweeps", "first do a test write in an owned path; if denied, stop and report", "stop and report at 40 turns".

## 5. Launch and record
Set the handoff row to `In progress`, launch with the role's `subagent_type`, `model` from its card and `effort` from the table, and append a line to `docs/dispatch-log.md` (date, role, task, batch, model/effort). When the report arrives, verify the claims that matter (run the suites, read the diff summary), then ask Blake what to merge or do next via `AskUserQuestion`.

## Rules (Blake, 2026-12-04 to 2026-12-15)
- **One goal, short life.** One agent, one goal; new work gets a new agent. Around message 10 to 15 ask for a recap; around 15 to 20 ask for a context block, syncandclear, and start fresh with it.
- **Touch a job once.** Put small related items (sibling tools, matching names) in the brief and have the builder finish them; defer only when clearly costlier or it needs a design decision or another role.
- **Limits.** At most four agents at once. No Opus at high effort or above without Blake's yes for that batch. No screenshots or image work without his approval; if approved, a new Haiku agent at high effort analyses it.
- **Parallel agents.** Run `quarto run scripts/overlap-check.js <branchA> <branchB>` first; split or serialise any that touch the same files. After each merge group, dispatch a Haiku (high) `quarto render` check without asking.
- **Cost.** Pass `effort: low` on every builder dispatch; medium only after low fails. Bundle same-role, same-area items (bugs, features or fixes, any size) into one agent, about 5 to 8 items or roughly 60K tokens, as numbered steps each ending "stop and report at 40 turns"; never dispatch a solo item while 2+ same-role, same-area items are queued (list the bundle IDs in the dispatch-log row). "Split difficulty-5 jobs" means split by difficulty into difficulty-3 steps (easy first, hard last), never by screen or tool; reject a d5 brief without the 40-turn stop.
- **Hand-back.** Read `tools` on every hand-back; over 40 turns is flag T. Log effort with `--effort` on every efficiency `add` and run `add --agent` for every agent before clearing it. Log the Steward's own usage at each checkpoint (`--id STEWARD --role steward`).
- **Recurring work.** The weekly check (`docs/WEEKLY.md`) scans `docs/dispatch-log.md`; if a task type appears three times or Blake says "again", propose a recipe in `docs/recipes/<name>.md` and ask him to approve it.
