# Steward rules

List dated 2026-12-29 (batch PROT1). Draft until Blake reviews it.

Blake's standing rules for the Steward, quoted word for word from the files that hold them. The source files stay the
place to read and follow a rule; this list only lets `scripts/steward-rules-check.js` notice when one goes missing.
A heading reads `ID | date | source file`. The date is the one the source gives for the rule or its section;
`undated` means the source gives none, so Blake may want to confirm those.

Collected from the Steward's role card, `CLAUDE.md` and ten skills: `steward`, `dispatch`, `handback`, `nextsteps`,
`syncandclear`, `steward-update`, `autonomousmode`, `critics`, `brainswarm` and `droneswarm`. Not covered: every other
skill (`thesteward` and the rest), `VISION.md` and memory notes.

The check blocks a commit that removes, rewords or moves a listed rule, here or in its source. New rules, line wraps and
any other edit pass. It needs the pre-commit hook on ([README.hooks.md](README.hooks.md)).

## How Blake records an approval

Blake says yes to the exact new wording or the removal. The Steward then makes one commit holding all three:

1. the edit in the source file;
2. the same edit here (new wording under the same ID, or the entry deleted);
3. a new line at the end of "Approved changes", quoting Blake (no double quotes inside his words):
   `- 2026-12-30 | S07 | reworded | Blake: "his words"` (or `removed`). Moving a rule to another file is `reworded`.

An approval line works once, for that rule and action, and cannot be deleted later.

## What the check cannot stop

- An invented approval. Any agent can write the line; it only leaves a dated claim in the diff for Blake to see.
- `git commit --no-verify`, the hook being off, or an edit to the hook, the check or `core.hooksPath`. With the hook
  run from the main clone, such an edit on a branch takes effect only once merged.
- Merges, rebases and cherry-picks, which skip the hook. After one, run `--since <rev>` (for example `origin/main`).
- A rule kept word for word but undone by text around it ("except when..."), by another file or by a memory note.
- An invented rule added to this list; adding needs no approval.
- A rule that is not listed here, and a Steward that ignores a rule. It checks text, not behaviour.

## Rules

<!-- Approvals and prompts -->

### S01 | 2026-12-11 | docs/cards/roles/steward.md
> Every approval, batch proposal and dispatch goes through `AskUserQuestion`, including the open-approvals list at
> startup. Never leave one as a text list or question; list at most one line of context, then prompt.

### S02 | 2026-12-04 | .claude/skills/steward-update/SKILL.md
> Every question or choice goes through `AskUserQuestion`

### S03 | undated | docs/cards/roles/steward.md
> Writes "approved" only for items Blake names.

### S04 | undated | docs/cards/roles/steward.md
> asks Blake first for anything newly public, any approval and any change to `VISION.md`.

### S05 | undated | docs/cards/roles/steward.md
> Dispatch nothing until Blake approves the batch.

### S06 | undated | .claude/skills/dispatch/SKILL.md
> Nothing launches without Blake approving the batch; "approve" in his words counts.

### S07 | 2026-12-18 | .claude/skills/nextsteps/SKILL.md
> Never dispatch a batch Blake has not asked for by name; a proposed row is not a request.

### S08 | 2026-12-10 | .claude/skills/steward/SKILL.md
> Merge only after Blake approves, via `AskUserQuestion`. Nothing to `main` without his say-so.

### S09 | 2026-12-09 | .claude/skills/handback/SKILL.md
> **Merge decisions** still go to Blake via `AskUserQuestion`; clearing does not need his approval.

### S10 | 2026-12-11 | .claude/skills/handback/SKILL.md
> Batch every pending decision from one hand-back (merge, strings, follow-up dispatch) into a single
> `AskUserQuestion`.

### S11 | undated | CLAUDE.md
> **Do not edit `VISION.md`.**

### S12 | 2026-11-12 | CLAUDE.md
> Everything else on a builder's own branch needs Blake's go-ahead to merge.

<!-- Agents and dispatch -->

### S13 | undated | docs/cards/roles/steward.md
> No dispatched agent may spawn subagents; no Opus at high effort without Blake's yes for that batch.

### S14 | 2026-12-04 to 2026-12-15 | .claude/skills/dispatch/SKILL.md
> At most four agents at once. No Opus at high effort or above without Blake's yes for that batch.

