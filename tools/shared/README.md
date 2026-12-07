# Shared tool modules

Draft stub. Modules in `src/` that more than one tool page can use.

## SystemVerilog input

| File | What it holds |
|---|---|
| `src/svinput.js` | No DOM: import through the Worker (`src/svjob.js`), the combinational check, problems with file and line |
| `src/svinput-panel.js` | The panel a page mounts: `mountSvInput(element, { onCircuit })` |
| `svinput.css` | The panel's look (roles only); a page that mounts the panel loads it |
| `src/svlabels.js` | Port labels of an imported circuit (`c_out` is drawn `$C_{out}$`); ids and nets keep the SystemVerilog names |
| `src/svlayout.js` | Default spacing of an imported gate-level combinational drawing; sequential bodies and bodies with module blocks stay as the importer drew them |

`runImport` (`src/svjob.js`) applies the last two to every circuit it returns. Saved files are not changed.
Tests: `../schematic-editor/test/svlabels.test.js` and `svlayout.test.js`.

`onCircuit` receives a combinational module only: `circuit` (flat `circuit/0.3`), `imported` (as the importer
returned it), `verdict`, `functions`, `names`, `top`. `onRefused` is called when a module is refused or has problems,
so the host can take down an earlier result. The circuit analyzer (`../logic/analyze/`) is the first host.

Known limit of the pinned importer: a large constant `case` table whose default sits inside the `case` is synthesised
as a ROM and refused.

## Quick embed

Draft. A module page opened with `?embed` shows the module alone, for an iframe: no site navbar or footer, and nothing
that leads to another page. It is the whole module page with some of it hidden, not access control.

| File | What it holds |
|---|---|
| `src/embed.js` | `startEmbed(id)`, called by each tool page after it mounts; `leaving(node)` marks a control that opens another page |
| `../../_includes/embed.html` | Sets `html.ts-embed` before the page draws; the rules are in `shell.css` |

The page posts `{ type: "tool-size", tool, height }` to its parent window. A logic tool sends its height each time it
changes; an editor fills the frame it is given and sends a fixed height once.

```html
<iframe src="https://example.org/tools/logic/kmap/?embed" title="K-map" width="100%" height="640"></iframe>
```

A new tool page loads `shell.css`, calls `startEmbed`, and marks any button or text that opens another tool with
`leaving` (or the `data-leaves` attribute).

Tests: `quarto run tools/shared/test/run.js`

## Logic

Draft. What more than one logic module uses, moved here from `tools/logic/common/`, `tools/logic/analyze/` and
`tools/logic/truth-table/` in W2, so that no logic module imports another's files.

| File | What it holds |
|---|---|
| `src/logic/model/` | The logic tools' pinned copy of circuit-model (tag in its `MANIFEST.json`); written only by `scripts/copy-model.js` |
| `src/logic/forms.js` | One output's minterms, maxterms, canonical and minimal SOP and POS |
| `src/logic/table.js` | The truth table model: expressions or rows in, function files out, Markdown, LaTeX and CSV tables |
| `src/logic/export.js` | Function files, LaTeX equations, Verilog assign, circuit files and tables, as text |
| `src/logic/termforms.js` | Minterms, maxterms, canonical and minimal forms (from `forms.js`) and their exports |
| `src/logic/handoff.js` | Sending a function from one tool to another |
| `src/logic/ui.js` | Page helpers and the MathJax loader |
| `src/logic/rounding.js` | Exact rounding of integer ratios and exact decimal text |
| `src/logic/fixedpoint.js` | Qm.n encode, decode, add, subtract, multiply (the sign bit of a signed format is counted in m) |
| `src/logic/ieee754.js` | Half, single and double: encode, decode, add, subtract, multiply, with flags |
| `logic.css` | The logic pages' shared layout (`an-*`), roles only |

Tests: `test/logic/`, run with the rest of `quarto run tools/shared/test/run.js`.

## Tool interface, version 1

Draft. `src/tool.js` is the contract every module's `src/index.js` offers (W2): `meta` (id, formats read and written,
options, cannot-show codes), `mount`, `load` returning `{ shown }` or `{ shown: false, code, message, detail }`, and
`change` events with `origin`, never echoing a load (`changes()`). The truth table, K-map, Boolean solver and circuit
analyzer each also export `formats`, their reading and writing with no DOM. Pages read the address bar and pass `params`.

Tests: `test/contract.test.js` (every module the same way) and `test/boundary.test.js` (a module imports only its own
folder, `tools/shared/`, or another module's `src/index.js`).

## Project file (PX1.1)

Draft. No DOM, no storage access; the Workbench uses it from PX1.2 on.

| File | What it holds |
|---|---|
| `src/project.js` | `buildProject` writes a ZIP of `project.json` (format `project/0.1`, files with role, size, SHA-256) plus the files; `openProject` reads and checks one and returns parts and problems (fatal or per part); `STORAGE_KEYS` names the browser-storage keys a project carries, the Simulator's included |
| `src/zip-read.js` | `readZip`: stored and deflated entries (`DecompressionStream`), with the limits (50 MB, 500 entries, 20 MB each, 100 MB expanded, ratio 100); refuses unsafe names, duplicates, encrypted, multi-disk, nested and truncated ZIPs with a `ZipError` code |
| `src/zip-write.js` | `zipStore`: stored entries only (a copy of the Figure Editor's `zip.js`) |

Names are compared by `nameKey` (Unicode NFC, then lower case) everywhere: duplicates, and matching a listed path to its entry. `unsafeNameReason` also refuses control and bidi characters, Windows reserved names and a trailing dot or space. `readZip(input, limits)` ignores a limit that is not a finite number of at least 0 (the default applies) and refuses a File or Blob over the size limit before reading it. `checkProject` refuses (`bad-manifest`) a manifest whose `name`, `tool`, `author` or `date` is not text or looks like a local path.

Tests: `test/project.test.js`, `test/project-names.test.js`; `test/fixtures/archiver-project.zip` was made once by Info-ZIP (deflated and stored entries) and is committed.

## Slide layout and figure blocks

Draft. No DOM.

| File | What it holds |
|---|---|
| `src/slide-layout.js` | Slide formats, 73 layouts, dividers, content area, slide save and load helpers, `layoutThumb` (moved from the Figure Editor) |
| `src/figure-ref.js` | The `figure` block grammar: `fencedFigure`, `figureBlocks`, `writeFigure` |

Tests: `test/slide-layout.test.js`, `test/figure-ref.test.js`.

- `src/output-actions.js`: `mountOutputActions(output, {label, formats})`, the Copy and Export controls beside a generated
  output. In: strings, Blobs or suppliers keyed `latex`, `markdown`, `svg`, `png`. Out: clipboard text or a download.
  `src/logic/output.js` builds that map for the logic tools. Tests: `quarto run tools/shared/test/run.js`.
