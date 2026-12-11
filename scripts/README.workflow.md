# Workflow scripts

Run with `quarto run scripts/<name>`. Tests: `quarto run scripts/test/eff1.test.js`.

- `steward-brief.js`: SessionStart brief. Untriaged count skips decided/done items; shows at most 12 active open batches, rest collapsed to one line.
- `archive-triage.js [keep=10]`: moves older Triage lines from `docs/UPDATES_FROM_BLAKE.md` to `docs/updates-archive.md`. Decision lines stay. Idempotent.
- `overlap-check.js <branchA> <branchB>`: files changed vs `main` in both; exit 1 on overlap.
- `bookkeeping-commit.js`: commits only `docs/dispatch-log.md` and `docs/efficiency/log.jsonl` if modified.
