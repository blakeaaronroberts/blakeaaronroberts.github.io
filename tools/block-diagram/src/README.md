# Block Diagram: `src/`

ES modules. Everything except `index.js` `mount` and `links.js` (storage) is DOM-free. Parent: [../README.md](../README.md).

| File | Role | Main exports |
|---|---|---|
| `index.js` | `meta`, `mount` (wraps `createEditor` with the `block-diagram` format), re-exports | `meta`, `readPack`, `mount`, and `doc.js`, `views.js`, `draw.js`, `config.js` items |
| `config.js` | The editor core's config: catalog of placeable shapes, kinds `block` and `edge`, buttons, handles, panes, exports | `createConfig(pack, { interfaces, workbench })`, `config`, `CATALOG`, `BLOCK_MARGIN = 4`, `EDGE_PICK = 5`, `HANDLES`, `STRINGS`, `PLACE_NAMES`, `SIZE_NAMES`, `SHAPE_NAMES` |
| `doc.js` | The document and every edit. Returns new documents. | `FORMAT`, `OLD_FORMATS`, `newDoc`, `addBlock`, `moveBlock`, `resizeBlock`, `scaleAll`, `setBlockField`, `addPort`, `removePort`, `removeBlock`, `portPoint`, `gridMarks`, `addEdge`, `setEdge`, `setEdgeLabel`, `setEdgeProps`, `setEdgeInterface`, `applyLinks`, `removeEdge`, `edgePath`, `pointAlong`, `nearestT`, `fillFields`, `copyBlocks`, `pasteBlocks`, `serialize`, `parse`, `migrateBlock` |
| `draw.js` | SVG: blocks, edges, labels, selection | `diagramSvg`, `diagramBody`, `typesetNeeded`, `texNeeded`, `labelBox`, `exportFormats`, `outputName`, `plainPack`, `LABEL_PX = 25` |
| `views.js` | Naming rule `from_to_type` and the three views | `VIEWS` (`system`, `architecture`, `block`), `NAMES` (`full`, `abbreviated`), `EXTERNAL`, `SYSTEM_ID`, `parseName`, `typeOf`, `fullName`, `syncNames`, `project`, `part` |
| `links.js` | Reads and writes the Interface Definition tool's autosave | `INTERFACES_KEY = "interface-definition/interfaces"`, `interfacesKeyFor`, `storageInterfaces`, `memoryInterfaces` |
| `starter.js` | The starter example an empty diagram offers | `starter(doc)` |
| `strings.js` | Every on-screen string; `strings.md` at the tool root is the editable copy | `STRINGS`, `PLACE_NAMES`, `SIZE_NAMES`, `SHAPE_NAMES`, `STARTER`, `fill` |
| `block-diagram.css` | Theme roles only | |

```mermaid
flowchart LR
  CFG["config.js"] --> DOC["doc.js"]
  CFG --> DRW["draw.js"]
  CFG --> STR["strings.js"]
  DRW --> DOC
  VWS["views.js"] --> DOC
  DOC --> STR
  DOC --> CORE["shared/src/editor<br/>router.js, symbols/block.js"]
  LNK["links.js"] --> DES["shared/src/design/schema.js"]
```

A block is the schematic's built-in block (`symbol: "block"`, `params.shape`, `params.pins`), so it draws and resizes as in
the Schematic Editor. A module is 20 px; the grid is 10 px; `MIN_SIZE = MODULE`.
