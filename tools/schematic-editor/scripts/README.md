# Schematic Editor: `scripts/`

Three Deno scripts, run with Quarto's bundled Deno from the repository root. Parent: [../README.md](../README.md).

| Script | Command | Reads | Writes |
|---|---|---|---|
| `copy-symbol-pack.js` | `quarto run tools/schematic-editor/scripts/copy-symbol-pack.js [--source ../circuit-model] [--ref symbols-v0.6.0]` | `git show <ref>:symbols/<file>` in a local `circuit-model` checkout (never the working tree) | `symbol-pack/` (the only writer), `symbol-pack/MANIFEST.json` (commit, tag, per-file SHA-256), `symbol-pack/VERSION`, `APPROVED.json` |
| `build-sample.js` | `quarto run tools/schematic-editor/scripts/build-sample.js` | `examples/*.js` builders, the pinned pack, `test/fixtures/mathjax.json` | `examples/*.json` and `examples/*.svg` for the four samples |
| `tex-needed.js` | `quarto run tools/schematic-editor/scripts/tex-needed.js` | The sample figures, block presets, `test/fixtures/mathjax.json` | A JSON list of TeX strings on stdout, for `test/fixtures/capture-mathjax.html` |

- With no `--ref`, `copy-symbol-pack.js` uses the newest `symbols-v*` tag; with no tag it uses `HEAD`, recorded as untagged.
- Never edit `symbol-pack/` by hand. After a copy, run the tests: `manifests.test.js` and `packsync.test.js` check the copy.
- The model copy (simulator, validator, schemas) is not made here. It is `tools/shared/scripts/copy-model.js`, which reads
  `MODEL_PIN.json` in the parent folder.
- Another tool's script, `tools/simulator/scripts/build-examples.js`, imports this editor's `pack.js` and `doc.js`.
