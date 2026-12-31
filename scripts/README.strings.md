# strings.js

Keeps each module's `strings.md` (Blake's editable copy) and `strings.js` (runtime source) in step.

Run from the repository root:

- `quarto run scripts/strings.js`: print changed keys, old and new.
- `quarto run scripts/strings.js --write`: after adding or changing strings in code.
- `quarto run scripts/strings.js --accept`: after Blake's edits are applied and tests pass.
- `quarto run scripts/strings.js --migrate`: once, move the central `strings/` files into the module folders.
- `quarto run scripts/test/strings.test.js`: tests plus the agreement check (CI).

Inputs: each `tools/**/strings.json` and `assets/js/**/strings.json`, the `strings.js` it names, its `strings.md`.
Outputs: `strings.md` and `strings.state.json`, beside `strings.json`.

## Adding a module

Put `strings.json` in the module folder, for example `tools/logic/kmap/strings.json`, then run `--write`:

```json
{ "exports": ["STEP", "UI"], "allow": [] }
```

- `exports`: tables holding on-screen text (strings, objects, arrays; no functions).
- `allow`: literals the left-out check may ignore. That check is a pattern match and misses strings built other ways.
- `path`: the strings file, relative to the folder. Default `src/strings.js`. Shared logic uses `tools/shared/src/logic/` with `"path": "strings.js"`.
- `name`: module name in reports and the document heading. Default is the folder name.

Toys use `assets/js/toys/<toy>/`: `path` defaults to `strings.js` there, and the literal check covers the whole toy folder.

`_quarto.yml` excludes these three file names under `tools/` and `assets/` from the site; the test checks it.

## Central files (before migration)

`strings/manifest.json` entries (`path` from the root, documents in `strings/`, state in `strings/.state/`) still work.
A module may not be listed both ways. `--migrate` moves documents and state unchanged, writes each `strings.json`,
and removes the manifest. It moves nothing if a target file already exists.
