---
id: skills/logic/requirements
kind: skill
owner: builder-logic
status: draft
covers:
  - tools/logic/requirements/src/model.js
  - tools/logic/requirements/src/traits.js
  - tools/logic/requirements/src/words.js
  - tools/logic/requirements/test/run.js
needs: [skills/checks]
verified: 229276cf
---

# Requirements core

**What it is.** The DOM-free core of the Engineering Requirement tool (ER1 plan): ten categories with the fields from Blake's document (`docs/inbox/engineering_requirements.md`), four kinds, and `checkTraits` returning `{ok, reason, auto}` for Abstract, Traceable, Unambiguous and Verifiable.

**Rules and gotchas.**
- Only form checks are automatic; judgement traits need the student's confirmation. No pretend AI.
- Customer requirements get no trait check (refined, not checked); functional and constraint requirements skip the "number with unit" rule (Blake approved 2026-12-10).
- `words.js` is a draft: every word has a document source and `approved: false` until Blake approves it.
- IEEE 1233 hint is name only in data; links per trait wait for Blake's URLs.

**Tests.** `quarto run tools/logic/requirements/test/run.js`.
