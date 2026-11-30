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
| `modules` | One or more of `truth-table`, `kmap`, `solver`; several are kept in step |
| `features` | The controls shown, as `<module>.<name>`; leave the key out for all of them |
| `start` | A `function` file beside the manifest |
| `editable` | `false` makes the embed read-only |
| `keep` | `tab` (default): edits last until the tab closes; `none` |

Features: `truth-table.` `samples`, `files`, `mode`, `expression`, `rows`, `forms`, `export`. `kmap.` `samples`,
`files`, `clear`, `expression`, `group`, `export`. `solver.` `samples`, `files`, `expression`, `goal`, `turn`, `export`.

On a page: `<iframe src="/embeds/<id>/" title="..." width="100%" height="640"></iframe>`. The embed posts
`{ type: "tool-size", tool: <id>, height }` to the embedding page.
