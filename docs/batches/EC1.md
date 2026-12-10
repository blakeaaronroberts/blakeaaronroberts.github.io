# EC1: Shared editor core (plan)

Status: dispatched 2026-12-10, plan only, builder-editor, opus/medium (Blake's yes for Opus medium, 2026-12-10).

## Blake's decisions
- "Why are we making a new block diagram from scratch when the schematic editor has basically all that functionality already? Remember the tools are supposed to be modular." (2026-12-10)
- Chosen: extract a shared editor core from the schematic `app.js`, then rebuild the block editor on it; retire `tools/block-diagram` once it matches. FSM, Block/Interface Definition and later editor tools wait for the plan.

## Plan output
`proposals/ec1-editor-core-plan.md` (in worktree `../site-ec1`, branch `ec1`).
