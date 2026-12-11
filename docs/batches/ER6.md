# ER6: streamline the Engineering Requirement tool (plan first)

Status: Proposed (Blake 2026-12-11, "needs a lot of work"). Plan-only: `proposals/er6-streamline-plan.md` to be written. Not dispatched. Supersedes the extra-field design of ER1 to ER4 where they conflict; the plan lists what is removed.

## Problem (Blake)
An engineering requirement is a short, concise statement the engineer synthesizes from customer requirements. It starts with "The system shall", "The system must" or "9 out of 10 users" and states one requirement meeting IEEE's four properties. The extra fields on the current page are unnecessary. Wanted: a streamlined tool that helps students structure these short sentences.

## Decisions (Blake, 2026-12-11)
- Core: guided sentence builder to start, editable sentence, live checker underneath (all three together).
- Openers: "The system shall", "The system must", "9 out of 10 users".
- Feedback per sentence: the four properties with a reason (Abstract, Traceable, Verifiable, Unambiguous; the plan must double-check the property names against IEEE, as Blake asked on 2026-12-10), vague-word flags, missing measurable value or unit, multiple requirements in one sentence (compound and/or).
- Inline weak-to-strong rewrite examples with each flag; light and fun.
- Per item: Customer Requirement and the ER sentence are the core. Everything else (trace link detail, verification-method brainstorming, type tag) is optional and collapsed beneath. Blake may want verification brainstorming while writing; not sure.
- List grouped by customer requirement (each customer need heads a group of ERs).
- Exports: LaTeX table, Markdown/copy list, JSON/project ZIP (feeds Doc Generator autofill); no SVG/PNG (hide the image items the shared menu shows).
- Remove all other fields now on the page.

## Plan decisions (Blake, 2026-12-11; plan proposals/er6-streamline-plan.md on branch er6, b1e56ff)
- D2 new v2 model (customer requirements separate); D4 migration keeps `_legacy` copy one release; D5 remove "Spot the flaw", reuse pairs as rewrite examples; D3, D6, D7 accept plan; D1 IEEE property names: Blake checks later on the OSU copy (1233 may be superseded by ISO/IEC/IEEE 29148). ER6.0 (logic core fromJSON and Doc Generator autofill accept v2) is outside builder-editor paths: needs builder-logic first.

- Decision (Blake, 2026-12-11): ER6 D1 resolved: property names from ISO/IEC/IEEE 29148:2018 (IEEE 29148 2011 edition superseded; edition 3 only a draft); cite IEEE 1233 as predecessor.

- Decision (Blake, 2026-12-11): ER6 property labels switch to ISO/IEC/IEEE 29148:2018 names (necessary, appropriate, unambiguous, complete, singular, feasible, verifiable, correct, conforming). ER6.1 model.js PROPERTIES still holds the four old labels: update in ER6.2 (checker) in the same pass, with strings.
## ER6.1 status (builder-editor, 2026-12-11, branch er6-1)
Done: `tools/requirements/src/model.js` (v2 shape, OPENERS, PROPERTIES, STANDARD cite 29148:2018 with 1233 as predecessor, `problems`), `migrate.js` (`migrate`, `parseDocument`; reuses logic core `migrateToV2`), `test/migrate.test.js` (7 tests). No new on-screen strings. Old `state.js`/`flaws.js` untouched (ER6.3, ER6.7).