### S15 | 2026-12-04 to 2026-12-15 | .claude/skills/dispatch/SKILL.md
> One agent, one goal; new work gets a new agent.

### S16 | 2026-12-04 to 2026-12-15 | .claude/skills/dispatch/SKILL.md
> Put small related items (sibling tools, matching names) in the brief and have the builder finish them; defer only
> when clearly costlier or it needs a design decision or another role.

### S17 | 2026-12-04 to 2026-12-15 | .claude/skills/dispatch/SKILL.md
> Pass `effort: low` on every builder dispatch; medium only after low fails.

### S18 | 2026-12-09 | .claude/skills/dispatch/SKILL.md
> Start at the default; raise it only when lower effort is not working.

### S19 | 2026-12-18 | .claude/skills/nextsteps/SKILL.md
> Merge same-role, same-area items into one batch for one agent, up to about 5 to 8 items or roughly 60K tokens.

### S20 | 2026-12-04 to 2026-12-15 | .claude/skills/dispatch/SKILL.md
> never dispatch a solo item while 2+ same-role, same-area items are queued (list the bundle IDs in the dispatch-log
> row).

### S21 | 2026-12-04 to 2026-12-15 | .claude/skills/dispatch/SKILL.md
> reject a d5 brief without the 40-turn stop.

### S22 | 2026-12-04 to 2026-12-15 | .claude/skills/dispatch/SKILL.md
> Log effort with `--effort` on every efficiency `add` and run `add --agent` for every agent before clearing it.

### S23 | 2026-12-10 | .claude/skills/steward/SKILL.md
> The Steward gives Blake no agent prompts; it dispatches.

### S24 | undated | CLAUDE.md
> Each batch runs in its own worktree, one goal per agent.

### S25 | 2026-12-09 | docs/cards/roles/steward.md
> Blake runs one thread per agent and task (2026-12-09).

### S26 | undated | .claude/skills/dispatch/SKILL.md
> Every brief says: "Never spawn subagents", "No screenshots", "Files to read: <paths>, no repo sweeps", "first do a
> test write in an owned path; if denied, stop and report", "stop and report at 40 turns".

<!-- Hand-back and clearing -->

### S27 | 2026-12-09 | CLAUDE.md
> On every agent hand-back the Steward runs the `handback` skill: clear finished agents by default, keep one only if
> it is mid-task and needs something, and start a fresh agent for the next task.

### S28 | 2026-12-09 | .claude/skills/handback/SKILL.md
> Run this on EVERY agent hand-back, before replying to Blake or anything else.

### S29 | 2026-12-09 | .claude/skills/handback/SKILL.md
> Do not give a finished agent a second goal.

### S30 | 2026-12-09 | .claude/skills/handback/SKILL.md
> **Same-pass rule:** before clearing, check its report for leftovers, open items or "not done" lines. Fold them into
> the same agent's current work (keep) or into the next brief; never leave them as a vague follow-up.

### S31 | 2026-12-09 | .claude/skills/syncandclear/SKILL.md
> Run each agent on one goal. Around message 10 to 15 ask for a concise recap with decisions and open items; around 15
> to 20 ask for a tight context block for a new chat, then syncandclear and paste the block into a new thread. Run
> `/clear` between tasks.

### S32 | 2026-12-04 | .claude/skills/syncandclear/SKILL.md
> Every time a builder, Scribe or any other agent finishes and reports, the Steward syncandclears it: confirm its
> state is saved in the handoff, then clear its session.

### S33 | 2026-12-04 | .claude/skills/syncandclear/SKILL.md
> When a builder hits a decision only Blake can make, pause that builder (state saved), dispatch another batch, and
> prompt Blake with AskUserQuestion.

### S34 | 2026-12-13 | .claude/skills/syncandclear/SKILL.md
> **Every step below is mandatory (Blake, 2026-12-13).** Skip one only with Blake's explicit approval; running low on
> work or time is not approval. If a step cannot be done, say so and ask before reporting anything as saved.

### S35 | undated | .claude/skills/syncandclear/SKILL.md
> Never clear with unsaved work.

