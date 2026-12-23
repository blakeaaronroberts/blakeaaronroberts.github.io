# SHELL5: right-docked properties pane in the shared shell (PLAN ONLY)

Role: builder-editor. Status: plan v2 2026-12-23 after critic findings 1-15, no code. Follows SCHLAYOUT (open item) and SHELL1-4.

## Current state (verified)

- One flyout `.fe-left` in `shell/panes.js` `mountPanes`. Whole flyout docks left or right (`rail.float.dock`, `data-dock`); the rail sits opposite it (BUG53).
- Every `createEditor` tool (Schematic, FSM, Block Diagram, Interface Def) already gets a "Selection" pane, `fe-pane fe-selection-pane` with `.fe-props`, built in `tools/shared/src/editor/editor.js:103` and passed as `selectionPane` at :519. It is a `<details>` inside the flyout. Block Diagram tests assert it (`block-diagram/test/config.test.js:184`).
- One-open rule (WBFX2, `adopt`): selection and a tool pane cannot show together. This is the gap.
- Grid is CSS in `tools/schematic-editor/editor.css` ~634-660, one grip `[data-resize="left"]`, one width `float.width`, var `--fe-left-width`.
- `normalizeFloat` returns only `{slide, dock, width}`; `normalizeRail` only `{open, keep, float, dock}`: new keys are dropped today.
- `resizedWidth(start, dx, dock, width)` max is 70% of the editor; clamp floor is `DOCK_MIN_W` 120 (float.js). (`WIDTH_MIN` 160 in README is stale; SHELL5 does not use it.)
- Phone: sheet exists only where `sheet: true`. Generic editor (editor.js:519), Timing, Interface Def and logic chrome pass `sheet: false`. Under 600 px the strip (`strip.js`, UX1g) applies.
- Host (Workbench) builds its own shell with `data-slot` (shell/index.js:48-49, figure-editor/src/index.js:85-90); one flyout shared by all tabs.
- DOCK1 (handoff ~178, 393) removed pin/lock/move and set default-open for the flyout.

## Proposed API

