# PLAN1C: Interface model and page (PLAN1 steps 4-5)

Status: approved 2026-12-17 (Blake, via Steward dispatch). Role: builder-editor.
Plan: proposals/plan1-design-flow.md sections 2, 6 (steps 4-5), Decisions.

- Step 4 Interface model: pure module; move types.js use and naming onto it; migrate arrow props, asking if the two autosaves differ. Interfaces link to ERs (many parents). "outside" replaces external block names, optional label.
- Step 5 Interface page: same form layout as the ER tool (tools/shared/src/editor/shell/form.js), NOT a block editor; flag interfaces with fewer than three properties. Each property: Value, Why this value, How you know (calculation/simulation/datasheet). Verification stays as fields (no separate module).
- Blake: interfaces can be instantiated in any applicable tool, populate the others, throw flags, and the link can be severed when a tool is embedded alone.
- Owned: tools/interface-definition. Do not touch block-diagram (PLAN1 step 6) or tools/requirements (PLAN1B).
