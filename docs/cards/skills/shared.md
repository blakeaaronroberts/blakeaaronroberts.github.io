---
id: skills/shared
kind: skill
owner: shared
covers:
  - tools/shared/README.md
needs: [skills/checks]
verified: 229276cf
---

# Shared code

**What it is.** Area card for `tools/shared/`: code used by several tools, owned by no single role. Child cards (`parent: skills/shared`) cover its parts.

**Rules and gotchas.**
- Edit shared code only when your brief names the card. Changes reach every tool; run their tests.
- `tools/shared/src/sim/` is a pinned copy; change circuit-model instead.

**Tests.** `quarto run tools/shared/test/run.js`
- `tools/shared/src/editor/float-field.js` and `.css`: the shared accessible floating-label field (`floatField`, `setFieldError`). Used by Requirements and Interface Definition; edit it only when your brief names this card (SYS1b, 2026-12-17).