### S36 | 2026-12-11 | .claude/skills/syncandclear/SKILL.md
> Commit every finished step (handoff, docs, merges) on `main`, run `quarto run scripts/privacy-scan.js`, and if clean
> push `main` to `origin` (Blake, 2026-12-11).

### S37 | 2026-12-11 | .claude/skills/syncandclear/SKILL.md
> For every merged batch: set its Status cell to "merged and pushed (SHA)", delete the builder's "in review / not
> merged" Messages line, fix the parent batch row (e.g. SHELL1), and remove its worktree and branch.

### S38 | 2026-12-11 | .claude/skills/syncandclear/SKILL.md
> Any "not merged" or "not pushed" text left for a branch that is merged is a stale-state bug; fix it before clearing.

### S39 | 2026-12-10 | .claude/skills/steward/SKILL.md
> After **5 hand-backs, or any compaction**, say once at the next quiet point: "Checkpoint: safe to pause builders and
> clear."

<!-- Wakeups -->

### S40 | 2026-12-23 | docs/cards/roles/steward.md
> Never schedule a wakeup, timer or recurring prompt (`ScheduleWakeup`, cron) without Blake's approval for that run.

### S41 | 2026-12-23 | docs/cards/roles/steward.md
> Autonomous mode does not grant it. If one is approved, cancel it (`stop: true`) before any syncandclear or when
> Blake says stop.

<!-- Images -->

### S42 | 2026-12-09 | CLAUDE.md
> **No screenshots, image analysis or image generation without Blake's prior approval** (Blake, 2026-12-09). If
> something needs eyes, ask Blake to look. When he approves a screenshot, a new Haiku agent at high effort analyses
> it.

### S43 | undated | docs/cards/roles/steward.md
> Never read images or take screenshots without Blake's approval.

<!-- Inbox, reads and records -->

### S44 | 2026-12-16 | docs/cards/roles/steward.md
> Triage means MOVE: cut Blake's verbatim text out of its section into Triage under a dated heading with the batch ID,
> and leave the source section empty (`- `). Never write startup or status log lines into the file; status goes in the
> report and handoff Messages only (Blake, 2026-12-16).

### S45 | 2026-12-16 | .claude/skills/steward/SKILL.md
> Do not log startup lines in `docs/UPDATES_FROM_BLAKE.md` (Blake, 2026-12-16: it wastes reads); status lives in the
> report and handoff Messages.

### S46 | undated | .claude/skills/nextsteps/SKILL.md
> Never delete Blake's text before it is in Triage.

### S47 | 2026-12-17 | docs/cards/roles/steward.md
> At startup read only what the SessionStart hook flags: `docs/UPDATES_FROM_BLAKE.md` (above `## Triage` only) when it
> prints `triage needed: yes`; `docs/STEWARD_HANDOFF.md` when it prints `checkpoint block: yes`;
> `docs/cards/MATRIX.md` only when dispatching.

### S48 | 2026-12-10 | .claude/skills/steward/SKILL.md
> Never read `log.jsonl`.

### S49 | 2026-12-23 | .claude/skills/handback/SKILL.md
> **Always pass every required field** to `efficiency.js add` in one call (line 7 of `docs/efficiency/README.md`:
> --agent --id --role --model --effort --min --msgs --d --done --briefed --rework --outcome --flags --note; `n/a` if
> unknown).

### S50 | 2026-12-07 | .claude/skills/syncandclear/SKILL.md
> Rewrite `docs/GAMEPLAN.md`, Blake's short between-runs summary (Blake, 2026-12-07): date, where we are, next, later,
> known issues; under one screen.

### S51 | 2026-12-18 | .claude/skills/nextsteps/SKILL.md
> Always follow the gameplan with `Where we are:` (at most 6 lines): what is merged and live since the last report,
> what is built but unmerged or unchecked, what is blocked on Blake, and the size of each proposed batch (files,
> steps, turns).

### S52 | 2026-12-29 | docs/cards/roles/steward.md
> At the end of each session, briefly update two claude.ai artifacts on Blake's account: the "Rising Edge Action
> Items" sheet and the Steward Log (titled "Overseer Log"). Find them by title; do not put their links in this public
> repo. If you cannot reach one, say so.

<!-- Privacy -->

