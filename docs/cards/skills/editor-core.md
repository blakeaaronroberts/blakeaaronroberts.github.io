---
id: skills/editor-core
kind: skill
owner: builder-editor
covers:
  - tools/shared/src/editor
needs: [skills/checks]
verified: 229276cf
---

# Editor core

**What it is.** The shared parts of every drawing editor, in `tools/shared/src/editor/` (EC1). The Block Diagram and FSM Editor are configs of `createEditor`; the Schematic Editor uses its parts; form tools (Interface Definition, Requirements, Doc Generator, logic tools) use only its shell (`shell/form.js`). It imports nothing outside `tools/shared/`.

**Architecture.** `editor.js` `createEditor(root, config, {storage, initial, actions, className})` returns `load, save, undo, redo, on, off, destroy, command, commands, panes` (interface 1). Modules: `typeset.js` (TeX to SVG paths, queue), `xml.js`, `camera.js`, `selection.js` (`defineSelection(kinds)`), `gesture.js` (one undo step per drag), `hit.js` (providers, ranked), `pane.js`, `keys.js`, `store.js` (autosave, 800 ms), `exports.js`, `router.js`, `drags.js`, `align.js`, `status.js`, `lifetime.js`. Form parts: `float-field.js`, `ui-select.js`, `checker.js`.

**Rules and gotchas.**
- The tool supplies the config: `format`, `kinds`, `modes`, `buttons`, `draw`, `pane`, `onField`, `exports`, `strings`. Every on-screen word is the tool's.
- A gesture pushes history once, only if the document changed; cancel restores the base.
- Exports wait for the typeset queue and refuse while a label is untypeset.
- Tools import it only through their own `src/index.js`.
- Pointer drags route through `drags.js` (`createDrags`: built-in `pan` and `box`); the status line is `status.js` (`createStatus`).
- Listeners a mounted editor puts on window or document go through `lifetime.js`; `destroy()` gives them back.
- Test tool: `tools/shared/test/editor-config.js`.

**Tests.** `quarto run tools/shared/test/run.js`
