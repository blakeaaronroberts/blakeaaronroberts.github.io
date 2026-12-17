# Figure Editor beta (redirect)

A one-page redirect. The beta became the Workbench, and its saved work moved with it. `index.qmd` shows a link to [`tools/workbench/`](../workbench/README.md) and runs:

```js
location.replace("../workbench/" + location.search + location.hash);
```

So old links keep working: the query string (`?open=`, `?view=`, `?embed`, ...) and the hash pass through to the Workbench.

Parent: `tools/`. Depends on: `tools/workbench/` (the target). No code, no storage keys, no tests, no inputs or outputs beyond the redirect. `tools/figure-editor/index.qmd` is the same kind of redirect page (its code folder is the Workbench's source: [tools/figure-editor](../figure-editor/README.md)).

Run: `quarto render tools/figure-editor-beta/index.qmd`.
