---
title: "How to update a pinned copy"
module: site
doc-type: how-to
updated: 2026-12-16
---

# How to update a pinned copy

The site keeps copies of parts of `circuit-model` (simulator, schemas, logic
library, SystemVerilog importer, symbol pack) and of the Yosys engine. Each copy
is exact, pinned by tag, and has a `MANIFEST.json` that a test checks in CI. Why:
[ARCHITECTURE.md](ARCHITECTURE.md) section 6.1. **Never edit a pinned folder by
hand.** The test fails if any file differs from its recorded SHA-256.

| Copy | Folder | Written by | Pinned by |
|---|---|---|---|
| Simulator | `tools/shared/src/sim/` | `copy-model.js` | `tag`, `commit` in `MODEL_PIN.json` |
| Validator and schemas (tests) | `tools/shared/test/model/` | `copy-model.js` | same |
| SystemVerilog importer (slang) | `tools/shared/src/sv/` | `copy-model.js` | same |
| Logic tools' model | `tools/shared/src/logic/model/` | `copy-model.js` | `logic_tag`, `logic_commit` |
| Symbol pack | `tools/schematic-editor/symbol-pack/` | `copy-symbol-pack.js` | `MANIFEST.json`, `VERSION` |
| Yosys engine | `tools/shared/src/sv/third_party/yowasp/` | `copy-yowasp.js` | npm integrity in the script |

All commands run from the repository root, with Quarto's bundled Deno, and
expect `circuit-model` checked out next to this repository (`../circuit-model`,
or pass `--source <path>`).

## A newer circuit-model tag (simulator, importer, logic library)

1. Check the tag exists: `git -C ../circuit-model tag --list "model-v*"`.
2. Get its commit: `git -C ../circuit-model rev-parse model-vX.Y.Z^{commit}`.
3. Edit `tools/schematic-editor/MODEL_PIN.json` by hand: `tag` and `commit` for
   the editors, or `logic_tag` and `logic_commit` for the logic tools. Update
   `schema` and `reads` if the schema version changed. This is the only place a
   tag is written; `copy-model.js` refuses a tag whose commit differs from it.
4. Copy:

   ```
   quarto run tools/shared/scripts/copy-model.js
   quarto run tools/shared/scripts/copy-model.js --only logic     # logic tools only
   ```

5. Run the suites. `manifests.test.js` fails until the manifests and the pin
   agree:

   ```
   quarto run tools/schematic-editor/test/run.js
   quarto run tools/timing/test/run.js
   quarto run tools/figure-editor/test/run.js
   quarto run tools/logic/analyze/test/run.js
   ```

   (There is one `run.js` per logic tool folder; run each.)
6. Add a dated entry to `DECISIONS.md` (what moved, why) and a line to
   `CHANGELOG.md`. Commit the pin file and every changed copy together.

## A newer symbol pack

```
quarto run tools/schematic-editor/scripts/copy-symbol-pack.js --ref symbols-v0.5.4
```

With no `--ref` it takes the newest `symbols-v*` tag, and records `HEAD` as
untagged if there is none. Do not ship an untagged pack. New elements appear in
the editor's Elements pane under "Other" until
`tools/schematic-editor/src/categories.js` lists them (a builder change).

## A newer Yosys engine

`copy-yowasp.js` and `manifests.test.js` both contain the version and the npm
integrity. Change both together, and take the integrity from circuit-model's
`DECISIONS.md` (C11.0b), not from the download. Then:

```
quarto run tools/shared/scripts/copy-yowasp.js
```

It downloads the package, refuses it unless its sha512 equals the integrity in
the script, gzips the large files and writes the manifest. About 18 MB is added
to git history each time, so do this rarely.

## If something goes wrong

- A hash test fails after a Windows checkout: `.gitattributes` should mark the
  folder `-text` or `eol=lf`. Check the folder is listed there.
- `copy-model.js` says a tag "is X in ../circuit-model, but MODEL_PIN.json pins
  Y": the tag was moved or the pin is wrong. Tags should never move; ask the
  circuit-model builder.