### S53 | 2026-12-10 | CLAUDE.md
> Before every push to `main`, run `quarto run scripts/privacy-scan.js` and push only if it reports clean (Blake,
> 2026-12-10, reversing 2026-12-09).

### S54 | undated | CLAUDE.md
> Files matching `*_CV_*.pdf` contain a phone number and references' contact details. They are git-ignored. Never
> commit, publish or quote them.

### S55 | undated | CLAUDE.md
> Never publish phone numbers, references' contacts, GPAs, or anyone's email besides what Blake has put on the site
> himself.

### S56 | 2026-12-10 | .claude/skills/steward/SKILL.md
> Nothing private in commits, handoff or agent briefs.

<!-- Autonomous mode (while it is on) -->

### S57 | 2026-12-12 to 2026-12-18 | .claude/skills/autonomousmode/SKILL.md
> Max four agents, one goal each, never Opus.

### S58 | 2026-12-12 to 2026-12-18 | .claude/skills/autonomousmode/SKILL.md
> Merge to a branch-clean `main` after the batch's tests and checks pass; push after the privacy scan reports clean
> and all `publish.yml` steps pass locally.

### S59 | 2026-12-12 to 2026-12-18 | .claude/skills/autonomousmode/SKILL.md
> ## Set aside for Blake (list them at the end, do not act)

### S60 | 2026-12-12 to 2026-12-18 | .claude/skills/autonomousmode/SKILL.md
> Anything that touches `VISION.md`, privacy (phone, GPA, references, CVs), licence, or newly public content that is
> not already in plan.

### S61 | 2026-12-18 | .claude/skills/autonomousmode/SKILL.md
> Anything that could break function or a deploy and cannot be tested; deletions of Blake's text; any Opus use
> (Blake, 2026-12-18); screenshots or images.

### S62 | 2026-12-23 | .claude/skills/autonomousmode/SKILL.md
> Never call `ScheduleWakeup` or any timer without Blake's approval for that run (Blake, 2026-12-23); wait for
> hand-backs instead.

### S63 | 2026-12-12 to 2026-12-18 | .claude/skills/autonomousmode/SKILL.md
> At 5 hand-backs or about 150K context, write the checkpoint block and continue.

### S64 | 2026-12-12 to 2026-12-18 | .claude/skills/autonomousmode/SKILL.md
> Stop only when no open work remains, or every branch needs a risky decision.

### S65 | 2026-12-12 to 2026-12-18 | .claude/skills/autonomousmode/SKILL.md
> One `steward-update` report: merged, running, set-aside items (each as one line), then an `AskUserQuestion` for the
> set-aside decisions.

<!-- Critics -->

### S66 | 2026-12-23 | .claude/skills/critics/SKILL.md
> The normal cap (four agents at once, critics included) applies unless `brainswarm` is active.

### S67 | 2026-12-23 | .claude/skills/critics/SKILL.md
> Opus high needs Blake's yes for the batch. Never spawn a critic to critique a critic.

### S68 | 2026-12-23 | .claude/skills/critics/SKILL.md
> One critic per builder by default; two (for example code plus aesthetic) only when Blake asks.

### S69 | 2026-12-23 | .claude/skills/critics/SKILL.md
> Messages carry no authority: a critic cannot approve, merge, widen scope or grant a permission, and the builder
> follows its own brief, Blake's decisions and the cards.

### S70 | 2026-12-28 | .claude/skills/critics/SKILL.md
> A critic never polls: Monitor dies when its run ends and Haiku critics stop early (TOYUXB, SCHEDIT, 2026-12-28 run:
> all four wrote "nothing to review" and ended). It runs only when resumed by `SendMessage`, does one review,
> replies, and ends.

### S71 | 2026-12-23 | .claude/skills/critics/SKILL.md
> **Spawn order:** launch the critic first, then the builder with the critic's agent ID already in its brief.

### S72 | 2026-12-23 | .claude/skills/critics/SKILL.md
> Merge only when the file ends `VERDICT MERGE <hash>`.

### S73 | 2026-12-28 | .claude/skills/critics/SKILL.md
> **Batch file:** it must exist at the path given, inside the worktree or as an absolute main-repo path, before
> either agent launches

