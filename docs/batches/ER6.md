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

## ER6.2 status (builder-editor, 2026-12-11, branch er6-2)
Done: `tools/requirements/src/rules.js`, `check.js`, `test/check.test.js` (22 tests); `model.js` PROPERTIES now the nine 29148:2018 labels with `auto` and `ask` (migrate test updated). Auto-checked: conforming (opener), unambiguous (vague), complete (comparative, unit), verifiable (number, users time), singular (compound, soft and/or hint), appropriate (how-not-what). Author prompts only: necessary, feasible, correct.
New strings, unapproved: all nine `ask` prompts in model.js; every reason text and weak/strong example in rules.js (e.g. "Needs a unit.", "Name a task and a time ...", "Check that 'and' joins one thing, not two requirements."). Old "Traceable" is no longer a checker property (grouping covers it).
Deferred: flaws.js kept (ER6.7); view rendering (ER6.5). Verifiable fires on any sentence with no number (e.g. "shall log data"): per plan, hint wording only.

- Decision (Blake, 2026-12-11): ER6.2 merged; Verifiable stays a flag for any sentence without a number (per plan). Strings unapproved above.

- Decision (Blake, 2026-12-11): ER6.3 (er6-3, 81e7157) held on its branch until ER6.4 lands (view.js broken meanwhile); removing a customer keeps its ERs in the ungrouped bucket.
ER6.3 done (er6-3): state.js v2 rewrite, state.test.js (9 tests). Old view.js uses removed v1 session API and is broken until ER6.4. flaws tests dropped from state.test.js (flaws.js left for ER6.7).

## ER6.4 and ER6.5 status (builder-editor, branch er6-3)
Done: `exports.js` (grouped Markdown, grouped longtable with spanning customer rows, JSON v2, CSV removed), `model.js` `groupsOf` and `UNGROUPED`, `view.js` rewrite (one page, `<details>` More, live checker, grouped list), `strings.js`, css, `test/exports.test.js`, `test/view.test.js` with `test/dom.js` stand-in (52 tests pass; doc-generator 50 and logic/requirements 18 still pass, no autofill change needed).
New strings, unapproved: all of `strings.js` (e.g. "Customer requirements", "Add customer requirement", "Your sentence (edit freely)", "Rebuild from the slots", "Checker", "Flags", "More (optional)", "Verification ideas", "Weak:", "Stronger:", "No customer requirement yet", "no problem found", "fix", "check", "ask yourself", "Fix:", export column heads "ID / Requirement / Verification / Check", "No engineering requirements yet.").
Deferred: ER6.6 hide SVG/PNG items and project ZIP (output-actions option); ER6.7 delete `flaws.js`, `core.js` re-export check. The checker shows all nine 29148 properties (plan section 6 said four; Blake's later decision).

- Decision (Blake, 2026-12-11): ER6.3 to 6.5 merged. Checker shows all nine 29148 rows (unchecked as ask-yourself prompts). Open: ER6.6 (hide SVG/PNG, project ZIP), ER6.7 (delete flaws.js). Render check owed (Haiku).

## ER6.6 and ER6.7 status (builder-editor, branch er6-6)
Done: `tools/shared/src/output-actions.js` option `exports` (default `["svg","png"]`, so other tools unchanged; `[]` leaves out the Export menu); new pure `exportEntries`, tested in `tools/shared/test/output-actions.test.js`. `tools/requirements/src/view.js` passes `exports: []`: no SVG, PNG or project ZIP item (the shared menu had no ZIP item; Copy TeX/MD stays). `flaws.js` deleted (nothing imported it). `core.js` had the re-export twice: duplicate removed, now one line (test added).
Deferred: `docs/cards/skills/requirements.md` still names `flaws.js` and v1 exports (Scribe/Steward, outside paths). Render check still owed.
New strings: none.

- Decision (Blake, 2026-12-11): all ER6 strings (all sub-batches, incl. ER6.6-6.7) approved.
