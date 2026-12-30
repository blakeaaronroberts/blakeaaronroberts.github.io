# ui-select

Shared select, no native `<select>`. `createUiSelect(doc, {options, value, label, role, field})` or `uiSelectHtml()` + `hydrateSelects(root)`.
Root has `.value` and fires a bubbling `change`. Keyboard: arrows, Home/End, Enter/Space, Escape, letters. Theme roles only.
A list that a narrow pane would cut off at the side opens in the top layer; it closes when the pane scrolls.
Test: `quarto run tools/shared/test/run.js`.
