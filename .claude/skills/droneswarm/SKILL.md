---
name: droneswarm
description: Steward swarm of cheap builder trios. Cap of 24 agents, all builders Haiku low, three builders per task in coordination, one Haiku high reviewer who monitors and critiques all three. Engages autonomousmode and nextsteps and runs until every path is blocked on Blake. Use when Blake says /droneswarm or "droneswarm".
---

# Droneswarm (Blake, 2026-12-23)

A standing override of the Steward's limits for a wide, cheap parallel push. It
changes only what is listed here. Everything else stays: `dispatch` skill, matrix,
role cards, the `autonomousmode` set-aside list, privacy scan before every push,
security review, licence rules (no licence notice until Blake chooses one), content
rules (no authored content, no private data), no screenshots, no agent spawns subagents.

## 1. Start
1. Invoke the `autonomousmode` skill and the `nextsteps` skill. Both stay engaged for
   the whole swarm; re-run `nextsteps` after every hand-back round to refill slots.
2. Post `Droneswarm on (Blake)` in the handoff Messages. No end time: it runs until
   section 6.

## 2. Overrides while active
- **Agent cap:** up to 24 at once. The harness may cap concurrent subagents lower
  (default 20, `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`); say so once if a launch is
  refused, never retry blindly.
- **Builders:** every builder is `model: haiku`, `effort: low`. This overrides the
  role cards' model for the swarm's duration. No Opus anywhere.
- **Reviewer/critic:** exactly one per trio, `model: haiku`, `effort: high`.
- Role cards, owned paths and "one role per agent" still apply: all three builders of a
  trio share one role.

## 3. Trio protocol
One task = one trio: builders **A, B, C** plus one reviewer **R** (4 agents, so at most
six trios at once).
- **Work split:** the Steward cuts the task into three non-overlapping slices by file or
  directory (by difficulty if it cannot split by path, easy first). Each slice has one
  owner; shared files belong to exactly one builder, the others report needed changes
  to that builder. All three work in separate worktrees made by hand from
  `origin/main` (`../<repo>-<id>a|b|c`, branches `<id>a|b|c`), and merge to one
  integration branch `<id>` only by the Steward after R clears them.
- **Coordination file:** `C:/Users/blake/reviews/live/<ID>.md` (outside the repo).
  Each builder appends `A|B|C: <slice status, interface it exposes, what it needs>`
  after each step and reads the others' lines before its next step and before its final
  commit. Disagreements on an interface are settled in that file, not by guessing.
- **Reviewer R (the /critics role for all three):** follows the `critics` skill. It
  reads the coordination file and each builder's diff (`git diff main...HEAD` in each
  worktree), runs cheap tests, writes numbered findings (file:line, failure scenario,
  severity) addressed to A, B or C, messages the right builder with SendMessage, checks
  fixes, flags overlaps and interface mismatches between slices, and stops when all
  three have appended `BUILDER DONE <commit>` and their commits are verified (or at
  40 turns). R edits no code and writes only the live file. Final report at most six
  lines.
- Every brief says: "Never spawn subagents", "No screenshots", "Read only: <card IDs>,
  CLAUDE.md, your batch file", "first do a test write in an owned path; if denied,
  stop and report", "stop and report at 40 turns".

## 4. Hand-backs and merges
- Run `handback` per agent; log efficiency with every required field, one row per
  agent. Read R's live file before integrating.
- Under autonomousmode the Steward may merge the integration branch to a clean `main`
  after tests and checks pass and R has no open findings, and push after the privacy
  scan is clean and all `publish.yml` steps pass locally.
- Set aside, never act (autonomousmode list plus): `VISION.md`, privacy items, licence,
  newly public content not in plan, security-reviewer findings, anything untestable
  that could break a deploy, deletions of Blake's text, screenshots, any Opus use.
- Run the `reviewer-security` and `privacy-scan` steps before any push of swarm work.

## 5. Choosing work
- Order from `nextsteps`: bugs, integration, depth, rest. Skip anything that overlaps
  a running trio's files (`scripts/overlap-check.js`).
- Log every launch in `docs/dispatch-log.md` as `haiku/low (droneswarm trio <ID>)`.
- Never `ScheduleWakeup` or any timer; wait for hand-backs.
- Context: at 5 hand-backs or about 150K context write the checkpoint block and continue.

## 6. End
Stop when every work path is blocked by something needing Blake's approval (or nothing
is open). Launch nothing more, let agents reach their hard stop, return to normal
limits (four agents, per-role models). Post `Droneswarm ended` in the handoff Messages
and give one `steward-update` report: merged, branches awaiting approval, open critic
findings, set-aside items, then one `AskUserQuestion` for the decisions.
