# Editor shell

The page every editor tool wears: toolbar, rail, flyout, resizer, viewport, status bar, Keys panel. Moved here from the Schematic Editor (SHELL1.1 to 1.3).

- Use: `createShell(root, { label, groups, panes, sections, status }, env)` from `index.js`; `createEditor` calls it. A pane, toolbar group or status cell is one data entry; the shell does not change for a new one.
- Look: `tools/schematic-editor/editor.css` (the `.fe-*` chrome) then `tools/shared/editor-shell.css`. Roles only (`--role-*`, `--fig-*`); no literal colour. Lint: `tools/shared/test/shell-polish.test.js`.
- Form tools (no drawing): `formSpec(...)` from `form.js` gives Undo, Redo, Export, Keys, Inputs and Results panes, and `viewport: "custom"` (tool DOM, no zoom cell). Demo: `tools/shared/test/form-config.js`.
- Embed: `createShell(..., { embed })` cuts links out of the page.
- Width class: `fitFor(width)` in `rail.js` sets `data-fit` on `.fe` (narrow under 600, compact under 900, medium under 1024, wide).
- Files: `index.js`, `toolbar.js`, `panes.js`, `status.js`, `keys-panel.js`, `skeleton.js`, `html.js`, `rail.js`, `form.js`, `keychips.js`, `export-*.js`, `slide-frame.js`.
- Tests: `quarto run tools/shared/test/run.js` (`editor-shell`, `shell-form`, `shell-parity`, `shell-polish`).
