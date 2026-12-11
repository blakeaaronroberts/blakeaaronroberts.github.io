# Hooks

Claude Code hooks, registered in `.claude/settings.json`. All fail open.

- `steward-brief.js` (SessionStart): open handoff rows, last 3 Messages, git status and worktrees, untriaged count.
- `hooks.js pre-bash`: block `git push ... main` unless `privacy-scan.js` is clean; block `quarto render` while a preview runs.
- `hooks.js pre-read`: block `docs/efficiency/log.jsonl`; whole-file reads of the handoff and archive.
- `hooks.js pre-agent`: brief must contain "Never spawn subagents" and "No screenshots". The fifth-concurrent-agent check is not done (hooks cannot see running agents).
- `hooks.js subagent-stop`: append a `docs/dispatch-log.md` line and an `efficiency.js add --agent` row; unknown fields `n/a`.

Test: `quarto run scripts/test/hooks.test.js`. Hooks reach other worktrees only after merge.
