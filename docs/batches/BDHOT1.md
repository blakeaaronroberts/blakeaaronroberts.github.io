# BDHOT1: Block Diagram hotfix

Source: `docs/inbox/update_124pm_122926.md` (Blake, 2026-12-29). Plan approved 2026-12-29, two merges. builder-editor, Opus 5.6, medium, own worktree. Starts after STAB2 is merged.

Decisions:
- Workbench parity: fix the Block Diagram top bar now; list gaps in other tools, do not fix them.
- Open arrows: either direction (port to empty canvas, or empty canvas to port); the free end takes a name; it is a system-level interface.
- Interface editing: name, description, signals (direction, width), saved to the set the Interface Definition tool reads.
- Extras: double-click rename, alignment guides, starter example, Ctrl+D duplicate. Skip any that exist.
- Allowed outside tools/block-diagram: tools/shared, tools/figure-editor (top bar), and a new diagram format version (old files must still open; interface-definition and doc-generator handle it).

Steps (each bug: failing test first; stop and report at 40 turns):
Merge 1: (1) selection and tool panes replace each other on one side (check what STAB2 fixed), apply in the shared shell; (2) workbench Block Diagram top bar matches standalone.
Merge 2: (3) open arrows; (4) interface editing; (5) extras.
Checks: block-diagram, interface-definition and doc-generator tests; STAB1 browser checks that apply; full publish checks before any push. No screenshots. Ask before any merge or push.
Done: all bugs fixed; the tool still loads, places, connects and exports.

## State 2026-12-29 (Steward)
Merge 1 pushed (280dd930): panes swap on one side, Workbench top bar, strings fix.
Merge 2 (0e43b610, join not re-reviewed by a critic): open arrows (format block-diagram/0.7, Connect mode only, Blake), interface editing, Ctrl+Z after Delete, browser checks 3 and 30-35.
Not started: step 5 extras (double-click rename, alignment guides, starter example, Ctrl+D).
Follow-ups (notes in C:/Users/blake/reviews/live/BD*.md): interface set is one per browser and left out of saved projects (decision; recommend per diagram); in system view an ordinary arrow can cross an open-arrow name; critic lows 11, 12, 14; BDIFACE strings (STRINGS.if*) unapproved; Workbench top bar gaps, State Machine largest; pane widths differ so canvas shifts on swap.
