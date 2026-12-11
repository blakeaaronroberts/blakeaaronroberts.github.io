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
