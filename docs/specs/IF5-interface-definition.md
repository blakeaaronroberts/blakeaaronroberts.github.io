# IF5: Interface Definition UX spec

Status: draft for Steward ruling. Branch `ifspec`. Source: Blake, UPDATES_FROM_BLAKE.md, ER9 "Interface Def": "this tool looks bad. It needs another full revision to align it with ERs." Design language target: `tools/requirements` (Engineering Requirement tool). No code in this spec.

Scope: layout, panes, fields, header and buttons, checker, strings (placeholders only), build steps, reuse list. Themes: role tokens only (`--role-*`, `--ui-*`) from `themes/`; no literal colours; works light and dark.

## 1. Current state (what is wrong)

- Inputs pane holds only the three "Add" buttons. ERs removed its Inputs pane (`spec.panes.filter(title !== "Inputs")`). IF keeps it.
- Each card is a long vertical stack: name, status chip, ends, type and ERs row, ER links, outside labels, properties head, property rows, action row, flags. No hierarchy between parts.
- Property row has 3 fieldsets and 4 inputs with `if-prop` padding; "why" and "how" read as forms inside a form.
- Card heading mixes id, name and chip; ERs uses one plain title and a count cell.
- Checker rows are the 7 IF row ids (ends, type, ers, value, why, how, arrow) with explain text; ERs checker is the same shared component, so the shape already matches. Flags are repeated on the card AND in Results; ERs shows flags only in Results.
- Free-typed ER ids and block ids; ERs gives an autocomplete list from the other tool. IF does this too, but in a hidden `datalist` with no visible label.
- Strings and CSS: `interface-definition.css` duplicates ERs rules with `if-` prefix and a few own rules (`ER9` comments). Target: one shared look, no drift.

## 2. Layout (target)

Shell: `formSpec` with the same panes as ERs, minus Inputs. Same header as ERs.

| Region | Content |
|---|---|
| Header (shell, top) | Title "Interface Definition". Count cell "{n} interfaces". Undo, Redo, Open, Export, Help. Same order and icons as ERs. |
| Main column (centred, max 45rem, floating) | (1) Add bar. (2) Interface builder card (the "Engineering requirement" card in ERs). (3) List of interfaces, grouped by ends (see 3.4). |
| Results pane (right, opens on first visit) | Checker (shared component), Flags, To fix. Same as ERs. |
| Status line | Shared status, as ERs. |

Narrow width: single column; Results moves to its pane; 44 px touch targets (as `requirements.css`).

### 2.1 Add bar (replaces Inputs pane)

- Floating row, raised, radius 12. Heading "Add interface" (small caps, muted; not a button). Three buttons below, each a choice: "From outside", "To outside", "Between blocks". Same pattern as ERs Insert bar (`rq-insert`): heading on own line, buttons below.
- One-line help (muted, `ui-note`) under the heading.

### 2.2 Builder card

Builder = one interface being built or edited. Creates in place, like ERs `draft`. One Save/Add button; Cancel appears only while editing.

Order inside the card, top to bottom:
1. Title row: `Interface` heading + id + computed name; no status chip here (the checker owns status).
2. Ends: "From" field, arrow (chevron, muted), "To" field. Floating-label fields, 52 px high (ER9 rule). Outside labels appear inline in the same row only when the end is "Outside".
3. Type field (single select, floating label). Choosing a type fills its common properties (as today).
4. Engineering requirements field: free text, comma list, visible suggestions (muted list of ER ids and statements, as the ER `datalist`). Resolved ER ids show as links below the field (existing `er-link` pattern).
5. Properties (sub-section, "Properties {n}"). Each property is a filled row (surface step, radius 8). See 3.3.
6. Actions row: "Add property", "Fill common properties", "Remove interface" (quiet). Add/Save primary button is the card footer, as ERs.

Confirmed rule: edit happens in the builder, never on the card. Clicking Edit on a list row loads the builder (ERs `editRequirement`). The card-per-interface editing in the current view goes away.

### 2.3 Property row

- Line 1: Name (text, with suggestions from the type), Value (text), Unit (select). Remove (quiet) at row end.
- Line 2 (disclosure "Why and how", closed by default, open if filled, like ERs `rq-more`): Why kind (select: none, ER, block, components), Why reference (text), Why text (text); How checkboxes (calculation, simulation, datasheet), How text.
- Unit select and Value stay in one line; wrap, never collide (ER9 rule: controls wrap, not overlap).
- Legends are small caps muted labels, not bordered fieldsets.