- Spec adds `props?: { title, cls, html, views? }`. `rightHtml(props)` builds `.fe-right` and `.fe-resizer[data-resize="right"]`. `leftHtml` unchanged.
- The Selection pane of generic tools moves from `.fe-left` to `.fe-right`. `editor.js` builds it as `props`; `selectionPane` stays as the same element (alias) so `openSelectionPane()` callers keep working. `.fe-props` markup and class names do not change.
- `mountPanes(ctx)` additions: `paneDescs` also lists the props element (key `selection`, rail button kept, it toggles the right pane); `railToggle/railRecord/adopt/openSelectionPane` handle a pane outside `leftEl` and a `div` pane (`data-open`).
- One-open rule: props is exempt from `adopt`'s close-others. Props and one tool pane may both be open. Props open state is saved separately.
- Persistence (Q1): in the rail state `fe-rail/<format.id>` only (the path editor.js:516-518 uses). `normalizeFloat` adds `props: {open: bool, width?}`; `normalizeRail` passes `float.props` through. Unknown keys still dropped. Old saves load with defaults.
- Resize: `resizedWidth` takes a `side` argument (the grip's own side: right pane grows left). Combined clamp: left flyout + right pane + `MIN_STACK` (240 px) <= editor width; each also <= 70%. Width var `--fe-right-width`.
- Grid table (Q7), columns left to right, `R`=rail, `F`=flyout, `P`=props, `S`=stack, `g`=grip:
  - dock-left, push: R F g S g P. Props always the outermost right column.
  - dock-left, no push (under 900): R S, F and P overlay over S.
  - dock-right, push: S g P g F R. Rail stays on the far right (opposite-dock rule kept); props sits between stack and flyout.
  - dock-right, no push: S R, F and P overlay.
  - Props closed: columns collapse to today's grid, so today's CSS is the closed case.
  - Phone under 600: see below.
- `onRefit(wasPush, push)` signature gains props term: push = left push or props push; one refit per layout change (layout signature already guards).
- Phone (Q2): sheet tools (sheet:true): props is a second tab in the sheet (new tab bar; this is new code, scoped to step 4). Non-sheet tools: the rail/strip button opens props as a bottom overlay (full width, 45% height), closed by Escape or the button. No docking under 600.
- Keys (Q3): Ctrl+B stays left flyout only. Props toggles with `Ctrl+Alt+B` (not bound; Ctrl+Shift+B is the Chromium bookmarks bar, page cannot rely on it) plus a toolbar button. Escape inside props closes it and returns focus to its rail/toolbar button, same as the flyout. First visible control gets focus on keyboard open (`visibleControl`).
- Selection rule (finding 14): selecting does not open props unless it is already open (never moves the drawing). First visit: closed. Test that change of selection updates content without toggling open.
- Workbench (Q9): one props slot in the host shell, shared by all tabs, content swapped on tab change (matches one flyout today). Needs a `data-slot="right"` branch in `shell/index.js` and the host markup in figure-editor.
- Pure state in `float.js`/`rail.js`; DOM in new `shell/props.js`.

## Build steps (each ends: stop and report at 40 turns)

1. Pure state. Owned: `shell/float.js`, `shell/rail.js`, `tools/shared/test/`. Normalizers carry `float.props`; `resizedWidth` side arg; combined clamp; layout-signature term. Tests: old save round trip, new keys round trip, unknown keys dropped, clamp combos, both docks. Stop and report at 40 turns.
2. DOM and state wiring. Owned: `shell/props.js`, `shell/panes.js`, `shell/index.js` (incl. host `slot("right")`), `shell/README.md` stub. `paneDescs`, `railToggle`, `railRecord`, `adopt`, `openSelectionPane`, grip, persist, keys. Tests: `editor-shell`, `shellfix`, `shell-parity` updated; destroy frees listeners; Escape/focus. Stop and report at 40 turns.
3. CSS grid. Owned: `tools/shared/editor-shell.css`, `tools/schematic-editor/editor.css` (move grid to shared), shell-polish lint. Implement the table above. Tests: CSS text tests for each of the four rows, no literal colour. Stop and report at 40 turns.
4. Editor and Schematic adoption. Owned: `tools/shared/src/editor/editor.js` (builds Selection as props), `tools/schematic-editor/src/app.js`, strings, README. Update coupled tests: `shellfix.test.js:68-79`, `editor-shell.test.js:16-35`, `schematic-editor/test/ux2h.test.js`. Render once; ask Blake to look. Stop and report at 40 turns.
5. Generic tool follow-through. Owned: `tools/block-diagram` (css lines 15-16, `config.test.js:184`), `tools/fsm-editor` (`test/rail2.test.js`), Interface Def. Order: FSM, Block Diagram, Interface Def. Tests: each tool's selection pane under `.fe-right`. Stop and report at 40 turns.
6. Phone. Owned: `shell/props.js`, `shell/strip.js`, sheet tab. Tests: sheet tab (sheet:true tools), bottom overlay (sheet:false tools), Escape. Stop and report at 40 turns.
7. Figure Editor/Workbench host, then Timing. Owned: `tools/figure-editor`, `tools/timing`. Tests: host slot right, tab swap keeps one props, Timing `onRefit` with right push (named test, no resize loop). Stop and report at 40 turns each.

Checks card after every step. CI runs `tools/shared/test/run.js`; also run each touched tool's own test file (schematic, fsm, block, figure, timing run separately, not in shared run).

## Adoption order

Schematic (4), FSM, Block Diagram, Interface Def (5), phone (6), Figure Editor, Timing (7). Form tools opt out.

## Risks

- Moving the Selection pane breaks tests/CSS coupled to `.fe-selection-pane` and `fe-props` (list in steps 4-5); keep class names.
- Grid moves from Schematic css to shared css: other tools must not regress.
- Combined clamp and grid table are the design core; step 3 tests each row.
- Saved-layout schema: old saves must load.
- Host slot touches shared shell and Figure Editor in different steps: step 2 adds the slot inert, step 7 fills it.
- Phone tab bar is new code.

## Decisions for Blake (recommended default)

1. Shared right pane, Schematic first? Default: yes.
2. Selection moves into it for all generic tools (editor.js in scope)? Default: yes.
3. Resizable right pane (DOCK1 said no resize, SCHLAYOUT asked for it)? Default: yes, resizable.
4. Default open or closed on first visit (DOCK1: flyout default-open)? Default: closed.
5. Toggle key Ctrl+Alt+B plus toolbar button? Default: yes.
6. Props and a tool pane both open allowed? Default: yes.
7. Under 900 px overlay; under 600 sheet tab or bottom overlay? Default: yes.
8. Workbench: one shared props slot? Default: yes.

## Builder response to critic

- F1 saved shape: fixed (normalizers named, tests). F2 resizedWidth side and combined clamp: fixed. F3 WIDTH_MIN: fixed, DOCK_MIN_W. F4 existing selection pane, editor.js: fixed, in scope pending decision 2. F5 paneDescs/adopt/openSelectionPane: fixed (step 2, props exempt from one-open). F6 phone: fixed, two cases. F7 grid: table added. F8 host: slot in step 2, fill in step 7, one shared slot. F9: keys and Escape specified; strip in step 6. F10: key changed to Ctrl+Alt+B. F11: DOCK1 cited, decisions 3-4. F12: coupled tests listed. F13: steps split 5 to 7. F14: selection rule stated. F15: Timing test named.
- Q1 rail state `fe-rail/<id>`. Q2 bottom overlay. Q3 not reliable, Ctrl+Alt+B. Q4, Q5 to Blake (decisions 3, 4). Q6 yes, in scope, editor.js owned by step 4. Q7 table: props between stack and flyout on dock-right, outermost on dock-left. Q8 both may be open. Q9 shared slot.
- Open caveat: Ctrl+Alt+B untested in browsers (AltGr risk); verify in step 2.