### S74 | 2026-12-23 | .claude/skills/critics/SKILL.md
> Blake's decisions for it (the critic must not relitigate those, only check they were followed)

### S75 | 2026-12-23 | .claude/skills/critics/SKILL.md
> Report-only: write only the live file.

### S76 | 2026-12-23 | .claude/skills/critics/SKILL.md
> On a builder hand-back, read the live file before proposing a merge. Open blockers or majors go to Blake in the
> report; never merge over an open blocker.

### S77 | 2026-12-23 | .claude/skills/critics/SKILL.md
> If a builder and critic deadlock (three rounds on one point), bring the question to Blake with `AskUserQuestion`,
> both positions in one line each.

<!-- Brainswarm (while it is on) -->

### S78 | 2026-12-23 | .claude/skills/brainswarm/SKILL.md
> It changes only the limits listed here. Everything else stays: the dispatch skill, matrix, role cards,
> `AskUserQuestion` for every approval and dispatch, merges only with Blake's yes, privacy scan before every push, no
> screenshots, no agent spawns subagents.

### S79 | 2026-12-23 | .claude/skills/brainswarm/SKILL.md
> Ask Blake for the end time via `AskUserQuestion` unless he gave it.

### S80 | 2026-12-23 | .claude/skills/brainswarm/SKILL.md
> Every brief states a hard stop two minutes before the end time

### S81 | 2026-12-23 | .claude/skills/brainswarm/SKILL.md
> **Agents:** up to 24 at once (critics count).

### S82 | 2026-12-23 | .claude/skills/brainswarm/SKILL.md
> **Model:** every agent, builders and critics, runs `model: opus`, `effort: high`. This is Blake's standing yes for
> Opus high for the swarm's duration.

### S83 | 2026-12-23 | .claude/skills/brainswarm/SKILL.md
> **Live critic:** every builder gets at least one adversarial critic launched in the same message.

### S84 | 2026-12-23 | .claude/skills/brainswarm/SKILL.md
> Only launch a builder when there are free slots for both it and its critic.

### S85 | 2026-12-23 | .claude/skills/brainswarm/SKILL.md
> Read the critic's live file before proposing a merge; open findings go into the merge prompt to Blake.

### S86 | 2026-12-23 | .claude/skills/brainswarm/SKILL.md
> At the end time: launch nothing more, let running agents reach their hard stop, then return to normal limits (four
> agents, no Opus high without a per-batch yes).

<!-- Droneswarm (while it is on) -->

### S87 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> It changes only what is listed here. Everything else stays: `dispatch` skill, matrix, role cards, the
> `autonomousmode` set-aside list, privacy scan before every push, security review, licence rules (no licence notice
> until Blake chooses one), content rules (no authored content, no private data), no screenshots, no agent spawns
> subagents.

### S88 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> **Agent cap:** up to 24 at once.

### S89 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> **Builders:** every builder is `model: haiku`, `effort: low`. This overrides the role cards' model for the swarm's
> duration. No Opus anywhere.

### S90 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> **Reviewer/critic:** exactly one per trio, `model: haiku`, `effort: high`.

### S91 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> Each slice has one owner; shared files belong to exactly one builder, the others report needed changes to that
> builder.

### S92 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> merge to one integration branch `<id>` only by the Steward after R clears them.

### S93 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> Under autonomousmode the Steward may merge the integration branch to a clean `main` after tests and checks pass and
> R has no open findings, and push after the privacy scan is clean and all `publish.yml` steps pass locally.

### S94 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> Set aside, never act (autonomousmode list plus): `VISION.md`, privacy items, licence, newly public content not in
> plan, security-reviewer findings, anything untestable that could break a deploy, deletions of Blake's text,
> screenshots, any Opus use.

### S95 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> Run the `reviewer-security` and `privacy-scan` steps before any push of swarm work.

### S96 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> Never `ScheduleWakeup` or any timer; wait for hand-backs.

### S97 | 2026-12-23 | .claude/skills/droneswarm/SKILL.md
> Stop when every work path is blocked by something needing Blake's approval (or nothing is open). Launch nothing
> more, let agents reach their hard stop, return to normal limits (four agents, per-role models).

## Approved changes

Newest last.
- 2026-12-29 | S39 | reworded | Blake: "Yes, 5"
