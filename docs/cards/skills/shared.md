---
id: skills/shared
kind: skill
owner: shared
covers:
  - tools/shared/README.md
needs: [skills/checks]
verified: c12629a
---

# Shared code

**What it is.** Area card for `tools/shared/`: code used by several tools, owned by no single role. Child cards (`parent: skills/shared`) cover its parts.

**Rules and gotchas.**
- Edit shared code only when your brief names the card. Changes reach every tool; run their tests.
- `tools/shared/src/sim/` is a pinned copy; change circuit-model instead.

**Tests.** `quarto run tools/shared/test/run.js`
