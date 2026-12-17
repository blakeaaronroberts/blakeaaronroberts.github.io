# ui-select

Shared select, no native `<select>`. `createUiSelect(doc, {options, value, label, role, field})` or `uiSelectHtml()` + `hydrateSelects(root)`.
Root has `.value` and fires a bubbling `change`. Keyboard: arrows, Home/End, Enter/Space, Escape, letters. Theme roles only.
Test: `quarto run tools/shared/test/run.js`.
