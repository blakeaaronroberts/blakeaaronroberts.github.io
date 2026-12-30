# tools/figure-editor/src

The Workbench host's source: page shell, tab and workbench state, tab modules, the lent parts (slide, ZIP, LaTeX, report, Function Lab, SystemVerilog), and pure helpers. Entry point: `index.js`.

Parent: [tools/figure-editor](../README.md). It imports other tools only through their `src/index.js` (plus a few shared files).

## Module map

```mermaid
flowchart TD
  IDX[index.js mount, shell, parts]
  IDX --> TABS[tabs.js]
  IDX --> DOM[domains.js]
  IDX --> WB[workbench.js]
  IDX --> MOD[modules.js]
  IDX --> MENU[menus.js]
  IDX --> FN[function.js]
  IDX --> SVS[systemverilog.js]
  IDX --> SLIDE[slide.js]
  IDX --> FIG[figures.js]
  IDX --> REP[report.js]
  IDX --> ZIP[zip.js]
  IDX --> LT[latex-table.js]
  IDX --> FSMC[fsmcodec.js]
  IDX --> TOF[tofsm.js]
  WB --> DOM
  WB --> STR[strings.js]
  SLIDE --> FR[frame.js]
  SVS --> CV[codeview.js]
  SVS --> SVM[svmarks.js]
  CV --> SVT[svtokens.js]
  CV --> SVM
  CV --> SVE[svedit.js]
  CV --> SVMA[svmatch.js]
  SVE --> SVT
  FIG --> SLIDE
  FIG --> DOM
  MENU --> DOM
  MENU --> STR
  FN --> FC[function-cases.js]
```

Edges come from the `import` lines of each file. `slide.js`, `figures.js` and `index.js` also import the Schematic Editor and Timing `src/index.js`.

## Files

