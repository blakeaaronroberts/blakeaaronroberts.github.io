# SHELL1 UX spec: the shared editor shell for Block, Interface and FSM

Branch: `shell1-ux` (read against `main`, `createShell` in `tools/shared/src/editor/shell/`). Reference: the Schematic Editor `.fe` page.
Rule: colours are theme roles only (`--role-ink`, `--role-muted`, `--role-accent`, `--role-rule`, `--role-edge`, `--role-background`). Light and dark use the same roles; no literal colour anywhere. All strings are unapproved until Blake approves them (list in section 12). No screenshots were used; numbers come from `editor.css`, `rail.js` and the plan.

## 1. Principle

Chrome is identical in all four tools. Only toolbar buttons, rail panes, status cells and Keys rows differ, and they are data in `createShell`. A tool never adds CSS for chrome. Per-tool CSS (`.bd-`, `.fsm-`) styles only drawing content and pane bodies.

## 2. Frame

- Grid: toolbar (full width, row 1); rail 44 px; flyout 160 to 480 px (default 240, step 16, resizer, Ctrl+B); viewport (fills); status line (row last).
- Viewport: one canvas, `--role-rule` hairline frame, background `--role-background`. No inner card, no shadow.
- Width classes (from the editor's own box, `fitFor`): narrow <600, compact <900, medium <1024, wide. Flyout pushes the canvas from 1024 (Keep open); below it overlays.
- Dock: left by default, "Dock right" as the schematic has.

## 3. Toolbar

One row, 40 px high, buttons 28.8 px (1.8 rem), 8 px gaps, hairline (`--role-rule`) between groups. Order, left to right: name (editable, first), groups below, end group right. Icon-only buttons carry `aria-label` and `data-tip`; text buttons only where no icon exists (name of tool shapes, "Export"). Disabled: `--role-muted`, no hover.

| Group (label) | Block | Interface | FSM | Buttons |
|---|---|---|---|---|
| Tool | yes | yes | yes | Select; Block: Port, Connect; Interface: Port, Connect; FSM: State, Arc |
| Place | Shapes (rect, chevron, triangle, circle: the block shapes) | same | no | Places by the Symbols pane too; the toolbar group is a shortcut for the last four used |
| Edit | yes | yes | yes | Undo, Redo, Delete |
| Clipboard | yes | yes | yes | Cut, Copy, Paste, Duplicate |
| View | yes | yes | yes | Zoom out, Zoom in, Fit, Grid (cycles 1, 1/2) |
| View level | no | System, Architecture, Block (segmented, one pressed) | no | Interface only |
| Help (end) | yes | yes | yes | Keys (?), Tour |
| File (end) | yes | yes | yes | Open, Save project, Export (opens the Export window; the only accented text button) |

Rules: the Tool group is a radio group (`aria-pressed`), Escape returns to Select. "Scale all" (Block today) moves to the Selection pane. Interface and Block are two tools sharing this shell, so they differ only by View level and pane list.

Narrow (<600): name stays; groups collapse to the Tool group, Undo, Redo and a "More" button whose sheet lists the other groups (as the schematic's slide view does now); Export stays visible. Every button 44 px high at narrow.

## 4. Rail icons

16-unit grid, 1.5 px stroke, `currentColor`, no fills except the Warnings dot. States: rest `--role-muted`; hover `--role-ink`; pressed (pane open) `--role-ink` plus a 2 px `--role-accent` bar on the rail edge; focus ring section 11. Existing keys reused: selection, export, warnings. New icons needed (drawn in `RAIL_ICONS`, outline style):

| Key | Pane | Drawing |
|---|---|---|
| symbols | Symbols | rect and chevron outlines stacked |
| tables | Tables (FSM) | 2 by 3 grid |
| interfaces | Interfaces (Interface) | two rects joined by a double arrow |
| view | View (Interface) | stacked layers |

Rail order: Symbols or States, Selection, Tables or Interfaces, Export, Warnings (last, shown only when present). Tooltip text is the pane title.

## 5. Panes

Pane header: `label-mono`, 0.72 rem, small caps tracking .06 em, `--role-muted`; top hairline `--role-rule`; 32 px high, whole row clickable; caret none (the rail shows state). Pane body: 12 px padding, 0.72 rem text, form controls 1.45 rem high, label column 4.4 rem.

Open by default on first visit: Symbols (Block, Interface); Selection (FSM). The saved open set per tool is kept as the schematic does. One pane open at a time in `name` groups; Selection and Warnings may open alongside.

- Selection: title line is `.fe-ident` (0.72 rem, 600, ellipsis) naming the kind and id ("Block b3"); fields as `.fe-props` rows; multi-select shows "N selected" and only shared fields; nothing selected shows the empty state (section 8). A selection never opens a closed flyout.
- Symbols (Block, Interface): category headers as the schematic palette (`.fe-cat-head`, with count), tiles 3 columns at default width, tile shows the symbol at schematic line weight and name below (0.6 rem mono). Click arms placement; armed tile pressed.
- Tables (FSM): transition table, then output table; table text 0.72 rem, header row `label-mono`, mono cells, 1 px `--role-rule` rules, sticky header, horizontal scroll inside the pane; selected arc or state row highlighted with a `--role-accent` left bar (not fill alone, so it works in high contrast).
- Interfaces (Interface): list of interface types, one row each: name, direction chip, signal count; presets under a "Presets" header.
- View (Interface): the View level segmented control also lives here when the toolbar is collapsed.
- Export: as the schematic (targets, file name); Warnings: list, each row an icon (triangle), text and a "Select" link to the item.
- Flyout head: Keep open, Dock, Close, as now.

## 6. Status line

One row 24 px, mono 0.7 rem, `--role-muted`, top hairline. Left: message (`role=status`, polite), truncates with ellipsis. Right cells, order: tool cell, Grid, zoom. Tool cells: Block and Interface "Blocks N", FSM "States N". Separators: 12 px gap, no glyphs. Error: message turns `--role-ink`, 700 weight, and is prefixed with a warning icon so it does not rely on colour. Messages clear after 6 s except errors, which stay until the next action. Zoom cell clicking resets to Fit.

## 7. Typography scale

UI font and mono are the schematic's (`--ui-font`, `--ui-font-mono`); no new families. Drawing text (block names, state names, edge labels) is STIX Two Text, as figures.

| Use | Size | Weight | Family |
|---|---|---|---|
| Toolbar text, buttons | 0.75 rem | 500 | UI |
| Pane title | 0.72 rem | 600, small caps | mono |
| Pane body, fields | 0.72 rem | 400 | UI |
| Pane hint, meta | 0.7 rem | 400, `--role-muted` | UI |
| Status | 0.7 rem | 400 | mono |
| Keys dialog keys, port names | 0.8 rem | 500 | mono |
| Keys dialog text | 0.85 rem | 400 | UI |
| Drawing label | 12 px at 100% zoom (scales with zoom) | 400 | STIX Two Text |

Minimum text size anywhere: 0.65 rem (10.4 px) and only for tile captions; nothing else under 0.7 rem. In narrow, body fields rise to 0.85 rem.
Drawing label vs line weight: block and state names at 12 px with the schematic module line weight (`theme.json line.width_module`); port names 10 px mono; edge labels 11 px. Open question Q2 if Blake wants larger.

## 8. Empty states

Centered in the viewport, `--role-muted`, no illustration: a title (0.9 rem, 600), one hint line (0.75 rem), and key hints in `kbd` chips. Gone at the first item. Per tool:
- Block: "Empty diagram" / "Choose a symbol in the Symbols pane, then click the canvas." Chips: B, C (tool keys, see Q3).
- Interface: "Empty interface diagram" / same hint.
- FSM: "Empty state machine" / "Choose State, then click the canvas to add one."
Pane empties: Selection "Nothing selected. Select a block or an edge to edit its labels." (existing, reworded per tool); Warnings "No warnings"; Tables "Add a state to see the table".

## 9. Viewport interaction styling (roles)

- Hover: stroke `--role-accent`. Selected: stroke `--role-accent`, plus 6 px square handles (`--role-background` fill, `--role-accent` stroke). Handle hit area 16 px, 24 px at narrow.
- Ports: 3 px dot `--role-ink`; hovered port 5 px `--role-accent`; a port being joined shows a 1 px `--role-accent` ring; unjoined port in a warning shows a `--role-accent` dashed ring.
- Rubber band: 1 px dashed `--role-accent`, fill `--role-accent` at 10 percent.
- Error: `--role-ink` bold in text plus icon; no red role exists, so shape and weight carry it.
- Grid dots: `--role-rule`, visible at zoom above 50 percent.
- Cursor: crosshair for place and connect tools, grab for pan.
- Line weight and ports identical to the schematic (module-grid pins, `line.width_module`).

## 10. Narrow layouts

- <600: no rail. Panes list in the "More" sheet (a full-width bottom sheet, 60 percent height, scrim `--role-ink` at 30 percent, Escape and swipe down close). Viewport takes the full width; status line shows message only plus zoom.
- 600 to 900 (compact): rail on, flyout overlays, width 11 rem, Keep open disabled.
- 900 to 1024 (medium): flyout overlays at saved width; Keep open disabled.
- 1024 and up: Keep open pushes the canvas; flyout max 480 px.
- Touch targets 44 px at narrow for toolbar, rail, sheet rows.

## 11. Focus rings and keyboard

- Focus ring: 2 px `--role-accent` solid, 2 px offset, on every focusable element (`.fe :focus-visible`); canvas uses offset -2 px; rail uses offset -2 px so it does not clip. Never `outline:none` without a replacement.
- Ring contrast: `--role-accent` against `--role-background` must meet 3:1 in light and dark; test the pair (a test, not a screenshot).
- Text pairs: `--role-ink`, `--role-muted` on `--role-background` meet 4.5:1 (muted at 0.7 rem included); test both modes.
- Tab order: toolbar, rail, flyout, canvas, status. Arrows move within rail and within a toolbar group (roving tabindex). Escape order: popover, flyout (focus returns to the rail button), tool back to Select. Ctrl+B toggles the side pane; `?` opens Keys.
- Canvas: `role=application`, arrow keys nudge by one grid step (Shift: ten), Tab does not leave the canvas items one by one; "Select next" is `N`/`Shift+N` (Q3).
- No motion beyond 120 ms opacity and slide; none under `prefers-reduced-motion`.

## 12. Strings (all unapproved)

Pane titles: Symbols, Tables, Interfaces, View. Toolbar groups: Tool, Place, Edit, Clipboard, View, View level, Help, File. Buttons: Duplicate, Keys, Tour, More. Empty: "Empty diagram", "Empty interface diagram", "Empty state machine", "Choose a symbol in the Symbols pane, then click the canvas.", "Choose State, then click the canvas to add one.", "No warnings", "Add a state to see the table". Status: "Blocks N", "States N", "N selected". Others from plan section 11 stand.

## 13. Open questions (need the Steward's ruling)

- Q1 Is "Place" a toolbar group (shortcut for recent shapes) or only the Symbols pane? Spec assumes group on Block and Interface.
- Q2 Drawing label size (12 px at 100 percent) and port-name size (10 px): larger for projected lectures?
- Q3 Single-key tool shortcuts (Select, Port, Connect, State, Arc) and "N" next-select: what the schematic uses must be mirrored; this spec did not read its key table.
- Q4 No error colour role exists; error relies on weight and icon. Is a role to be added to `themes/`?
- Q5 Segmented "View level" in toolbar and in the View pane both: keep one only?
- Q6 "Scale all" moved into the Selection pane: confirm.
