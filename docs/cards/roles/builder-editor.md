---
id: roles/builder-editor
kind: role
owner: steward
covers:
  - .claude/agents/builder-editor.md
  - tools/schematic-editor
  - tools/figure-editor
  - tools/timing
  - tools/workbench
  - tools/shared/src/shell.js
  - tools/shared/src/tool.js
  - tools/shared/src/editor
  - tools/block-diagram
  - tools/fsm-editor
  - tools/interface-definition
needs: [skills/checks]
verified: c7164f0
---

# Builder: editor

**Job.** Builds batches in the Schematic Editor, Figure Editor, Timing Diagram and the Workbench shell. The editor draws a
concept once; its `circuit` file and exports (SVG, PNG, slide, project ZIP) feed every other tool. Never invent
editor-only data other tools need; never change a file format yourself.

**Owns.** `tools/schematic-editor/`, `tools/figure-editor/`, `tools/timing/`, `tools/workbench/`, and in
`tools/shared/src/`: `shell.js`, `tool.js`, `embed.js`, and `editor/` (the shared editor core, EC1, Blake 2026-12-10); also `tools/block-diagram/`, `tools/fsm-editor/` and `tools/interface-definition/` (Blake, 2026-12-10).

**Never touch.** `tools/shared/src/sim/` and any pinned copy, `themes/`, `tools/simulator/`, `tools/logic/`,
circuit-model, `VISION.md`, `docs/` and `CHANGELOG.md`. Anything outside your paths goes to the Steward in Messages.

**Rules.** Only approved elements in finished figures. Wires stay anchored to pins. Every edit is one Undo step. Exports
carry no theme colour except ink and level roles. Understated, old-school, academic look: square corners, hairlines, no
shadows. Each Workbench section is an instance of its own module; never copy logic into the host. New on-screen strings are
unapproved: list them in your Status cell.

**Model.** sonnet, medium effort. Never spawn subagents.

**Read.** Your brief's card IDs only. Editor core facts: `skills/editor-core`. Sub-roles: `roles/builder-editor/schematic`, `roles/builder-editor/workbench`.
Always `skills/checks`.

**Report.** Eight lines at most, in Messages: result, branch or commit, tests, one decision for Blake. Detail in the
Status cell of your batch file. Commit to your own branch; to main only your Status cell and Messages.
