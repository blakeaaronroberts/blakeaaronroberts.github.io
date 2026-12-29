# Hooks

Claude Code hooks, registered in `.claude/settings.json`. All fail open.

- `steward-brief.js` (SessionStart): open handoff rows, last 3 Messages, git status and worktrees, untriaged count.
- `hooks.js pre-bash`: block `git push ... main` unless `privacy-scan.js` is clean; block `quarto render` while a preview runs.
- `hooks.js pre-read`: block `docs/efficiency/log.jsonl`; whole-file reads of the handoff and archive.
- `hooks.js pre-agent`: brief must contain "Never spawn subagents" and "No screenshots". The fifth-concurrent-agent check is not done (hooks cannot see running agents).
- `hooks.js subagent-stop`: append a `docs/dispatch-log.md` line and an `efficiency.js add --agent` row; unknown fields `n/a`.

Git hook, separate from the above: `githooks/pre-commit` runs `privacy-scan.js --staged` and blocks the commit on a finding or an error.
It then runs `steward-rules-check.js --staged`, which blocks a commit that removes, rewords or moves a rule listed in
[steward-rules.md](steward-rules.md) without a new approval line there. That file says how to approve and what the check
cannot stop. The check comes from beside the hook, so older branches are covered; if it is missing, the step is skipped.
By hand: `quarto run scripts/steward-rules-check.js` (list against sources), `--since <rev>` (HEAD against a revision,
for what merges and `--no-verify` let in).
It does not run on merge commits. Turn on once per clone, after merge to `main` (covers every worktree):
`git config core.hooksPath C:/Users/blake/blakeaaronroberts.github.io/scripts/githooks`. Off: `git config --unset core.hooksPath`.

Test: `quarto run scripts/test/hooks.test.js`; git hook: `quarto run scripts/test/privacy-scan.test.js`, `quarto run scripts/test/steward-rules.test.js`. Hooks reach other worktrees only after merge.
