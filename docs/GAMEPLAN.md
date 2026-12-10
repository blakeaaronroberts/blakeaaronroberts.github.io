# Gameplan, 2026-12-10

**Where we are:** the modularity update is merged to `main` (EC1 editor core, Block Diagram, FSM editor, Interface editor, embeddable Workbenches, SCH1.5 and SL1.1 fixes, card tree with CARDS5 to CARDS6b). The session branch renders (32 pages) and the Schematic Editor and navbar load with no errors. All 36 new UI strings are approved. No agents running.

**Next:**
1. Migrate the schematic pointer, export and status line onto the editor core (builder-editor).
2. EMB1.11 Canvas iframe test.
3. Confirm on your machine that a fresh checkout of `main` renders and the Schematic Editor loads.

**Later:** Engineering Requirement tool and Documentation Generator (need your documents). Simulator in the shared `TOOLS` list (you said not yet). Real mount/destroy tests for Slides (needs a DOM library). Prune old worktrees and delete `.agents`, `.codex` and `AGENTS.md` if you don't use Codex.

**Known issues:** your preview did not load the Schematic Editor; likely a stale checkout, unconfirmed. MathJax-dependent browser scenarios (20 of 439) could not run here because the CDN is blocked. Quarto's `toggleColorMode` for `?theme=` is unchecked.
