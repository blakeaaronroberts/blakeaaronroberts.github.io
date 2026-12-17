# STEW1 (startup hooks and protocol)
Blake, 2026-12-17: make every startup read conditional on what the hook reports.
- docs/UPDATES_FROM_BLAKE.md: read only when untriaged items > 0, and only the sections above `## Triage`.
- docs/STEWARD_HANDOFF.md: read only when the hook reports a checkpoint block.
- docs/cards/MATRIX.md: read only when dispatching.
- Hook prints "triage needed: yes/no" and a checkpoint-block flag.
- Update /thesteward command, steward skill, Inbox rule in docs/cards/roles/steward.md. Audit the other hooks for the same pattern.
Split: builder-site does scripts/steward-brief.js (+test) and the hook audit report; the Steward edits command, skill and card.

## Hook audit
- steward-brief.js: now prints `triage needed` and `checkpoint block` first; redundant "Untriaged items" trailer removed (done, tested).
- steward-brief.js git(status -sb, worktree list), unconditional: keep, short. Could skip worktrees when only one (propose; low gain).
- steward-brief.js compactRows: caps 12 rows, older ids listed in one line; ok. Message lines slice 300 chars x3; could be 200 (propose).
- archive-triage.js:17: reads and parses UPDATES_FROM_BLAKE.md every start, writes only if moved; prints "archived 0" every start. Propose: print nothing when moved=0 (safe, not done: SessionStart prints are the only output; Steward may rely on it).
- archive-triage.js:3: archives only lines under `## Triage`; the file is read twice per start (also by steward-brief). Propose: one shared read; low gain.
- hooks.js:24 pre-read: deny only on whole-file read of handoff; no startup cost. Fine.
- hooks.js:7 pre-bash: runs privacy scan only on push main; preview check only on quarto render (PowerShell CIM query ~1s). Fine.
- hooks.js:31 pre-agent: string match only. Fine.
- hooks.js:55 subagent-stop: appends dispatch-log and spawns quarto efficiency add on every stop (stdout null). Propose: skip when id n/a (already done).
- filter-tests.sh:4-9: runs per Bash call, sed+grep only; output empty unless test cmd. Fine.
- settings.json: two quarto launches at SessionStart (archive, brief); each ~Deno boot. Propose merging archive-triage into brief (one launch), needs Steward.
