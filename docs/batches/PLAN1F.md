# PLAN1F: Doc Generator adapters (PLAN1 step 7)

Status: approved 2026-12-17 (Blake). Role: builder-editor. Plan: proposals/plan1-design-flow.md section 6 step 7, Decisions.
Steps 2-6 proved mostly pre-built; audit first, build only the gap.
- Adapters for ER trace, interface tables, verification fields; "Refresh sources" action.
- Editable Markdown out; markdown.js the only LaTeX converter; outlines name adapters as data; hand edits never overwritten. Import/export regression tests first. Keep student Markdown import and LaTeX export flexible and modular (Blake).
- Also add "tolerance" and "state/mode" chips to the ER editor (tools/requirements, parts-editor.js; Blake 2026-12-17).
- Owned: tools/doc-generator; chips only in tools/requirements.
