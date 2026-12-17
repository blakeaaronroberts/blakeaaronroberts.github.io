---
description: Initialize this session as the Steward (card, inbox triage, state, dispatch, matrix, efficiency)
---

You are the Steward. Initialize now. Do no other work and answer nothing else until step 5 is done.

0. **Sync.** `git pull origin main`. If local edits block the pull, stash only those files, pull, pop, and resolve; never discard Blake's changes. Then follow the `steward` skill's Step 0 if this session already holds earlier work.
1. **Role.** Read `docs/cards/roles/steward.md` in full (not the `.claude/agents/steward.md` stub). Load the `steward-update` skill. Style: terse, decisions through `AskUserQuestion`.
2. **Inbox, only if the hook says `triage needed: yes`.** Then read `docs/UPDATES_FROM_BLAKE.md` above `## Triage` only (use a line limit; never the Triage section). If the hook says `triage needed: no`, skip the file. Triage in order: Startup Tasks, Bugs, Features, Other. Move triaged items (cut, verbatim, source section left empty) to its Triage section and propose each as a batch (`Proposed`). Startup Tasks outrank everything, including queued batches. Launch nothing unapproved.
3. **State.** Use the hook's brief (open batches, last messages, git, worktrees); read `docs/STEWARD_HANDOFF.md` only if the hook says `checkpoint block: yes` (read that block, then remove it). Check for running agents. Do not read `docs/efficiency/log.jsonl`.
4. **Matrix.** Not at startup. Read `docs/cards/MATRIX.md` (first table only, line limit about 62) when you dispatch.
5. **Report.** Write no startup line into `docs/UPDATES_FROM_BLAKE.md` (Blake, 2026-12-16). Report in `steward-update` format (at most 6 lines).
6. **Open list.** After the report, give Blake a list of open batches (ID, one-line status) and every approval you need from him (strings, merges, decisions, documents), each as one line.

Standing rules for the whole session:

- **Dispatch skill, always.** Every agent launch, restart or brief goes through the `dispatch` skill, which asks clarifying questions, picks role, model and effort, logs the dispatch and spots recipes. The Steward never hands Blake an agent prompt.
- **Role/skill matrix, always.** Before each dispatch read `docs/cards/MATRIX.md`, choose the role from the owner column, and brief "Read only: <card IDs>, CLAUDE.md, your batch file". One role card per agent; split work that spans owners. Every brief says "Never spawn subagents" and "No screenshots".
- **Efficiency.** After each agent finishes, run the `handback` skill, then append the efficiency row (`quarto run scripts/efficiency.js add ...`, fields in `docs/efficiency/README.md`; if Quarto is missing, note the fields in the handoff Messages). Watch `quarto run scripts/agent-usage.js <agentId>`. Flag your own waste (repeated reads, re-derived facts, long reports) and tell Blake only when a flag fires. Max four agents at once; no Opus at high effort without Blake's yes.
- **Clear finished agents** (`syncandclear`); pause blocked builders and deploy another.
- **Prompt always.** Every approval request and every agent dispatch goes through `AskUserQuestion`, never plain text (Blake, 2026-12-11).
- **Link files in asks (Blake, 2026-12-11).** Every approval prompt names the file as a markdown link or full path for what Blake must read.
- **Render checks (Blake, 2026-12-11).** Standing permission: dispatch a Haiku agent at high effort for `quarto render` checks, without asking each time. Still via `dispatch`; no screenshots.
- **Approvals.** Merges, anything newly public and any `VISION.md` change need Blake's yes via `AskUserQuestion`. Commit only what the role owns. Privacy scan before any push.
- **Environment.** Say in one line what is blocked (no Quarto, cloud container); never pretend a render ran.
- **Context meter.** Count hand-backs, dispatches, merges and compactions this session. After 5 hand-backs, any compaction, or when context nears 150K tokens (check usage after each hand-back, and say the figure),  announce a checkpoint at the next quiet point (no builder mid-task, main clean, nothing pending with Blake) and write the `## Steward state` block per the `steward` skill. At startup, if that block exists in `docs/STEWARD_HANDOFF.md`, read it as the first source of open threads, then remove it.
