# tools/figure-editor/test

Tests for the Workbench host (`tools/figure-editor/src/`). Two kinds: Deno unit tests (run in CI) and headless-Chrome scenarios against the rendered site (not run in CI).

Parent: [tools/figure-editor](../README.md).

## Unit tests

From the repository root, with Quarto's bundled Deno:

```
quarto run tools/figure-editor/test/run.js
```

`run.js` starts `deno test --no-config --no-lock --no-remote` with read access to this folder, `tools/schematic-editor/symbol-pack/` and `tools/`. CI runs it (`.github/workflows/publish.yml`). The module-boundary test is not here: it is `tools/shared/test/boundary.test.js`.

| Area | Files |
|---|---|
| Pure host state | `domains.test.js`, `frame.test.js`, `slide.test.js`, `tabs.test.js`, `workbench.test.js`, `oneworkbench.test.js` (no domain or mode controls, split view, number and embed buttons), `modes.test.js` (no "has no ..." dead ends) |
| Parts the host lends | `figures.test.js` (against `fixtures/figures-golden.json`), `latex-table.test.js`, `report.test.js`, `zip.test.js`, `tofsm.test.js` |
| Function Lab | `function.test.js`, `function-names.test.js`, `function-cases.test.js`, `function-mount.test.js`, `functionlab.test.js` |
| SystemVerilog view | `svtokens.test.js`, `svedit.test.js`, `svmatch.test.js`, `svmarks.test.js` |
| Mounting and lifetime | `hosted.test.js` (each tab module mounts on the DOM stand-in, panes dock into the host's flyout), `destroy.test.js` (everything registered on window and document is given back), `bug25.test.js`, `lazy-modules.test.js` (tools load on first use; a failed import breaks one tab), `props-host.test.js` (one properties slot for all tabs), `toolbar-parity.test.js` (the top bar has every Block Diagram command), `wbfix.test.js` (the shell's right slot; the four tab lists agree) |
| Source checks | `strings-sync.test.js` (next-step sentences copied in other tools match `domains.js`), `scen-sch.test.js` (reads source files for two defects the browser scenarios found), `ux2g.test.js` (shared selects and floating labels in Function Lab) |

DOM-using tests use the stand-in `tools/shared/test/shell-dom.js` (`fakeEnv`).

### Golden fixture

`fixtures/figures-golden.json` is what `artifacts()` returned for the full-adder example (frames -1, 0, 2); `figures.js` is tested byte for byte against it. Re-record it only on purpose:

```
quarto run tools/figure-editor/test/record-figures-golden.js <site folder> <raw output .json>
```

`<site folder>` is a rendered `_site` whose `tools/*/src` hold the code to record; the raw output is cut down to the fixture's keys (`figureRoles`, `circuit`, `wavedrom`, `frames`).

## Browser scenarios

```
quarto render tools/workbench/index.qmd
quarto run tools/figure-editor/test/browser/check.js [scenario ...] [--out <dir>] [--site <dir>] [--port <n>]
```

- `check.js` serves `_site` (default) on `--port` (default 4177), runs each named scenario (all when none is named) against `http://127.0.0.1:<port>/tools/workbench/`, prints `PASS` or `FAIL` per check, and exits non-zero if any fail. Screenshots go to `--out`.
- `tti.js` reports the page's time to interactive from two performance marks: `quarto run --allow-all tools/figure-editor/test/browser/tti.js`.
- `cdp.js` is a small headless-Chrome driver with no dependency: `serve(root, port)` and `launch({ port, width, height, scheme })` over the DevTools protocol. It looks for Chrome or Edge at the usual Windows paths.
- `scenarios.js` exports `scenarios`, each `async (ctx)` returning `[[passed, message], ...]`. Names include `start`, `firstrun`, `prelaunch`, `bars`, `tour`, `dark`, `toggle`, `wires`, `saves`, `blocks`, `levels`, `logic`, `import`, `frame`, `timing`, `exports`, `projectZip`, `svimport`, `svsection`, `wbtabs`, `wbsplit`, `wbrail`, `wbswitch`, `wbmodules` and others; list them with `Object.keys(scenarios)`.
- CI does not run them. SCN2 retired the stale Slide-view checks and rewrote the frame and export checks to the current UI.

## How to add a test

Unit: add `<name>.test.js` using `Deno.test`; `run.js` finds it. Browser: add `scenarios.<name> = async (ctx) => [...]` to `scenarios.js` and run it by name.