### 2.4 List

- Groups by ends (From -> To pair) or "Ungrouped", like ERs groups by customer requirement. Header: muted small-caps group name.
- Row (filled, radius 8): id (mono, bold), a one-line summary "From X to Y, type T, N properties", checker mark and word, meta line (ER ids), Edit and Delete buttons with `aria-label` "Edit IF-n", "Delete IF-n".
- Empty list: `empty` string (muted).

## 3. Fields, rows and content

### 3.1 Fields

- All text and select fields: floating label, borderless, sunken fill, radius 8, height 52 px. Focus: raised fill plus focus outline (`--role-focus`). Invalid: bottom bar in `--role-problem` plus the word (never colour alone).
- Placeholder text muted. No field has a visible border.

### 3.2 Ends

- "From" and "To": select with options Unset, Outside, System, then each block `id: name` from the Block Diagram (when present). Empty list shows "No blocks yet" as disabled option.
- Keep the same option values as today (`OUTSIDE`, `SYSTEM`, block ids).

### 3.3 Checker rows

Use shared checker (`tools/shared/src/editor/checker.js`). Row ids unchanged: ends, type, ers, value, why, how, arrow. Each row: label, state word and mark, one-line explain, example (weak/strong) when given. States: problem, ok, fix, hint, ask (same words as ERs: "no problem found", "problem found", "fix", "check", "ask yourself"). Empty model: all rows "problem".

Flags: one list, in Results only. Each flag names the interface id and jumps to its builder (To fix). Do not repeat flags on the card or the list.

### 3.4 Card status

Status is the row state of the list entry: one mark and one word ("no problem found" or "N to fix"). No separate chip.

## 4. Header versus buttons

- Header (shell): document actions only: Undo, Redo, Open, Export, Help. Same as ERs.
- Add bar: creation actions (three buttons).
- Builder footer: Add or Save (primary); Cancel (only while editing).
- List row: Edit, Delete (default, not primary).
- No action row inside a property beyond Remove.
- Primary = one per region. Destructive = quiet, text "Remove", never red fill.

## 5. Checker presentation

- Results pane, top: "Checker" heading (`checkerHead`), then rows (see 3.3).
- Below: "Flags" (`flagsHead`), one item per flag, each with interface id and jump. Empty: "No flags."
- Below: "To fix" (`fixHead`), one item per interface with flags. Empty: "Nothing to fix."
- Checker is live from the builder draft, as ERs. Results opens on first visit.

## 6. Strings needed (placeholders; NOT approved)

Use `STRINGS.*`. Keep keys existing where they exist. Final text is Blake's call (no string approvals, `strings.md` edit via `updatestrings`).

| Key | Placeholder |
|---|---|
| `title` | Interface Definition |
| `count` / `countOne` | {n} interfaces / 1 interface |
| `addHead` | Add interface |
| `addHelp` | Start from an engineering requirement or a block. |
| `addFromOutside` / `addToOutside` / `addBetween` | From outside / To outside / Between blocks |
| `builderHead` | Interface |
| `endsFrom` / `endsTo` | From / To |
| `endUnset` / `endOutside` / `endSystem` | Unset / Outside / System |
| `outsideLabel` | Outside label |
| `typeLabel` | Type |
| `typePick` | Choose a type |
| `ersLabel` | Engineering requirements |
| `ersHelp` | Comma-separated ER ids |
| `propsHead` | Properties {n} |
| `propName` / `propValue` / `propUnit` / `unitNone` | Name / Value / Unit / No unit |
| `whyHowToggle` | Why and how |
| `whyKind` / `whyRef` / `whyText` | Why / Reference / Why it holds |
| `whyNone` / `whyEr` / `whyBlock` / `whyComponents` | None / Requirement / Block / Components |
| `howHead` / `howCalc` / `howSim` / `howDatasheet` / `howText` | How checked / Calculation / Simulation / Datasheet / How |
| `addProperty` / `fillCommon` / `removeProperty` | Add property / Fill common properties / Remove |
| `add` / `save` / `cancel` / `edit` / `del` | Add / Save / Cancel / Edit / Delete |
| `listHead` | Interfaces |
| `ungrouped` | Ungrouped |
| `empty` | No interfaces yet. |
| `summaryOk` / `summaryFix` | no problem found / to fix |
| `checkerHead` / `flagsHead` / `fixHead` | Checker / Flags / To fix |
| `noFlags` / `nothingToFix` | No flags. / Nothing to fix. |
| `openRequirement` | Open {id} |
| `legacyHead` / `legacyHelp` | Old arrow properties / Two copies differ; choose one. |

