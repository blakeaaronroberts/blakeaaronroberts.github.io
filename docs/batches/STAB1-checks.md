# STAB1: browser checks for Blake to review

Status: draft 2026-12-29, not approved. No tests written.

- Source: heading in `docs/UPDATES_FROM_BLAKE.md`. "Goal" means the STAB1 goal, not a bug report.
- Covered: yes names the existing scenario. "Part" counts as no. Read from the code; nothing was run.
- Each check runs at 1280 px, light, unless it says otherwise.

## Rails and flyouts

| # | Tool | Check | Source | Covered |
|---|---|---|---|---|
| 1 | Workbench, Schematic | Pane docked left: rail visible on the right | BUG47, BUG53 | No (`wbrail` checks the pane only) |
| 2 | Workbench, Schematic | Pane docked right: rail visible on the left | BUG47, BUG53 | No (same) |
| 3 | Workbench | Selection pane docks right by default | WBFIX2 | No |
| 4 | Workbench | Panes offer left and right only, no top or bottom | BUG47 | No |
| 5 | Workbench | Wrench shows and hides the rail | BUG45 | Yes (`wbrail`) |
| 6 | Workbench | Dock side and open pane survive a reload | BUG47 | Yes (`wbrail`) |
| 7 | Workbench | Rail never covers the module, pane open or closed | BUG45 | Yes (`wbrail`) |
| 8 | Every tool with a rail | Each rail button opens its pane, inside the window, and Close shuts it | Goal | No (part: `wbrail`, Elements only) |
| 9 | State Machine tab | Rail shows and lists the state machine panes | BUG30, RAIL1 | No (part: `fsmshell`, own page) |

## Toolbars and bottom rail

| # | Tool | Check | Source | Covered |
|---|---|---|---|---|
| 10 | Workbench | Bottom rail touches the window bottom, full width; also after resize | WBFIX2 | No |
| 11 | Workbench | Click the project title, type, Enter: renamed, kept after reload | WBFIX2 | No |
| 12 | Every tool with a toolbar | Open, New, Save, Export together on the right | RAIL1 | No |
| 13 | Every tool with a toolbar | Tools centred; only title, status, frame selector and Export show text | RAIL1 | No |
| 14 | Every tool with a toolbar | No controls overlap or leave the window, 1280 and 1024 px | Goal | No (part: `menus` prints it, never fails) |
| 15 | Every tool with a toolbar | Every icon button has a tooltip and a name | BUG46, BUG47 | No (part: `bars`, two buttons) |

## Loading and navigation

| # | Tool | Check | Source | Covered |
|---|---|---|---|---|
| 16 | All 19 tool pages | Loads with no page errors, toolbar under navbar | Goal | No (part: `shell-check`, 8 pages) |
| 17 | Workbench | 10 fresh loads in a row all reach the editor | BUG45 | No (part: `firstrun`, `tti`) |
| 18 | Workbench | Circuits and Systems each show only their own tabs | BUG45 | Yes (`wbswitch`) |
| 19 | Workbench | Every tab opens with only its own panes | BUG45 | No (part: `wbmodules`, Circuits tabs) |
| 20 | Workbench | Tour runs start to end | BUG46 | Yes (`tour`) |
| 21 | All 19 tool pages | Light/dark switch changes toolbar, rail, panes and canvas | BUG29, BUG32 | No (part: `toggle`, Workbench canvas) |

## Tool actions

| # | Tool | Check | Source | Covered |
|---|---|---|---|---|
| 22 | Simulator | Run on an example changes the outputs | BUG31 | No |
| 23 | Timing Diagram | Calculate from schematic fills internal nodes | BUG48 | No (part: `sequentialTiming`, outputs) |
| 24 | Block Diagram | Adding one output makes one, not two | BUG44 | No |
| 25 | Engineering Requirements | Checker open by default | ER8 | No (`wbmodules` expects it closed) |
| 26 | Engineering Requirements | Sentence field accepts typing; text does not overlap | ER9 | No |
| 27 | All tools with Export | Export opens and gives a non-empty file | Goal | No (part: Workbench, Block, FSM, Interface, Slides) |

## Every tool page

| # | Tool | Check | Source | Covered |
|---|---|---|---|---|
| 28 | All 19 tool pages | axe-core: no serious or critical problems, light and dark | STAB1 | No |
| 29 | All 19 tool pages | Matches the picture you approved, light and dark | STAB1 | No |

## Gaps

- Picture-only reports, not opened. One line each from Blake would add a check: BUG46 (loading screen, Start a figure, tab bar button size, bug icon), most of BUG47 and BUG48, BUG49 to BUG52, WBFIX2 images 54 to 59.
- Left out as conflicting: BUG45 asks for floating, resizable panes. Later work (DOCK1) removed them and `wbrail` checks they are gone.
- Phone widths left out: Phone Strip is on hold.