| File | Exports (main) | Job | DOM |
|---|---|---|---|
| `index.js` | `mount`, `meta`, `parts`, `shell`, `tabsHtml`, `tabKeys`, `SECTIONS`, `figureParts`, `drawPart`, `logicFigures` | Page shell, tab bar keys, phone toolbar, mount of the embedded Schematic Editor, wavedrom load and save | yes |
| `tabs.js` | `SECTIONS`, `TAB_ICONS`, `tabKey`, `stepTab`, `rovingIndex`, `shownPair`, `migrateLayout`, `clampRatio`, `orientationFor`, `dividerKey`, `toolbarShows`, `ratioOf`, `TOOLBAR_VIEWS`, `NEXT_KEY`, `PREVIOUS_KEY`, `SPLIT_KEY`, `PANE_KEY`, `RATIO_MIN` 20, `RATIO_MAX` 80, `SIDE_FROM` 1024, `SINGLE_BELOW` 600 | Modules as tabs, as pure state. Retired tabs (`truth`, `kmap`, `lab`, `machine`) map to `function` or `fsm` | no |
| `domains.js` | `PLACEHOLDERS`, `kindOf`, `legacyDomain`, `storageFor`, `moduleStorage`, `MODULE_STORAGE`, `adoptSystemDiagram`, `adoptAnalogCircuits`, `WORKBENCHES`, `workbenchOf`, `tabsOf`, `workbenchForProject`, `embedUrl`, `embedSnippet`, `nextStep` | One-Workbench data: placeholders, storage prefixes, the two tab sets, the embed address and snippet, next-step prompts | no |
| `workbench.js` | `workbenchSwitch(element, tool, life)`, `visibleTabs` | The Circuits / Systems two-button group at the start of the tab bar | yes |
| `modules.js` | `MODULES`, `loadTab`, `lendToolbar`, `legacy`, `mountDocgen`, `feedSlides`, `slideStorage`, `sourceStorageFor`, `prefixedStorage` | The tools with a tab of their own, loaded with `import()` on the tab's first use and mounted whole with `chrome: true` | yes |
| `menus.js` | `sectionMenus`, `layoutPresets`, `embedPanel`, `numberPanel`, `SECTION_ITEMS`, `LAYOUT_PAIRS` | The `⋯` menu on the tab bar, layout presets, the embed panel, Number systems as a side panel | yes |
| `function.js` | `mount`, `circuitFunctions`, `machineFunctions`, `namesFor`, `writtenFits`, `matchOf`, `exportFiles`, `keyOf`, `STARTER` | The Function Lab section: Truth Table, K-map and Solver on one function that follows the circuit or is written by hand | yes (mount) |
| `function-cases.js` | `casesHtml(B)` | The "Cases" tab markup (truth table to timing) | markup |
| `systemverilog.js` | `mount`, `notExported` | The SystemVerilog section: the circuit as module and testbench, plus the shared input panel | yes |
| `codeview.js` | `codeView(textarea)` | IDE-style look for the SV textarea: syntax colour, gutter, line shading | yes |
| `svtokens.js`, `svedit.js`, `svmatch.js`, `svmarks.js` | `tokenize`, `tokenizeLines`; `typed`, `backspaced`; `matchAt`; `marksFor`, `remapMarks`, `lineOffset`, `summary` | Pure text helpers for that view: tokeniser, auto-closing brackets and quotes, bracket and block matching, problem line marks | no |
| `slide.js` | `slideSvg(doc, pack, slide, opts)` and everything from `shared/src/slide-layout.js` | The slide (F19), built on the frame | no |
| `frame.js` | `FORMATS`, `LAYOUTS`, `defaultFrame`, `cleanFrame`, `sizeOf`, `frameBox`, `regions`, `centreOn`, `overflow` | The slide frame (F10) | no |
| `figures.js` | `figureParts`, `slidePart`, `drawPart`, `logicFigures`, `designOf`, `exportPackOf` | Parts of a design as SVG text from circuit and WaveDrom text, with no page (what `artifacts()` returns; Slides uses it) | MathJax only |
| `report.js` | `reportTex`, `truthTableTex`, `texEscape`, `fileSafe` | The LaTeX report for the project download; no authored prose, only the user's title, author, course, date, description and factual captions | no |
| `latex-table.js` | `latexTable(text, headings)`, `parseTable(text)` | The LaTeX truth table | no |
| `zip.js` | `zipStore(files)` | Stored-entries ZIP writer (a self-declared copy of `shared/src/zip-write.js`, kept here) | no |
| `fsmcodec.js` | `fsmCodec` (`fromStored`, `toStored`) | The project ZIP holds `fsm/0.1` text; the FSM Editor stores its own file. Goes through the FSM Editor's `index.js` | no |
| `tofsm.js` | `fsmOfCircuit`, `fsmOfSv`, `fsmPageUrl`, `openInFsm`, `circuitOfFsmText`, `STRINGS` | "Open in FSM Editor": read a circuit as a state machine, refuse with a sentence if it is not one; hand over in place or through `?handoff` | no |
| `strings.js` | `W`, `fill(text, params)` | The host's on-screen strings | no |

## Strings

`../strings.md` is the editable source (Markdown, edited by Blake); `strings.js` is updated from it (with `../strings.json` and `../strings.state.json`) by the `updatestrings` skill. `test/strings-sync.test.js` is a different check: it fails if the next-step sentences that the Circuit Analyzer and the Schematic Editor's sweep keep as copies drift from `domains.js` `nextStep` (no cross-tool import is allowed).

## Slide data

A slide is saved in the figure's `groups.slide` (so `circuit/0.2` stays valid) and holds `{ format: "16:9" | "4:3", headerCm, footerCm, layout, splits, regions }`; `defaultSlide()` is `{ format: "16:9", headerCm: 3, footerCm: 1, layout: "over", splits: {}, regions: [] }`. Regions sit on the module grid (0.5 cm).

## Tests

`../test/` (see [its README](../test/README.md)). Pure files (`tabs`, `domains`, `frame`, `svtokens`, `svedit`, `svmatch`, `svmarks`, `report`, `latex-table`, `zip`, `tofsm`) are tested without a DOM.
