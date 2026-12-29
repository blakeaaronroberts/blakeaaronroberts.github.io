# STAB2: fix what the STAB1 browser tests fail

Blake, 2026-12-29: fix the failures with one UX designer. Tests and causes: `scripts/browser/README.md`, `docs/batches/STAB1-checks.md`.

| Part | Role | Checks |
|---|---|---|
| Shell, rails, toolbars | builder-editor | 1, 2, 3, 8, 10, 12, 13, 14, 15 |
| Simulator example not loaded | builder-sim | 22 |
| axe findings, incl. version link contrast | builder-site | 28 |
| Rulings and review | ux-designer | 3, 8, 12, 13 (the tests' reading of RAIL1 is unconfirmed) |

Causes seen: the Schematic Editor page does not load `shared/editor-shell.css`; the Selection pane overlaps the rail and has no Close; the Workbench bottom rail is 8 px short; a State Machine rail button has no name; the Simulator opens with an example selected but not loaded.

Recapture baseline pictures after the fixes, for Blake to approve.
