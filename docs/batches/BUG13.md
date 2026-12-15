# BUG13: Workbench: bring back the circuits/systems switch, fewer tabs; ER, Interface Definition, Block Diagram and Doc Gen live in the Systems Workbench.

Status: built on branch worktree-agent-a62b9401d37e5dc78, awaiting review (2026-12-15). Role: builder-editor.

Note: BUG4 removed the switch under the 2026-12-14 "One Workbench" decision; this review replaces that for circuits/systems.

## Request (Blake, 2026-12-14)
- It looks like we lost the circuits and systems switch for the workbench altogether. Either that or I can't find it. 
  - Put this back somewhere or let me know where it is. 
  - There are too many tabs on the workbench. 
- Engineering Requirements, Interface Definition, Block Diagram, and Doc Gen should be in the Systems Workbench.

## Built (builder-editor, 2026-12-15)
- Switch: two small buttons "Circuits" / "Systems" at the start of the tab bar (`figure-editor/src/workbench.js`, strings in `figure-editor/strings.md`). It hides the other set's tabs; the workbench follows the tab in view (saved layout, ?view=, Alt+PageDown, opened project). Each remembers its last tab.
- Sets (`domains.js` WORKBENCHES): Circuits = Schematic, Timing, Simulator, Function Lab, Solver, Number systems, State machine, SystemVerilog, Slide. Systems = Engineering Requirements, Interface Definition, Block Diagram, Doc Generator. Tab order and names changed in `tabs.js`.
- Doc Generator is now a real tab (`modules.js`, replaces the Document placeholder).
- Project open: `parts.onProject` switches workbench (circuit part: Circuits; diagram or requirements alone: Systems). Old `domainForProject` removed.
- Not done (outside paths): project ZIP has no roles for requirements or doc-generator (`tools/shared/src/project.js`). Browser scenarios not run (no Deno or browser here); Deno tests run under node shim only.
