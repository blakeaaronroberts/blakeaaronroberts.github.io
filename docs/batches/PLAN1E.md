# PLAN1E: Block Diagram links to interfaces (PLAN1 step 6)

Status: approved 2026-12-17 (Blake). Role: builder-editor. Plan: proposals/plan1-design-flow.md sections 2, 3, 6 (step 6).
Steps 2-5 proved mostly pre-built (BUG18/25); audit first, build only the gap.
- Arrows link to interface definitions; unlinked arrows flagged and can create a stub interface.
- System/architecture/block views leave interface-definition/src/views.js (re-export of block-diagram/src/index.js, used by Doc Generator parseName/project); update Doc Generator imports, then remove the re-export and any old editor config.
- Owned: tools/block-diagram; minimal import edits in tools/interface-definition and tools/doc-generator.
