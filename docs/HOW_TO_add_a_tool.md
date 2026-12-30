---
title: "How to add a tool"
module: site
doc-type: how-to
updated: 2026-12-29
---

# How to add a tool

A tool is a folder under `tools/` with its own page and a `src/` folder of ES
modules. Read [ARCHITECTURE.md](ARCHITECTURE.md) sections 2, 5 and 6.2 first.
Steps that change code, CI or config are builder work; the Scribe does not make
them (VISION.md section 8).

Every module has the same shape today: a `src/index.js` that exports `meta` and
`mount(element, options)` (the shared mount interface, `tools/shared/src/tool.js`),
so the Workbench or another tool can embed it. Editor-style tools live in
`tools/<name>/` (model on `tools/timing/`); logic tools in `tools/logic/<name>/`
(model on `tools/logic/kmap/`, whose `index.js` has a DOM-free `formats` object
and loads its page code on demand). `logic/requirements`, a data model with no
page, has no mount (`NO_MOUNT` in the boundary test).

## Steps

1. **Make the folder.** `tools/<name>/src/`, `tools/<name>/test/`,
   `tools/<name>/index.qmd`. Keep logic that needs no browser in files that say
   "No DOM." at the top, so tests can run them in Deno.
2. **Write `src/index.js`** (editor-style). Import `emitter` and `unsupported`
   from `../../shared/src/tool.js`. Export `async function mount(element,
   options)` returning `load`, `save`, `on`, `off`, `command`, `commands`,
   `panes` and `destroy`. Throw through `unsupported(...)` for a format you do
   not handle. Export `meta` too: `{ id, name, interface: 1, reads, writes, options,
   cannotShow }`. Import another tool only through its `src/index.js`, and shared
   code only from `tools/shared/src/`.
3. **Write the page.** `index.qmd` with `page-layout: full`, a mount `<div>` and
   a `<script type="module">` that imports `./src/index.js` (see
   `tools/timing-diagram/index.qmd`). The page picks up `noindex` from
   `tools/_metadata.yml`; do not override `include-in-header` there.
4. **Register it.** Add a line to `TOOLS` in `tools/shared/src/tools.js` (id,
   name, path; `nav: false` if the navbar should not link it). A test compares
   that list with the Tools menu in `_quarto.yml`. Pages matching `tools/*/index.qmd` and
   `tools/logic/*/index.qmd` are already in `project.render`, and
   `tools/*/src/**` and `tools/logic/*/src/**` are already in
   `project.resources`; the page also gets `noindex` and the embed marker from
   `tools/_metadata.yml`. A tool nested deeper needs new lines. Add a menu entry
   under `website.navbar.left` → Tools. Mark it "(draft)" until Blake approves.
5. **Add tests.** Copy `tools/timing/test/run.js` (it runs Quarto's bundled
   Deno with `--allow-read` limited to the test and `src/` folders) and write
   `*.test.js` files. Run it:

   ```
   quarto run tools/<name>/test/run.js
   ```

6. **Put it in CI.** Add a step to `.github/workflows/publish.yml` in the
   `test` job, next to the existing ones. Twenty-one tool suites run there
   today; a suite that is not listed does not block the deploy (`md-to-latex`,
   `specimen` and `workbench` are not listed yet).
7. **The boundary test finds it by itself.** `tools/shared/test/boundary.test.js`
   discovers every folder under `tools/` or `tools/logic/` that has a `src/`
   folder, but its first test names the expected list: add your folder to that
   list, or the test fails. A module with no mount interface goes in `NO_MOUNT`.
8. **Use a pinned copy, not a new dependency.** If it needs the simulator or
   the Boolean library, import the copy already in the repository (see
   [HOW_TO_update_a_pinned_copy.md](HOW_TO_update_a_pinned_copy.md)). If it
   needs a new third-party script, prefer a copy in `assets/vendor/`, listed
   under `vendored` in `scripts/third-party.json`. For a CDN script, add its
   exact URL and SHA-384 there (`quarto run scripts/sri.js --hash <url>` prints
   the hash). Add its licence to `THIRD_PARTY.md` and `DECISIONS.md`.
9. **Colour by role.** Use `figureRole()` from `tools/shared/src/roles.js` or
   the `--fig-*` CSS properties; never a hex value. `scripts/colour-lint.js`
   fails in CI on a new colour literal outside `themes/`.
10. **Put on-screen text in `src/strings.js`** and add a `strings.json` beside
    the README, then run `quarto run scripts/strings.js --write` (see
    [scripts/README.strings.md](../scripts/README.strings.md)).
11. **Document it in the same change:** a short `README.md` in the tool's folder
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
