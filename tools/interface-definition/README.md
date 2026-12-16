# Interface Definition

A form tool (BUG18b, PLAN1 steps 4-5), laid out like the Engineering Requirement page (`tools/shared/src/editor/shell/form.js`). Page: `tools/interface-definition/`.

- Run: `quarto preview`, open the Interface Definition page. Tests: `quarto run tools/interface-definition/test/run.js`.
- Input and output: its own JSON, `design-interfaces/0.1` (`tools/shared/src/design/`), through `load(text)` and `save()`. No shared format. Autosave `interface-definition/interfaces`.
- One card per interface: ends (`outside`, `system` or a block), type (`src/types.js`), ER ids, then properties. Each property has a Value, why (enforced by an ER, another block, or this block's components) and how (calculation, simulation, datasheet). An interface with fewer than three properties is flagged, on its card and in the Results pane. System interfaces are `outside_to_type` or `from_outside_type` and need an ER.
- Names (`from_to_type`) are derived from the ends, never stored (`interfaceName`). Rules and edits are pure functions in `tools/shared/src/design/interface.js`; `src/state.js` holds the value, Undo and autosave; `src/view.js` the DOM.
- Links: when connected it reads the Requirements and Block Diagram autosaves (never writes them) to offer ids and check them. Embedded alone (`?embed`) it reads nothing of theirs and keeps its own copy under `embed/`.
- Old data: arrow `props` in an older Block Diagram autosave (`interface-definition/source`, `block-diagram/source`) move over once as interfaces. If the two copies differ the page asks which to use.
- `src/views.js` (naming and the system, architecture and block views) stays for the Doc Generator until PLAN1 step 6 moves it.
- Strings: `src/strings.js`; editable copy `strings.md`.
- Opening between Systems tools (BUG18): `tools/shared/src/design/nav.js`. Standalone `../interface-definition/#IF-1`; Workbench `../workbench/?view=<tab>#<id>`. This page and Requirements scroll to and focus the card or row whose `data-id` equals the hash (`focusTarget`). Block Diagram's "Open linked interface" button opens it in a new tab (never when embedded).
