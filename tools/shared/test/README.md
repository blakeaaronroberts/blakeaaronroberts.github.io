# tools/shared/test

Deno tests for `tools/shared/`. No browser: DOM-using code runs against the stand-in in `shell-dom.js`.

Parent: [tools/shared](../README.md).

## Run

From the repository root:

```
quarto run tools/shared/test/run.js
```

`run.js` starts `deno test --no-config --no-lock --no-remote` with read access to the repository only, on this folder. CI runs it (`.github/workflows/publish.yml`). The browser checks need a rendered `_site/` and are not run in CI:

```
quarto render
quarto run tools/shared/test/browser/frame-check.js [--site _site] [--out <dir>] [--port 4189]
```

`frame-check.js` checks that `--ui-top` equals the navbar's measured bottom edge on tool and toy pages at 1280 and 375 px; `browser/shell-check.mjs` is the equivalent for the shell.

## What is tested

| Area | Files |
|---|---|
| Contract and boundaries | `contract.test.js` (every module's `meta`, format refusal, cannot-show codes, no echo), `boundary.test.js` (module imports; `shared/src` imports nothing outside shared) |
| Editor core | `editor-core`, `camera`, `selection`, `gesture`, `drags`, `hit`, `pane`, `typeset`, `editor-wire`, `editorstyle`, `disconnected` |
| Editor shell | `editor-shell`, `editor-shell-core`, `shell`, `shell-form`, `shell-edit`, `shell-parity`, `shell-polish` (lints that no literal colour is used), `export-provider`, `theme-shell`, `theme-follow` |
| Design contract | `design.test.js`, fixtures in `fixtures/design/` |
| Project file | `project`, `project-names`, `projectname`, `fixtures/archiver-project.zip` (made once by Info-ZIP, committed) |
| Output and slides | `output-actions`, `svg-png`, `slide-layout` (golden in `golden/slide-layouts.json`), `figure-ref`, `frame` |
| Embed and hand-off | `embed`, `embed-mount`, `handoff`, `history`, `icons`, `range` |
| SystemVerilog | `svinput.test.js`, inputs in `sv/*.sv` |
| Pinned model | `test/model/` holds circuit-model's validator, schemas and demo files (pinned copy; see [scripts](../scripts/README.md)) |
| Logic helpers | `logic/*.test.js`: `array`, `blocks`, `fixedpoint`, `handoff`, `ieee754`, `output`, `positional`, `rounding`, `termforms` |

## Test helpers (not tests)

| File | Purpose |
|---|---|
| `shell-dom.js` | `element`, `fakeEnv`: a small DOM stand-in |
| `editor-page.js` | `page()`: the root the editor mounts in, shared by Block, FSM and Interface suites |
| `editor-config.js` | A test tool for `createEditor`: two kinds, one mode, a pane, and the interface-1 adapter `contract.test.js` runs |
| `form-config.js` | A form-tool demo for `formSpec` |

## How to add a test

Create `<name>.test.js` here (or in `logic/`), import from `../src/...`, use `Deno.test`. `run.js` picks it up. A new tool module is covered by `boundary.test.js` and `contract.test.js` automatically once it has a `src/` folder; add it to `NO_MOUNT` in `boundary.test.js` only if it has no `mount` yet.
