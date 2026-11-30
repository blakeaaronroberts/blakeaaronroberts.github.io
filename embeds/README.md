# Curated embeds

Each folder here with an `embed.json` is built, after the render, into `_site/embeds/<id>/`: only the modules it names,
the shared code they import, the starting content, and a page with no navbar, footer or links
(`scripts/embeds-lib.js`). A URL setting or a hidden control is not access control: the full site stays public.

```json
{ "id": "kmap-majority", "title": "Majority of three", "modules": ["kmap"],
  "features": ["kmap.group"], "start": { "format": "function", "file": "start.function.json" },
  "editable": true, "keep": "tab" }
```

| Key | Meaning |
|---|---|
| `modules` | One or more of `truth-table`, `kmap`, `solver`, `analyze`, `schematic-editor`, `timing`; what one writes, those that read it are given |
| `features` | The controls shown, as `<module>.<name>`; leave the key out for all of them |
| `start` | `{ format, file }`: a file beside the manifest, in a format one of the modules reads (`function`, `circuit` or `wavedrom`) |
| `height` | The starting height in pixels (default 640); the editors keep it |
| `editable` | `false` makes the embed read-only |
| `keep` | `tab` (default): edits last until the tab closes; `none` |

Features: `truth-table.` `samples`, `files`, `mode`, `expression`, `rows`, `forms`, `export`. `kmap.` `samples`,
`files`, `clear`, `expression`, `group`, `export`. `solver.` `samples`, `files`, `expression`, `goal`, `turn`, `export`. `analyze.` `samples`, `files`, `input`, `check`, `export`.

With `analyze`, `features` is required: its SystemVerilog input needs the synthesis engine, which an embed does not carry.
`schematic-editor` and `timing` have no features: they show all their controls. An editor embed copies the symbol pack
(about 11 MB) into its folder.

On a page of this site: `{{< tool <id> >}}` (`_includes/tool.lua`) writes the iframe with the manifest's title and
height, and `assets/js/embed-resize.js` follows the height the embed asks for. Elsewhere:
`<iframe src="/embeds/<id>/" title="..." width="100%" height="640"></iframe>`. The embed posts
`{ type: "tool-size", tool: <id>, height }` to the embedding page.
