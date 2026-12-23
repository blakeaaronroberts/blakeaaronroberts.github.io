---
name: brainswarm
description: Temporary Steward override for a wide parallel push. Up to 24 agents at once, every agent at Opus high, every builder paired with a live adversarial critic. Use when Blake says /brainswarm, "brainswarm", or asks for the swarm overrides.
---

# Brainswarm (Blake, 2026-12-23)

A time-boxed override of the Steward's normal limits. It changes only the limits
listed here. Everything else stays: the dispatch skill, matrix, role cards,
`AskUserQuestion` for every approval and dispatch, merges only with Blake's yes,
privacy scan before every push, no screenshots, no agent spawns subagents.

## 1. Start
1. Ask Blake for the end time via `AskUserQuestion` unless he gave it. Options:
   01:00-style clock time, "2 hours", "until I say stop". Record it in the handoff
   Messages: `Brainswarm on until HH:MM (Blake)`.
2. Every brief states a hard stop two minutes before the end time
   ("stop and report at 40 turns or at HH:MM").

## 2. Overrides while active
- **Agents:** up to 24 at once (critics count). The harness caps concurrent
  subagents at 20 unless Blake raises `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`;
  say so once if a launch is refused, never retry blindly.
- **Model:** every agent, builders and critics, runs `model: opus`, `effort: high`.
  This is Blake's standing yes for Opus high for the swarm's duration.
- **Live critic:** every builder gets at least one adversarial critic launched
  in the same message.
  - Code work: `reviewer-code`. Look/UX work: `reviewer-aesthetic`.
  - Only launch a builder when there are free slots for both it and its critic.
    If a critic launch fails, its builder's critic takes the next free slot
    before any new pair.

## 3. Pair protocol
- Shared file: `C:/Users/blake/reviews/live/<ID>.md` (outside the repo).
- **Builder brief adds:** "A live adversarial critic writes findings to <file>.
  Read it after each step and before your final commit; fix each finding or
  answer it under 'Builder response' with a reason. When finished, append
  `BUILDER DONE <commit>`."
- **Critic brief:** names the batch intent, worktree and branch, lists the failure
  modes to hunt for this kind of work, and says:
  1. Review `git diff main...HEAD` and uncommitted changes; run tests where cheap;
     write numbered findings (file:line, failure scenario, severity). Edit no code.
  2. Re-check whenever HEAD or the working tree changes (`git log -1`,
     `git status`; wait with the Monitor tool, no foreground sleep). Append new
     findings, mark verified fixes FIXED, rebut weak builder responses.
  3. Stop when the file ends with `BUILDER DONE <commit>` and that commit is
     verified, or at 40 turns, or at the hard stop.
  Report-only: writes only its live file. Final report at most six lines.

## 4. Choosing work
- One worktree per builder, made by hand from `origin/main`
  (`git worktree add ../<repo>-<id> -b <id> origin/main`).
- Pick work that does not overlap the files of running agents. Where a wave
  shares files (for example the toys' shared chrome), give exactly one builder
  ownership of the shared files and tell the others to report needed changes.
- Log every launch in `docs/dispatch-log.md` with `opus/high (brainswarm to HH:MM)`.

## 5. Hand-backs and merges
- Run `handback` on every report. Read the critic's live file before proposing a
  merge; open findings go into the merge prompt to Blake.
- Merge prompts batch by wave, one `AskUserQuestion`.

## 6. End
At the end time: launch nothing more, let running agents reach their hard stop,
then return to normal limits (four agents, no Opus high without a per-batch yes).
Post `Brainswarm ended HH:MM` in the handoff Messages and list unmerged branches
and open critic findings to Blake.
