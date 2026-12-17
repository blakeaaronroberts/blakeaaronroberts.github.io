# tools/shared/scripts

The only writers of the pinned copies under `tools/shared/`. Run with Quarto's bundled Deno from the repository root. Both scripts need git or network access and write files; they are developer tools, not part of the build.

Parent: [tools/shared](../README.md).

## Pinned copies: what each folder is and who writes it

```mermaid
flowchart LR
  PINFILE["tools/schematic-editor/MODEL_PIN.json<br/>tag, commit, logic_tag, logic_commit"] --> CM["copy-model.js"]
  CMGIT[("circuit-model git<br/>git show tag:path")] --> CM
  CM --> SIM["src/sim/ (tag)"]
  CM --> TM["test/model/ (tag)"]
  CM --> SV["src/sv/ (tag, keeps layout)"]
  CM --> LM["src/logic/model/ (logic_tag, keeps layout)"]
  NPM[("npm @yowasp/yosys 0.71.1284")] --> CY["copy-yowasp.js"]
  CY --> YW["src/sv/third_party/yowasp/"]
  SIM & TM & SV & LM & YW --> MAN["MANIFEST.json in each folder:<br/>ref, commit, bytes, SHA-256 per file"]
```

| Folder | Written by | Tag in `MODEL_PIN.json` | Used at run time by |
|---|---|---|---|
| `src/sim/` | `copy-model.js` | `tag` (`model-v0.19.0`) | the Schematic Editor and the simulator |
| `src/sv/` | `copy-model.js` | `tag` | `sv-worker.js` only |
| `src/sv/third_party/yowasp/` | `copy-yowasp.js` | pinned in the script | `sv-worker.js`, on demand |
| `src/logic/model/` | `copy-model.js` | `logic_tag` (`model-v0.20.0`) | the logic tools |
| `test/model/` | `copy-model.js` | `tag` | tests only (validator and schemas) |

Never edit these folders by hand. `tools/schematic-editor/test/manifests.test.js` fails when a copy disagrees with `MODEL_PIN.json` or its own manifest.

## copy-model.js

```
quarto run tools/shared/scripts/copy-model.js [--source ../circuit-model] [--ref <tag>] [--logic-ref <tag>] [--only logic]
```

- Reads files with `git -C <source> show <ref>:<path>`, not from the working tree, so the copy is exactly what the tag holds.
- Tags come from `tools/schematic-editor/MODEL_PIN.json` unless `--ref` or `--logic-ref` is given; after trying another tag, update the pin file by hand.
- `--only logic` copies just the logic tools' set (`src/logic/model/`).
- The file sets are the arrays `svFiles`, `logicFiles` and `sets` in the script. Sets with `keepPaths` keep the circuit-model folder layout because the files import each other by relative path.
- Writes `MANIFEST.json` (note, source, `ref`, `commit`, and `{ name, from, bytes, sha256 }` per file) into each destination folder.
- Inputs: a clone of circuit-model beside this repository; outputs: the five folders above.

## copy-yowasp.js

```
quarto run tools/shared/scripts/copy-yowasp.js [--tarball path/to/yosys-0.71.1284.tgz]
```

- Downloads `@yowasp/yosys` from npm (or reads `--tarball`), refuses it unless its sha512 matches the `INTEGRITY` constant (recorded in circuit-model's `DECISIONS.md`, C11.0b), and checks the version.
- Writes `bundle.js` as published, each `.wasm` and the resources `.tar` gzipped (`<name>.gz`), and `MANIFEST.json` with size and SHA-256 of each file and of the raw file inside each `.gz`.
- Needs network and write access.
- gzip output can differ between zlib builds, so the test checks the committed `.gz` bytes and that gunzip gives the raw hash.

## How to update a pin

1. Edit `tools/schematic-editor/MODEL_PIN.json` (tag, commit, and for the logic tools `logic_tag`, `logic_commit`, plus `schema_sha256` if the schema changed).
2. Run `copy-model.js`.
3. Run `quarto run tools/shared/test/run.js` and `quarto run tools/schematic-editor/test/run.js`.
4. A bug in a pinned file is reported to circuit-model, never fixed here.
