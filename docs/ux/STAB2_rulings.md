# STAB2 rulings (branch stab2ux): checks 3, 8, 12, 13

RAIL1 = top toolbar. It says nothing on side rail or Selection pane, so A1-A5 are new rulings.

## Selection pane (3, 8)
- A1. Docks right by default, inboard of the rail. Rail keeps the edge. No overlap. Canvas shrinks.
- A2. Header has Close: same icon, name and tooltip "Close" as other panes. Surface and ink-muted roles, focus role ring.
- A3. Close hides pane, keeps canvas selection, returns focus to the Selection rail button. That button still toggles.
- A4. One pane per side. Opening Selection or a right-docked pane closes the other.
- A5. Rail on left (pane docked right): Selection still docks right.

## Check 12: matches RAIL1. No change.
- Right end order: Undo, Redo | Open project, Open, New, Save | Export.

## Check 13: matches RAIL1. No change.
- Text allowed: figure title, status, frame selector, Export (exact word; "Export SVG" fails).
- A toolbar select or menu showing its value fails. Use icon menu with name and tooltip.
- If truth-table, solver or analyze selects change, update `fillIn` in checks.js to match.

## Test corrections
- Check 8: for Selection, click its Close and assert `.fe-right` is hidden. Now only checks button exists.
- Check 3: none.

## Open for Blake
- Toolbar selects on truth-table, solver, analyze: icon menu (recommended, follows RAIL1) or allow text.
