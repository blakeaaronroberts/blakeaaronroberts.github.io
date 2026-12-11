# Symbols (shared)

What: the symbol system every editor tool draws with: pack loading (`pack.js`), the built-in block shapes (`block.js`: rect, chevron, triangle, circle, diamond), grid geometry (`geometry.js`), upright text (`upright.js`), the derived buffer (`buffer.js`), and drawing (`draw.js`).

Run: no DOM; import and call. Tests: `quarto run tools/schematic-editor/test/run.js` (`symbols-draw.test.js`, `block.test.js`, `packsync.test.js`).

Inputs: `loadPack(read)` with a reader for the pack directory (fetch in the browser, file read in tests). Pages pass the pack path; the pack stays in `tools/schematic-editor/symbol-pack/`.

Outputs: `symbolNodes(pack, instance, ink)` gives the nodes of one instance in its own frame (modules, y down); `instance` is `{type, params?, body?, leads?}`. `lineWidth(theme)` is the one line width (modules). `tools/schematic-editor/src/{pack,block,geometry,upright,buffer}.js` re-export this folder.