Rule: no "simply", "just", "easy" (STYLE §2). Keep "interface", "property" consistent with the existing glossary.

## 7. Build checklist (builder-editor)

1. Read this spec, `docs/cards/skills/interface-definition/editor.md`, `tools/requirements/src/view.js`, `tools/requirements/src/requirements.css`, `tools/interface-definition/src/view.js`, `tools/interface-definition/src/interface-definition.css`, `tools/interface-definition/strings.md`.
2. Branch: work on a worktree for the batch's own branch. Do not merge or push.
3. Strings: add the keys in section 6 to `tools/interface-definition/strings.md` as placeholders only. Do not change `strings.js` values; `updatestrings` applies Blake's edits.
4. Shell: drop the Inputs pane from `formSpec`; keep Results and the header as ERs. Set Results to open on first visit.
5. Add bar: build the "Add interface" bar as in ERs `rq-insert`; three buttons call `session.addInterface` with from/to presets as today.
6. Builder card: build the single builder (section 2.2). Reuse the ERs draft pattern (`draft`, `commit`, `editRequirement`, `blankDraft`). Remove per-card editing.
7. Ends: replace card ends with builder fields; keep option values and `endOptions`.
8. Properties: build the property row (2.3). Keep `propertyRow` logic (`setWhy`, `setHow`) and session calls. Put Why and How in a disclosure, as ERs `more`.
9. Suggestions: keep type-based suggestions as a visible list under the Name field; keep ER/block suggestions under the ER field.
10. List: build the grouped list (2.4) with ERs group and row classes. Keep `Edit` and `Delete` with aria labels.
11. Checker: keep `interfaceRows` and the shared `createChecker`. Move flags out of cards into Results only.
12. Status: replace the card chip with the list row mark and word.
13. CSS: rewrite `interface-definition.css` to use the ERs classes' look (`requirements.css`), `if-` prefix only where a name is not shared. Use role tokens only. No literal colours. Check dark mode by token, not by screenshot.
14. Narrow layout: apply the 44 px rule and one-column rule from ERs.
15. Keyboard: keep Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, `?` help, Ctrl+Enter export. Keep `#<interface id>` hash focus (BUG18).
16. Tests: update `tools/interface-definition/test/` for the new structure (builder, list, checker, Results). Run `quarto run tools/interface-definition/test/run.js`.
17. Render once after all edits (per CLAUDE.md cadence). No screenshots without Blake's approval.
18. Update the README stub only (what, run, inputs, outputs). Leave docs/ to Scribe.
19. Commit on the batch branch. Do not merge, do not push. Report to Steward.

## 8. Reuse from ERs (do not rebuild)

- Shell and header: `formSpec`, `createShell`, `normalizeRail`, Undo/Redo/Open/Export/Help commands and keys.
- Checker: `createChecker` from `tools/shared/src/editor/checker.js`; row shape and state words.
- Float fields: `floatField` from `tools/shared/src/editor/float-field.js`, 52 px height.
- Insert bar pattern: `rq-insert` (heading then buttons).
- Builder/draft/list pattern: `blankDraft`, `commit`, `editRequirement`, grouped list, row layout `rq-er`.
- Export window: `createExportWindow` (already shared).
- Look: `requirements.css` (card, field, chip, row, narrow rules, reduced motion).
- Ids and hash focus: `focusTarget`, `targetId` from `tools/shared/src/design/nav.js`.

## 9. Open questions for the Steward

- Block Diagram ends list when no blocks: disable or hide? (Proposed: disable with "No blocks yet".)
- Property Why/How disclosure: default closed (proposed) or open when any Why/How is filled? (ERs opens when filled.)
- Keep the Between-blocks interface type, or fold into From/To choice? (Proposed: keep, as today.)
