# strings.js

Keeps `strings/<module>.md` (Blake's editable copy) and each module's `strings.js` (runtime source) in step.

Run from the repository root:

- `quarto run scripts/strings.js`: print changed keys, old and new.
- `quarto run scripts/strings.js --write`: after adding or changing strings in code.
- `quarto run scripts/strings.js --accept`: after Blake's edits are applied and tests pass.
- `quarto run scripts/test/strings.test.js`: tests plus the agreement check (CI).

Inputs: `strings/manifest.json`, the listed `strings.js` files, `strings/`.
Outputs: `strings/<module>.md`, `strings/.state/<module>.json`.

Manifest entry:

```json
{ "number-systems": { "path": "tools/logic/number-systems/src/strings.js", "exports": ["STEP", "UI"], "allow": [] } }
```

`exports` lists the tables holding on-screen text (strings, objects, arrays; no functions).
`allow` lists literals the left-out check may ignore. That check is a pattern match and misses strings built other ways.
