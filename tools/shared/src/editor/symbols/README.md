# tools/shared/src/editor/symbols

The symbol system every editor draws with: pack loading, the built-in block shapes, grid geometry, upright text, the derived buffer, and drawing. No DOM; import and call.

Parent: [editor](../README.md). The pack itself (data) stays in `tools/schematic-editor/symbol-pack/` (a pinned copy of circuit-model's pack). `tools/schematic-editor/src/{pack,block,geometry,upright,buffer}.js` re-export this folder.

## Files

| File | Exports | Job |
|---|---|---|
| `pack.js` | `loadPack(read)`, `parsePrivateTheme`, `symbolParts`, `unmirrorText`, `readPackOption`, `LEVELS` | Load the pack through a reader (fetch in the browser, file read in tests); the only source of element drawings, pin data, roles and sizes |
| `block.js` | `BLOCK`, `SHAPES` (`rect`, `chevron`, `triangle`, `circle`, `diamond`), `BLOCK_SIDES`, `normalizeBlock`, `canonicalParams`, `minSize`, `formatPins`, `parsePins`, `leadEnd`, `blockGeometry`, `geometryOf`, `blockDef`, `handlesOf`, `outlinePath`, `blockNodes` | The built-in labelled block that is not in the pack |
| `geometry.js` | `STEPS_PER_MODULE` 2, `MODULE_CM` 0.5, `toSvg`, `fromSvg`, `DIRECTIONS`, `orient`, `place`, `pinOf`, `svgTransform`, `boxOf`, `elementBox`, `elementSvgBox`, `fmt` | Grid and orientation maths; the constants are checked against the pack's `theme.json` at load |
| `upright.js` | `uprightSymbol(root, rotation, mirror)` | Keep text upright when a symbol is rotated or mirrored |
| `buffer.js` | `BUFFER`, `BUFFER_LABEL`, `deriveBuffer(not)`, `addBuffer(...)` | The buffer symbol derived from the NOT symbol |
| `draw.js` | `symbolNodes(pack, instance, ink)`, `lineWidth(theme)`, `standaloneSymbol`, `withLeadColours`, `withBodyColour`, `hex`, `sameColour` | Drawing |

## Interface

```js
const pack = await loadPack(read);                      // read(path) -> text or bytes
const nodes = symbolNodes(pack, { type, params, body, leads }, ink);   // nodes of one instance in its own frame
```

- `instance` is `{ type, params?, body?, leads? }`. `symbolNodes` returns the nodes in the symbol's own frame (modules, y down).
- `lineWidth(theme)` is the one line width, in modules.
- Pages pass the pack path; they do not hold drawing constants (`checkTheme` refuses a pack that lacks them).

```mermaid
flowchart LR
  PACK[("symbol-pack/ (pinned)")] --> LP["pack.js loadPack"]
  LP --> DR["draw.js symbolNodes"]
  BL["block.js blockNodes"] --> DR
  GE["geometry.js"] --> DR
  UP["upright.js"] --> DR
  BU["buffer.js deriveBuffer"] --> LP
  DR --> CANVAS["editor canvas and SVG export"]
```

## Tests

`quarto run tools/schematic-editor/test/run.js`: `symbols-draw.test.js`, `block.test.js`, `packsync.test.js`.

## How to extend

A new symbol is a pack change (circuit-model, then re-pinned by `tools/schematic-editor/scripts/copy-symbol-pack.js`), not a code change here. A new block shape goes in `block.js` `SHAPES` with its outline in `outlinePath`.
