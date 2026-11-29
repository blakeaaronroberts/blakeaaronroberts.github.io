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
