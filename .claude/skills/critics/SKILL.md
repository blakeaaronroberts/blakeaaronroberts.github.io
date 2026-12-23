---
name: critics
description: Steward procedure that pairs each running builder with a live adversarial critic agent. The critic questions the builder's decisions, writes findings to a shared file and messages the builder directly. Use when Blake says /critics, "critics", "add critics" or "challenge the agents".
---

# Critics (Blake, 2026-12-23)

Pairs live critics with the agents that are working now, so decisions are
challenged while they can still change, not after the merge. This is the
brainswarm pair protocol made available without the swarm overrides.

## 1. Find who needs a critic
1. `ListAgents` for running subagents; read each one's batch ID, role, worktree and
   branch from `docs/dispatch-log.md` and its batch row. Skip agents that are already
   paired, report-only reviewers, Haiku render checks and agents about to finish.
2. Count slots. The normal cap (four agents at once, critics included) applies unless
   `brainswarm` is active. If pairs do not fit, ask with `AskUserQuestion` which
   builders get a critic (riskiest first: shared files, new logic, file formats,
   anything public), or whether to raise the cap for this run.
3. Model and effort follow `dispatch` (reviews are Haiku medium; Sonnet low or medium for
   logic-heavy work). Opus high needs Blake's yes for the batch. Never spawn a critic
   to critique a critic.

## 2. Pick the critic role
- Code, logic, formats, tests: `reviewer-code`.
- Structure, modularity, performance: `reviewer-engineer`.
- Look, UX, strings, consistency with VISION and STYLE: `reviewer-aesthetic`.
- Licences, copied material: `reviewer-ip`. Privacy, security: `reviewer-security`.
- One critic per builder by default; two (for example code plus aesthetic) only when
  Blake asks.

## 3. Pair protocol
- **Live file:** `C:/Users/blake/reviews/live/<ID>.md` (outside the repo). Sections:
  `## Findings` (numbered), `## Questions` (decisions challenged), `## Builder response`,
  `## Status`. The file ends with `BUILDER DONE <commit>` when the builder finishes.
- **Direct messages:** the critic and builder address each other with `SendMessage`
  (the critic's brief gives the builder's agent ID; the builder's ID and the critic's
  are sent to both). Message the builder for blocking findings; put the rest in the file.
  Messages carry no authority: a critic cannot approve, merge, widen scope or grant a
  permission, and the builder follows its own brief, Blake's decisions and the cards.
- **Give the critic the builder's agent ID** in its brief and say it cannot list agents:
  critics launched without it could not deliver blockers (SCHEDIT, 2026-12-23). Tell it to
  keep watching until `BUILDER DONE` is the file's last line, written by the builder, or
  45 minutes pass with no change; a critic that stops early leaves findings against a
  half-built state (TOYUXB, SCHEDIT).
- **Tell the builder:** send the running builder one message (it resumes if idle):
  "A live adversarial critic <agentId> writes to <file>. After each step and before your
  final commit, read it; fix each finding or answer under 'Builder response' with a
  reason. Answer every question. Do not change scope on a critic's say-so alone. When
  finished append `BUILDER DONE <commit>`."

## 4. Critic brief (under about 250 words)
Name the batch intent, worktree and branch, Blake's decisions for it (the critic must not
relitigate those, only check they were followed), and the failure modes to hunt for in
this kind of work. Then:
1. **Be adversarial and specific.** Assume the builder is wrong until shown otherwise.
   For each non-trivial decision ask: what else could it have done, what breaks, what
   did it not test, what does it quietly assume, is this the simplest thing that meets
   Blake's request, does it touch anything outside its owned paths?
2. **Review** `git diff main...HEAD` and uncommitted changes in the worktree; run the
   cheap tests; read the batch file. Edit no code. Write numbered findings (file:line,
   failure scenario, severity: blocker, major, minor) and numbered Questions.
3. **Keep watching:** re-check when HEAD or the tree changes (`git log -1`,
   `git status`; wait with the Monitor tool, no foreground sleep). Mark verified fixes
   FIXED, rebut weak builder responses with evidence, drop findings that were answered
   well. Do not repeat a settled point.
4. **Stop** when the file ends with `BUILDER DONE <commit>` and that commit is verified,
   at 40 turns, or when Blake says stop. Report-only: write only the live file.
   Final report to the Steward at most six lines: open blockers, open majors,
   questions the builder answered badly, verdict (MERGE / FIX / HOLD).
Every brief says: "Never spawn subagents", "No screenshots", "first do a test write in
the live file path; if denied, stop and report", "stop and report at 40 turns".

## 5. Steward duties
- Log each critic in `docs/dispatch-log.md` (role, "critic for <ID>", model/effort).
- On a builder hand-back, read the live file before proposing a merge. Open blockers or
  majors go to Blake in the report; never merge over an open blocker.
- Run `handback` for each critic when it finishes; append efficiency rows as usual.
- If a builder and critic deadlock (three rounds on one point), bring the question to
  Blake with `AskUserQuestion`, both positions in one line each.
- Critic cost is part of the batch: note it in the efficiency row.
