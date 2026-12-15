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
- **Model and effort (Blake, 2026-12-09).** `model` is from the role file; pass `effort` explicitly on the Agent call. Start at the default effort; raise it only when lower effort is not working.

  | Task | Model | Effort |
  |---|---|---|
  | Summaries, reformatting, docs, extraction, short rewrites, high volume, simple code, compaction, queries | Haiku | low (default); medium routine; high new content |
  | Writing, editing, research, analysis, coding, most ops | Sonnet | low (default); medium analysis, research; high only if lower fails |
  | Multi-step architecture, deep analysis of large messy input; problem well defined but complex | Opus, only with Blake's explicit yes | low (default); medium only if low fails |
  | Analysing an image Blake approved | Haiku | high |
- **Skills:** the card(s) in `docs/skills/` the batch needs, plus `checks.md`.
- **Scope:** owned paths from the card, as an allow-list; name anything nearby
  that must not change (pinned copies, `themes/`, other repos).
- **Worktree:** one per batch (`../<repo>-<id>`, branch from `origin/main`).
  At most four agents run at once (Blake, 2026-12-10).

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
Write for an agent that has never seen this conversation. Be specific: name the
files, paths and symptom ("fails after timeout; check `src/auth/` token refresh;
failing test first"), never "fix the bug". Every brief carries four labels:
**Goal** (one sentence), **Inputs** (only what is relevant, never the full
thread), **Constraints** (length, must-include, must-avoid) and **Format**
(report, code, table). Fixed order:
1. **Batch and intent** in two plain sentences (what and why). This is the Goal.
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

## One goal, short life (Blake, 2026-12-09)

- One agent, one goal. When it is done, stop it and open a new agent for new work. Never continue an old conversation on a new topic.
- Message cap: around message 10 to 15 send "Give me a concise recap with decisions and open items." Around 15 to 20 send "Summarize this entire conversation into a tight context block for a new chat", then syncandclear the agent and paste that block as the first message of the new one.
- Each agent gets its own worktree.
- Trim irrelevant context first: pass only the inputs the goal needs.

## Touch a job once (Blake, 2026-12-09)
Finish the whole job in one pass. Do not leave small related items (matching names,
the same fix in sibling tools, consistency leftovers) as open follow-ups; each
revisit costs a full context load. Put them in the brief, and tell builders to
finish them before reporting. Defer only when doing it now is clearly costlier
(needs a design decision from Blake, or a different area and role); say why.

## Images (Blake, 2026-12-09)

No screenshots, image analysis or image generation without Blake's prior approval, for the Steward and every agent. If something needs eyes, ask Blake to look. When he approves a screenshot, dispatch a new Haiku agent at high effort to analyse it. Every brief says: "No screenshots."

## Hard limits (Blake, 2026-12-04)

- Every brief says: "Never spawn subagents." Subagents do their own work.
- Never dispatch Opus at high effort (or above) without Blake's explicit yes in chat for that batch. Default: the role's model at low effort; opus at medium at most.
- At most four agents at once (Blake, 2026-12-10).

## Efficiency rules (Blake, 2026-12-11, EFF1)
- Before launching parallel agents, run `quarto run scripts/overlap-check.js <branchA> <branchB>`; split or serialise any that touch the same files.
- After each merge group, dispatch a Haiku (high effort) `quarto render` check without asking (standing permission, no screenshots).

## Cost rules (Blake, 2026-12-14, efficiency review)
- **Split big jobs.** Split any difficulty-5 or multi-part shell job; every brief says "stop and report at 40 turns".
- **Bundle small bugs.** Give one agent 3-5 small bugs from the same area and role; no solo difficulty 1-2 dispatch unless nothing else is queued there. This overrides "one goal" for such bundles.
- **Preflight.** Builders run with `isolation: "worktree"`; the brief says "first do a test write in an owned path; if denied, stop and report". Keep the role guard.
- **Effort low.** Pass `effort: low` on every builder dispatch; medium only after low fails.
- **Name the files.** Every brief lists "Files to read" (exact paths, line ranges where known) and says no repo sweeps.
- **Log the Steward too.** At each checkpoint, log this session's own usage (`scripts/efficiency.js add --id STEWARD --role steward ...`).

## Enforcement (Blake, 2026-12-15, efficiency review)
- **Bundle or hold.** Never dispatch a solo difficulty 1-2 bug while 2+ same-area bugs are queued; the dispatch-log row lists the bundle IDs.
- **d5 briefs** must be split into d3 steps, each ending "stop and report at 40 turns"; the Steward rejects a d5 brief without it.
- **Hand-back check.** The Steward reads `tools` on every hand-back; over 40 turns is flag T. Log effort with `--effort` on every `add`, and run `add --agent` for every agent before clearing it (no n/a rows).
- **Review outcomes** are not scored V; one local-runner browser batch per day covers review items.
