# SHELL2.10 UX: Engineering Requirement tool on the shared shell (D4)

Branch `shell2-ux`. Tier B, built with `formSpec` (`tools/shared/src/editor/shell/form.js`).
Colours: theme roles only, same roles in light and dark. No new chrome CSS; `.rq-*` styles pane and work-area content only.
No screenshots used; not browser-checked.

## 1. Layout

| Part | Content |
|---|---|
| Toolbar | Edit: Undo, Redo. File (end): Open, Export. Help (end): Keys |
| Inputs pane | Document title; Customer requirements (help, field, Add/Save, Cancel); list of customers with Edit, Delete |
| Work area | Engineering requirement builder, checker, flags, More; then grouped list with copy buttons |
| Results pane | Warnings; then one row per requirement that needs a fix: ID, "Fix: ..." |
| Status line | Messages; requirement count |

- Checker stays in the work area, under the sentence. The rail shows one pane at a time and overlays when narrow; a checker in a pane would vanish while typing.
- `.rq-bar` header goes: title to Inputs, Undo/Redo/Save/Load to toolbar.
- Work area: one scroll, max 64rem, 16px padding, `--role-background`. No zoom cell.
- Group headings in the list keep the customer's text; their Edit/Delete buttons move to the pane.

## 2. Behaviour

- First visit (empty document): Inputs pane open where the flyout pushes (1024 and up); closed below. Afterwards the saved rail state wins.
- Narrow and compact: builder first; panes are overlays; Escape closes and returns focus to the rail button.
- "For customer requirement" stays in the builder. Adding a customer selects it (as now).
- Customer Edit: fills the pane field, focus on it.
- Results row is a button: loads that requirement into the builder, focuses the sentence, closes an overlay pane. No rows: show `S.summaryOk`.
- Open: the existing JSON file picker. Failed load: status line, error; document unchanged.
- Storage failure: warning line at top of Results (`setWarnings`) and status line.
- Ctrl+Z, Ctrl+Y inside a text field stay native text undo; elsewhere, document undo. Toolbar buttons disabled when empty.
- Ctrl+Enter opens Export, also from a text field.

## 3. Export window

- One target, Data. Items, all ticked: Markdown (`requirements.md`), LaTeX (`requirements.tex`), JSON (`requirements.json`).
- No Figures tab, no SVG or PNG. `targetList` always adds Figures today: kit needs a way to leave it out.
- Empty document: items disabled, reason `S.empty`.
- List copy button and TeX/MD switch stay.

## 4. Embed and host

- Embedded: same chrome, no hand-off links (there are none), storage under `embed/`, toolbar stays.
- `panes` exposed by `mount()` for 2.14. Host rail takes Inputs and Results; no second rail.

## 5. Kit changes needed (builder)

- `formSpec`: optional extra File button (Open).
- `targetList`: Data only.
- Rail icons for Inputs and Results (today they fall back to the figure icon).

## 6. Strings

Pane titles "Inputs", "Results" from the kit. New and unapproved: "Open"; status "{n} requirements"; export item names. Others reuse `S`.
`S.undo`, `S.redo`, `S.saveFile`, `S.loadFile` become unused.

## 7. Checklist

- [ ] `createShell` with `formSpec`; `viewport: "custom"`; no old header
- [ ] Toolbar Undo, Redo, Open, Export, Keys wired; disabled states
- [ ] Inputs pane: title, customers add, edit, delete
- [ ] Checker and builder in work area; typing never loses focus
- [ ] Results rows open the requirement
- [ ] Export window: Data only, three files
- [ ] Copy buttons and TeX/MD unchanged
- [ ] Keys panel rows; Ctrl+Enter, Ctrl+B, ?
- [ ] Narrow: 44px targets, overlay closes, no horizontal page scroll (list scrolls itself)
- [ ] Embed assertion; requirements and shared suites pass
- [ ] Roles only; light and dark
