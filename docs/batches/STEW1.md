# STEW1 (startup hooks and protocol)
Blake, 2026-12-17: make every startup read conditional on what the hook reports.
- docs/UPDATES_FROM_BLAKE.md: read only when untriaged items > 0, and only the sections above `## Triage`.
- docs/STEWARD_HANDOFF.md: read only when the hook reports a checkpoint block.
- docs/cards/MATRIX.md: read only when dispatching.
- Hook prints "triage needed: yes/no" and a checkpoint-block flag.
- Update /thesteward command, steward skill, Inbox rule in docs/cards/roles/steward.md. Audit the other hooks for the same pattern.
Split: builder-site does scripts/steward-brief.js (+test) and the hook audit report; the Steward edits command, skill and card.
