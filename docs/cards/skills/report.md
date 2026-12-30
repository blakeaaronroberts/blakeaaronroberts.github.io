---
id: skills/report
kind: skill
owner: steward
covers:
  - docs/STEWARD_HANDOFF.md
needs: []
verified: 229276cf
---

# Report

**What it is.** The one report format every agent but the Steward uses when it hands back. The Steward's own rule is on `roles/steward`.

**Format.** In Messages, eight lines at most:
1. Result.
2. Branch or commit.
3. Tests run and outcome.
4. One decision for Blake.

Add nothing else. Detail goes in the Status cell of your batch file.

**Rules.**
- Commit to your own branch. To main go only your Status cell and Messages (the Scribe's docs and the Steward's files excepted, per `CLAUDE.md`).
- Never paste long logs; name the file.
- A role card may change what the report contains (the UX designer reports a document link); the line limit stays.
