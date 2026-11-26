---
title: "How to add a tool"
module: site
doc-type: how-to
updated: 2026-11-25
---

# How to add a tool

A tool is a folder under `tools/` with its own page and a `src/` folder of ES
modules. Read [ARCHITECTURE.md](ARCHITECTURE.md) sections 2, 5 and 6.2 first.
Steps that change code, CI or config are builder work; the Scribe does not make
them (VISION.md section 8).

There are two shapes today. Pick one:

- **An editor-style tool** (`tools/<name>/`): has `src/index.js` with the shared
  mount interface, so the Figure Editor or another tool can embed it. Model it
  on `tools/timing/`.
- **A small logic tool** (`tools/logic/<name>/`): has `src/app.js` with
  `mount(element)`, no shared interface. Model it on `tools/logic/kmap/`.

## Steps

1. **Make the folder.** `tools/<name>/src/`, `tools/<name>/test/`,
   `tools/<name>/index.qmd`. Keep logic that needs no browser in files that say
   "No DOM." at the top, so tests can run them in Deno.
2. **Write `src/index.js`** (editor-style). Import `emitter` and `unsupported`
   from `../../shared/src/tool.js`. Export `async function mount(element,
   options)` returning `load`, `save`, `on`, `off`, `command`, `commands`,
   `panes` and `destroy`. Throw through `unsupported(...)` for a format you do
   not handle. Import another tool only through its `src/index.js`, and shared
   code only from `tools/shared/src/`.
3. **Write the page.** `index.qmd` with `page-layout: full`, a mount `<div>` and
   a `<script type="module">` that imports `./src/index.js` (see
   `tools/timing-diagram/index.qmd`). The page picks up `noindex` from
   `tools/_metadata.yml`; do not override `include-in-header` there.
4. **Register it in `_quarto.yml`.** Pages matching `tools/*/index.qmd` and
   `tools/logic/*/index.qmd` are already in `project.render`, and
   `tools/*/src/**` and `tools/logic/*/src/**` are already in
   `project.resources`. A tool nested deeper needs new lines. Add a menu entry
   under `website.navbar.left` → Tools. Mark it "(draft)" until Blake approves.
5. **Add tests.** Copy `tools/timing/test/run.js` (it runs Quarto's bundled
   Deno with `--allow-read` limited to the test and `src/` folders) and write
   `*.test.js` files. Run it:

   ```
   quarto run tools/<name>/test/run.js
   ```

6. **Put it in CI.** Add a step to `.github/workflows/publish.yml` next to the
   existing "Timing tests" step. Today only the Schematic Editor, Timing and
   Figure Editor suites run there; a suite that is not listed does not block
   the deploy.
7. **Put it under the boundary test** (editor-style tools). Add its folder name
   to `TOOLS` in `tools/figure-editor/test/boundary.test.js`.
8. **Use a pinned copy, not a new dependency.** If it needs the simulator or
   the Boolean library, import the copy already in the repository (see
   [HOW_TO_update_a_pinned_copy.md](HOW_TO_update_a_pinned_copy.md)). If it
   needs a new third-party script, add its exact URL and SHA-384 to
   `scripts/third-party.json` (`quarto run scripts/sri.js --hash <url>` prints
   the hash) and its licence to the table in `DECISIONS.md`.
9. **Colour by role.** Use `figureRole()` from `tools/shared/src/roles.js` or
   the `--fig-*` CSS properties; never a hex value.
10. **Document it in the same change:** a short `README.md` in the tool's folder
    (what it does, formats, commands, files), a dated entry in `DECISIONS.md`,
    and a line in this repository's `CHANGELOG.md`.

## Check your work

```
quarto run tools/<name>/test/run.js
quarto run scripts/privacy-scan.js
quarto render tools/<name>/index.qmd
```

Stop any `quarto preview` before running `quarto render`; the render ends the
preview.
