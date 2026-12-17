# UX specs: ER8, IF5, RAIL1, UXREV2 (2026-12-17)

Drafted by ux-designer, saved by the Steward. Theme roles only (surface, ink, ink-muted, accent, focus, error); light and dark; UX1 language (radius 4/8/12, depth from surface steps, Inter, Plex Mono). Test by DOM and text. New strings unapproved until Blake approves (autonomous mode: best wording taken, Blake edits in strings.md).

## Rulings (Steward, 2026-12-17, autonomous mode: all recommended)
1a "problem found" on empty. 1b auto properties may show "no problem found"; student-checked ones never "ok". 2a shared checker component in tools/shared/src/editor/. 3a frame selector on figure-editor and schematic-editor only. 3b Export stays a text button. 3c FSM keeps tabs. 4a approve shared ui-select; fresh UX review after RAIL1.

## 1. ER8 Requirements results pane
Files: tools/requirements/src/{view,check,rules,model,strings}.js. Standard source: docs/inbox/engineering_requirements.md (ISO/IEC/IEEE 29148:2018).
- Results pane open on load. Three collapsible sections in order: Checker (open by default), Flags, To fix. Header is a button with aria-expanded; Tab reaches sections and rows; Enter/Space toggle.
- Checker lists all nine properties on load and when the statement is empty. Each reads "problem found" until an ER satisfies it (check.js currently returns "ask" when empty: change). Auto property becomes "no problem found" only when its rule passes. Non-auto (necessary, feasible, correct) never "ok".
- Each row: one-line explanation from the standard plus one weak/strong example from rules.js EXAMPLES (expandable):
  necessary: why the ER exists, traces to a customer requirement. appropriate: what the system does, not how. unambiguous: one reading, no vague words. complete: comparisons name a reference, numbers carry units. singular: one requirement, no compound actions. feasible: buildable within course budget and time. verifiable: a number or test proves it. correct: matches its customer requirement. conforming: starts with an agreed opener.
- Flags: rule hits grouped by property; soft hints shown as hints. To fix: hard problems only, plain-words fix, jump to field.
- Tone short, plain, friendly; one icon per property, no emoji, state word always shown. Remove duplicate headings and the empty Inputs gap.
- Tests: nine rows on empty statement; section open on load; one explanation per row.

## 2. IF5 Interface Definition
Files: tools/interface-definition/src/{view,state,strings,types}.js.
- Same results pattern as ER8 via the shared checker. Checker lists every property as problem until complete: ends, type, linked ERs, value, why, how, arrow.
- Cards, one per interface, no borders, surface steps. Same form chrome as ER8 (formSpec, tools/shared/src/editor/shell/form.js). Use ui-label, ui-input, ui-btn (no native selects). Same DOM tests as ER8.

## 3. RAIL1 top rail, all tools and workbench
Files: tools/shared/src/editor/shell/{rail,rail-controls,panes,index,strip}.js; tools/figure-editor/src/index.js:83; tools/fsm-editor/src/{panes,config}.js.
- Left: frame selector then figure title (figure-editor, schematic-editor only). Centre: tool commands, icons only. Right: icon groups Undo, Redo, Open project, Open, New, Save; Export is the one text item.
- Text allowed in the rail: figure title, status, frame selector, Export. Group icons by category with separators, no borders. Open project and Open are separate icons with distinct tooltips.
- Remove the 0x button (figure-editor/src/index.js:83); Number systems stays a tab.
- FSM controls move into the main rail; side selects become rail menus. Keep data-cmd ids. Phone strip (<600 px) keeps Undo, Redo, Open (UX1f).
- One 16-unit icon set (icons.js); aria-label and data-tip on each.
- Tests: rail group DOM order; no "0x" button; text-item count equals the allowed set.

## 4. UXREV2 findings
Native selects remaining: figure-editor function-cases.js:4; schematic-editor app.js :228, :238-242, :251, :1237, :256, :803, :824, :852, :880, :886, :896, :3009-3010, svpanel.js:24-25; shared editor/pane.js:12 choice(); fsm-editor panes.js:24 and config.js :112, :129, :136; block-diagram config.js :158, :178; timing app.js :431-433 (and "✕" glyph), shell.js :112, :130, :131, :162, :237; slides app.js :60, :76, :88-90; specimen/index.qmd (not audited).
Inconsistencies: two vocabularies (form-select/form-label vs ui-*; pick ui-*); button classes (btn btn-sm fe-btn, ui-btn, BUTTON constant); side titles (label-mono vs h3); glyph controls "⋯" and "✕" (use icons); two rail implementations; frames control in two places; hint classes fe-hint, ui-note, td-status.
Checklist: replace selects with shared ui-select or rail menu; one label, button, title and hint style; `grep <select tools/` returns nothing outside the shared component. Model to copy: requirements/src/view.js, interface-definition/src/view.js.
