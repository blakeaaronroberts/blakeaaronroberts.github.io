---
id: skills/editor-core
kind: skill
owner: builder-editor
covers:
  - tools/shared/src/editor
needs: [skills/checks]
verified: c7164f0
---

# Editor core

**What it is.** The shared parts of every drawing editor, in `tools/shared/src/editor/` (EC1). The Schematic Editor, Block Diagram, FSM Editor and Interface Definition are configs of it. It imports nothing outside `tools/shared/`.

**Architecture.** `editor.js` `createEditor(root, config, {storage, initial, actions, className})` returns `load, save, undo, redo, on, off, destroy, command, commands, panes` (interface 1). Modules: `typeset.js` (TeX to SVG paths, queue), `xml.js`, `camera.js`, `selection.js` (`defineSelection(kinds)`), `gesture.js` (one undo step per drag), `hit.js` (providers, ranked), `pane.js`, `keys.js`, `store.js` (autosave, 800 ms), `exports.js`, `router.js`.

**Rules and gotchas.**
- The tool supplies the config: `format`, `kinds`, `modes`, `buttons`, `draw`, `pane`, `onField`, `exports`, `strings`. Every on-screen word is the tool's.
- A gesture pushes history once, only if the document changed; cancel restores the base.
- Exports wait for the typeset queue and refuse while a label is untypeset.
- Tools import it only through their own `src/index.js`.
- Test tool: `tools/shared/test/editor-config.js`.

**Tests.** `quarto run tools/shared/test/run.js`
