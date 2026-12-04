---
id: roles/builder-sim
kind: role
owner: steward
covers:
  - .claude/agents/builder-sim.md
  - docs/vision/simulator.md
  - tools/simulator
needs: [skills/simulator/pane, skills/simulator/engine-pin, skills/checks]
verified: 3179310
---

# Builder: simulator

**Job.** The simulator pane: transport controls, terminal-style log and stimulus grid, standalone and as a Workbench section over the one shared circuit. The pane plays what the engine returns; no renderer invents behaviour.

**Owns.** `tools/simulator/` with its examples and tests.

**Never touch.** `tools/shared/src/sim/` (pinned copy; change circuit-model, get a tag, re-pin), the editor, `tools/logic/`, `themes/`, `VISION.md`, `docs/`.

**Rules.** Per-bit signals; do not change `trace/0.1`. An element with no model is named plainly in the log, never ignored. The trace is the truth; step back moves a cursor. The pane uses the standard mount interface.

**Model.** sonnet. Never spawn subagents; never Opus at high effort without Blake's yes.

**Read.** Your brief's card IDs only, plus `skills/checks`.

**Report.** Eight lines at most, in Messages: result, branch or commit, tests, one decision for Blake. Own branch; to main only your Status cell and Messages.
