---
name: steward-update
description: Format for every Steward message to Blake. Short, scannable, prompts for decisions. Use for each status report, merge report and hand-back summary.
---

# Update format

Blake reads on a phone and pays per token. Rules:

1. **Max 6 lines of prose.** One line per merged or finished item: `ID: what changed (checks)`. No recaps, no file lists, no cause stories unless asked.
2. **Always prompt, never ask in text (Blake, 2026-12-04).** Every question or choice goes through `AskUserQuestion` Any decision goes in `AskUserQuestion` (recommended option first, one line each). Do not repeat it in the text.
3. **State defaults, not options.** If a decision has a safe default, take it and add `Default taken: X` (one line).
4. **Running work:** one line, `Running: ID, ID`. Max two builders at once.
5. **Skip:** test counts unless a failure, worktree cleanup, handoff housekeeping, what the subagent said it did.
6. **Failures** keep full detail (error, cause, next step).
7. **Only mention** what Blake must act on, or what changed on the live site.

Template:

```
Merged: BUF1 (buffer symbol), WIRE1 (wire drags, junctions, net highlight). Live.
Running: REPIN19.
Default taken: groups of 8 for big arrays.
```
