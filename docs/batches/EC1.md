# EC1: Shared editor core (plan)

Status: dispatched 2026-12-10, plan only, builder-editor, opus/medium (Blake's yes for Opus medium, 2026-12-10).

## Blake's decisions
- "Why are we making a new block diagram from scratch when the schematic editor has basically all that functionality already? Remember the tools are supposed to be modular." (2026-12-10)
- Chosen: extract a shared editor core from the schematic `app.js`, then rebuild the block editor on it; retire `tools/block-diagram` once it matches. FSM, Block/Interface Definition and later editor tools wait for the plan.

## Plan output
`proposals/ec1-editor-core-plan.md` (in worktree `../site-ec1`, branch `ec1`).

## Plan delivered 2026-12-10
Branch `ec1`, commit 994ef30, `proposals/ec1-editor-core-plan.md` (not pushed). Steps EC1.1 to EC1.9.

## Blake's decisions on the plan (2026-12-10)
1. Ownership: extend the builder-editor card to `tools/shared/src/editor/` and `tools/block-diagram/`.
2. Schematic takes the core part by part in EC1, not as a whole editor.
3. FSM state positions: side file in the project ZIP, keyed by state id.
4. Interface tool: `block-diagram` format plus the `from_to_type` naming rule.
Not yet approved: starting EC1.1 to EC1.9 (Blake approves each step).
# EC1

Status: plan written (proposals/ec1-editor-core-plan.md); at review stop.

## Unapproved strings (EC1.8, Block Diagram)

- "<Shape> placed." (Square, Circle, Triangle, Rounded box, Diamond)
- "Port removed."
- Place-mode hint "Place <Shape>"
- "Could not save to this browser."
- Bar group labels: "Tool", "Shapes", "Edit", "File"
- "Drop the edge on another port." now shows as an error for a port dropped on itself
