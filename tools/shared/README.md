# Shared tool modules

Draft stub. Modules in `src/` that more than one tool page can use.

## SystemVerilog input

| File | What it holds |
|---|---|
| `src/svinput.js` | No DOM: import through the Worker (`src/svjob.js`), the combinational check, problems with file and line |
| `src/svinput-panel.js` | The panel a page mounts: `mountSvInput(element, { onCircuit })` |
| `svinput.css` | The panel's look (roles only); a page that mounts the panel loads it |

`onCircuit` receives a combinational module only: `circuit` (flat `circuit/0.3`), `imported` (as the importer
returned it), `verdict`, `functions`, `names`, `top`. `onRefused` is called when a module is refused or has problems,
so the host can take down an earlier result. The circuit analyser (`../logic/analyze/`) is the first host.

Known limit of the pinned importer: a large constant `case` table whose default sits inside the `case` is synthesised
as a ROM and refused.

Tests: `quarto run tools/shared/test/run.js`
