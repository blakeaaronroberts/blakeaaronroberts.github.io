# BUG10: Function Lab wiring and Workbench leftovers

Status: approved 2026-12-14. Role: builder-editor. Follows BUG4 and BUG5.

## Decisions (Blake, 2026-12-14)
- Function Lab replaces the Truth Table, Circuit Analyzer and K-map navbar links; old URLs stay.
- Circuits saved in the old analog Workbench (figure-editor/analog/ storage) are imported into the one Workbench.

## Work
1. Function Lab in the Workbench: figure-editor `modules.js` MODULES, `tabs.js` SECTIONS and toolbar lists, `menus.js` LAYOUT_PAIRS (truth, kmap). Keep every sub-module mountable alone.
2. Navbar, tools list, embed list and an "Open in Workbench" button for Function Lab.
3. Import old analog-Workbench saves without overwriting current work.
4. The Workbench Truth Table pane has Timing Diagram controls appended below it; make it match the standalone tool.
5. Browser scenarios still use `?domain` / `?mode`; update them.
