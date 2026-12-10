# Engineering Requirement core

DOM-free core of the Engineering Requirement tool (ER2). No UI yet.

- `src/model.js`: kinds, ten categories and their fields (the document's phrases), requirement and document shapes, statement assembly, JSON round trip, IEEE 1233 hint data (`url: null` until Blake supplies links).
- `src/traits.js`: `checkTraits(req, {ids, maxVerifyDays})` returns `{applicable, traits:{abstract, traceable, unambiguous, verifiable}, allMet, failing}`. Each trait is `{ok, reason, auto}`. `auto: true` means the tool decided on form alone. Judgement traits (Abstract, Unambiguous, Verifiable) stay unmet until the student confirms. No AI.
- `src/words.js`: DRAFT word lists, each word with its source in `docs/inbox/engineering_requirements.md`. All `approved: false` until Blake approves.

Run tests: `quarto run tools/logic/requirements/test/run.js`
