# ER7: ER tool reorganisation and on-rails fields

Status: built on branch er7, awaiting review (2026-12-17). Source: [docs/sys_wb_review.md](../sys_wb_review.md) section "Engineering Requirements" (Blake's text, verbatim there).

- Organise controls, checker and flags more intuitively (UX reviewer pass).
- Measure unit and similar fields become dropdowns with every ECE unit; infer other fields needing this; as on-rails as possible.
- Results tab in left rail does nothing: fix.
- Approval may not belong here; save the idea, do not build.

## Parked idea (not built)

Approval may not belong in the ER tool. Idea: approval is a review step done on the finished requirement set (a sign-off by a named reviewer with date), likely in the Workbench or a separate review tool, not per ER while writing. For now the fields sit under "More (optional)" in the builder and stay in the model.

## Built

- Checker and flags moved to the Results pane (live check of the sentence, then requirements to fix); Results never empty.
- Measure comparator, unit and lead words (condition, time) are dropdowns; units grouped (`src/units.js`), old values stay selectable.
- Approval folded into "More (optional)".
