# ER2

Status: dispatched 2026-12-10 (builder-logic, sonnet, low), branch `er2`. Plan: proposals/er1-engineering-requirement-plan.md; decisions in docs/batches/ER1.md. ER3 (UI, builder-editor) and ER4 (exports and page, builder-site) follow on Blake approval.

## Result (builder-logic)

Core in `tools/logic/requirements/` (model, traits, words, tests, README). Steward: add a card for this directory.

Unapproved strings (Blake, line by line): all trait reason strings in `src/traits.js`; word lists in `src/words.js` (each word has its document source, `approved: false`); "Describes what, not how", "Stakeholders could not disagree", "I can test this in my project's time and budget" are UI strings for ER3.

Decisions and notes for Blake:
- Traits are `{ok, reason, auto}`. Abstract, Unambiguous, Verifiable stay unmet until the student ticks. Traceable is automatic (source picked).
- Customer requirements get no trait check (refined, not checked). Functional-only and Constraint skip the "number with unit" rule (the document's functional example has no number).
- "operate", "failure", "failure rate", "senior students" are hints only (document accepts them if agreed), never failures.
- IEEE 1233 link: `url: null`, text "IEEE Std. 1233-1998". Blake to supply URL (OSU network).
- Verification time limit is a student setting (`maxVerifyDays`), no default.
- Proposed words not in the document (marked in the list): "long distance", "better/closer" as vague, "smaller/faster/cheaper" bare, "wireless network", "router".
