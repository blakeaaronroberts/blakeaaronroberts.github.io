# embeds

Curated, chromeless embeds of tool modules, for pages of this site or for
other sites. A folder here with an `embed.json` is built after the render into
`_site/embeds/<id>/`.

## Position and data flow

```mermaid
flowchart LR
  MAN["embeds/ID/embed.json<br/>+ start file"] --> LIB["scripts/embeds-lib.js<br/>buildEmbeds()"]
  TOOLS["tools/ module src<br/>+ tools/shared/src"] -->|"followed import by import"| LIB
  THEME["rendered tool page<br/>(theme, fonts copied)"] --> LIB
  LIB --> OUT["_site/embeds/ID/<br/>only the files the modules need,<br/>no navbar, footer or links"]
  RUN["scripts/build-embeds.js<br/>(post-render in _quarto.yml)"] --> LIB
  PAGE["tool shortcode<br/>_includes/tool.lua"] -->|"iframe /embeds/ID/"| OUT
  OUT -->|"postMessage tool-size"| RS["assets/js/embed-resize.js"]
```

`scripts/embeds-lib.js` validates each manifest (`manifestProblems`: id equals
the folder name, a title, known modules, a `start` format one of the modules
reads, `keep` is `tab` or `none`), then `filesFor` follows every relative
`import`/`export from`/`new URL` from the module entries so only the code the
embed needs is copied. A manifest error stops the build.

## Manifest

```json
{ "id": "kmap-majority", "title": "Majority of three", "modules": ["kmap"],
  "features": ["kmap.group"], "start": { "format": "function", "file": "start.function.json" },
  "editable": true, "keep": "tab" }
```

| Key | Meaning |
|---|---|
| `modules` | One or more of `truth-table`, `kmap`, `solver`, `analyze`, `number-systems`, `function-lab`, `schematic-editor`, `timing`, `simulator`, `block-diagram`; what one writes, those that read it are given |
| `features` | The controls shown, as `<module>.<name>`; leave the key out for all of them |
| `start` | `{ format, file }`: a file beside the manifest, in a format one of the modules reads (`function`, `circuit`, `wavedrom` or `block-diagram`) |
| `height` | The starting height in pixels (default 640); the editors keep it |
| `editable` | `false` makes the embed read-only |
| `keep` | `tab` (default): edits last until the tab closes; `none` |

Features: `truth-table.` `samples`, `files`, `mode`, `expression`, `rows`, `forms`, `export`. `kmap.` `samples`,
`files`, `clear`, `expression`, `group`, `export`. `solver.` `samples`, `files`, `expression`, `goal`, `turn`, `export`. `analyze.` `samples`, `files`, `input`, `check`, `export`.

With `analyze`, `features` is required: its SystemVerilog input needs the synthesis engine, which an embed does not carry.
The modules not named in this list have no features: they show all their controls. A `schematic-editor` or `function-lab` embed copies the symbol pack
(about 11 MB) into its folder.

On a page of this site: `{{< tool <id> >}}` (`_includes/tool.lua`) writes the iframe with the manifest's title and
height, and `assets/js/embed-resize.js` follows the height the embed asks for. Elsewhere:
`<iframe src="/embeds/<id>/" title="..." width="100%" height="640"></iframe>`. The embed posts
`{ type: "tool-size", tool: <id>, height }` to the embedding page.

## Run and extend

Built automatically after `quarto render`. By hand, after a render:
`quarto run scripts/build-embeds.js`. To add one, make `embeds/<id>/` with an
`embed.json` and its start file, then use `{{< tool <id> >}}` on a page. The
module names a manifest may use are the ones `embeds-lib.js` lists in `MODULES`.

Existing embed: `kmap-majority` (K-map, majority of three, editable).
