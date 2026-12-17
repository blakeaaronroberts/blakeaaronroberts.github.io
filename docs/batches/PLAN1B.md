# PLAN1B: ER model and page (PLAN1 steps 2-3)

Status: approved 2026-12-17 (Blake, via Steward dispatch). Role: builder-editor.
Plan: proposals/plan1-design-flow.md sections 4, 5, 6 (steps 2-3), Decisions.

- Step 2 ER model: parts.js, many CR links per ER, approval (record approver and date; warn only), migration so old files open unchanged in meaning. Drafts save without measure/unit; approval requires them.
- Step 3 ER page: parts-editor.js (freeform, WYSIWYG-like components, section 4); Checker split into two headed sections: "Checked by the site" and "Check yourself".
- Owned: tools/requirements. Reads the contract in tools/shared/src/design (PLAN1A); do not change it without reporting.

## Builder result (2026-12-16)

Model, approval, many-CR links, migration and the split checker were already in tools/requirements (BUG18). This batch extracted `parts-editor.js` and added its test. Suggested component set (in the editor): opener, action, object, measure (enforced comparator, value, unit), condition, time, environment, reference, free text. Candidates to add later: tolerance, state/mode. Strings for the editor stay unapproved.

- Blake 2026-12-17: add "tolerance" and "state/mode" ER chips in PLAN1 step 7 (not a separate batch).
