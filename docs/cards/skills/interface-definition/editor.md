---
id: skills/interface-definition/editor
kind: skill
owner: builder-editor
covers:
  - tools/interface-definition
needs: [skills/checks]
verified: 229276cf
---

# Interface Definition

**What it is.** A form tool: one card per interface (ends, type, engineering requirement ids), each with properties (value, why, how). Linked by id to the Engineering Requirements and the Block Diagram; the link is severable (embed).

**Architecture.** `src/state.js` session (Undo, autosave, legacy move), `src/view.js` form page on `formSpec` (shared editor shell), `src/index.js` tool interface 1 (`meta.id` `interface-definition`, own format `design-interfaces/0.1`, `reads`/`writes` empty), `src/exports.js` and `src/export-provider.js` (Export window: Data target, `interfaces.json` and `interfaces.md`), `src/types.js` interface types as data. Rules live in `tools/shared/src/design/` (`interface.js`). `checks.js`, `fill.js` checker rows and type presets. Page: `index.qmd`; storage `interface-definition/interfaces`, `embed/interface-definition/` in an embed; Workbench tab uses `MODULE_STORAGE.interface` = `interface-definition/`.

**Rules and gotchas.**
- Interface types, codes, common/possible properties and presets are data in `src/types.js`; codes smech, dmech, sw, data await Blake's confirmation.
- A first type fills that type's common properties. A text edit does not redraw the cards.
- Flags (`interfaceFlags`) show on the card and in Results; trace flags only.
- Old Block Diagram arrow props move over once; two differing copies ask which.
- Export window is the shared `createExportWindow` (skills/workbench/export-window); Ctrl+Enter opens it. Empty document disables both items.
- Old block-editor scenarios are gone; browser scenarios `ifshell` and the Export part of `exportwin` read the form DOM.

**Tests.** `quarto run tools/interface-definition/test/run.js` (`export.test.js` for the export).
