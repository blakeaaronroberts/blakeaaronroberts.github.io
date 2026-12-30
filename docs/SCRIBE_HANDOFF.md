---
title: "Scribe handoff: site"
module: site
doc-type: handoff
updated: 2026-12-29
---

# Scribe handoff: site

This file is where Scribe (the documentation agent) writes up work that needs
a builder agent: code, CI, config, `CLAUDE.md`, anything that is not
documentation. Each item has a ready-to-run prompt below the table.

## How an item reaches a builder (VISION.md section 8)

1. **Scribe writes the item here.**
2. **The Steward folds approved items into batches in
   [STEWARD_HANDOFF.md](STEWARD_HANDOFF.md)**, with Blake's approval. That
   file is the single queue builders work from, and Blake starts each batch
   by name. Where the Steward writes an **amendment** under a step, the
   amendment takes precedence over the item's text here.
3. **Builders record Status and notes in `STEWARD_HANDOFF.md`, not here.**
   Builders don't edit this file.
4. **Scribe reads `STEWARD_HANDOFF.md`** to see what's done, and its "Notes
   for the Scribe" section for docs that no longer match the code. Scribe
   copies each item's batch and status into the table below; Scribe never
   edits `STEWARD_HANDOFF.md`.

Rules for this file: newest first; rows are never deleted; only Scribe edits
it. Scribe's own task list is [SCRIBE_TODO.md](SCRIBE_TODO.md).

## Standing process (Blake, 2026-11-12)

1. **Scribe commits documentation-only changes itself**, directly to `main`.
   Blake does not commit for Scribe. Anything that is not documentation is
   written up here instead.
2. **Docs live in their module's own repo.** They are copied to the site
   repo's `docs/` only once the module is public. After the first copy,
   **every** update is copied too, in the same session. On the site, a draft
   page lives in `docs/_drafts/` (never rendered) and moves into `docs/` when
   Blake approves it (DECISIONS.md, 2026-11-12).
3. **Builder work reaches builders only through the Steward's queue**
   (`docs/STEWARD_HANDOFF.md`), which this file feeds.
4. **Whenever Scribe needs Blake to relay something to the Steward, Scribe
   writes the message as a ready-to-paste prompt**: thorough, clear and
   strategic (context, what to do in what order and why, decision rules,
   limits, how to report back). Blake never has to compose it himself.
5. **Specs for a new module or schema are built by the Steward working
   directly with Blake.** Scribe does not draft them. When Blake approves a
   spec, Scribe documents it (reference and explanation pages).
6. **Scribe approves READMEs itself** (Blake, 2026-11-12). A README goes in
   directly, with no draft stage and no review by Blake. Other public pages
   (tutorials, guides, reference, product overviews) still start as drafts
   until Blake approves them.
7. **Every draft goes in the review queue** (Blake, 2026-11-13):
   https://claude.ai/artifact/FDHW1JabMUu84xd2VTm1JV. It lists each draft with a link and an approval dropdown that
   only Blake can change. Scribe adds a row whenever it writes a draft
   (and lists the READMEs it approves, as approved by Scribe), reads the
   statuses and notes at the start of each session, and acts on them:
   approved pages leave draft status, and changes requested get made.

## Items

Batch and status are copied from `STEWARD_HANDOFF.md` (last read 2026-11-25,
commit `d3f94ae`). H-S001 to H-S004 are from 2026-11-12. H-S005 to H-S020 are
the questions the architecture review (SCR-042) could not answer from the code;
they are not yet in the Steward's queue, so their "Steward batch" is empty.
Each is one line, below the table.

| ID | Date | For | Item | TODO | Steward batch | Status there |
|----|------|------|------|------|------|------|
| H-S020 | 2026-11-25 | Builder | Top-level pages' `noindex` include is not tested | SCR-043 | none yet | Open |
| H-S019 | 2026-11-25 | Steward | `docs/SUITE_ARCHITECTURE.md` does not exist in any repository | SCR-043 | none yet | Answered 2026-11-28: the Scribe wrote it (draft, SCR-049) |
| H-S018 | 2026-11-25 | Builder | `tool.js` lists formats no tool loads; logic tools skip the mount interface | SCR-043 | none yet | Closed 2026-12-29 (Scribe check): the logic tools have `meta` and `mount`, and the formats are read |
| H-S017 | 2026-11-25 | Builder (CI) | Docs-only pushes run the full test and deploy | SCR-043 | none yet | Open |
| H-S016 | 2026-11-25 | Steward | Current state block of `STEWARD_HANDOFF.md` is behind `main` | SCR-043 | none yet | Closed: refreshed by the Steward at 23:35 |
| H-S015 | 2026-11-25 | Builder | `scripts/third-party.json` names a missing `THIRD_PARTY.md` | SCR-043 | none yet | Closed 2026-12-29 (Scribe check): the file exists |
| H-S014 | 2026-11-25 | Builder | Browser checks are outside CI | SCR-043 | none yet | Open |
| H-S013 | 2026-11-25 | Builder | Three simulator copies at two tags | SCR-043 | none yet | Open |
| H-S012 | 2026-11-25 | Builder | `app.js` keeps host parts in module-level variables | SCR-043 | none yet | Open |
| H-S011 | 2026-11-25 | Builder | MathJax URL and hash written in five places | SCR-043 | none yet | Closed 2026-12-29 (Scribe check): tools read `tools/shared/src/mathjax.js`, and a test compares it with the site's own copies |
| H-S010 | 2026-11-25 | Builder | Pinned `sim/README.md` lists a file the copy lacks | SCR-043 | none yet | Open |
| H-S009 | 2026-11-25 | Builder | Stale "circuit/0.2" comment in `schematic-editor/src/index.js` | SCR-043 | none yet | Done 2026-12-29 by the Scribe (comment only) |
| H-S008 | 2026-11-25 | Builder | `nav.js` and `editor.css` sit in the wrong module | SCR-043 | none yet | Half done: the tool list is `tools/shared/src/tools.js`; `editor.css` is still in `tools/schematic-editor/` and loaded by the other tools |
| H-S007 | 2026-11-25 | Builder | Boundary test skips `shared/` and the logic tools | SCR-043 | none yet | Closed 2026-12-29 (Scribe check): `tools/shared/test/boundary.test.js` finds every module |
| H-S006 | 2026-11-25 | Builder (CI) | CI skips the logic tools' five suites | SCR-043 | none yet | Closed 2026-12-29 (Scribe check): `publish.yml` runs them |
| H-S005 | 2026-11-25 | Builder | Is `latexTable` meant to exist three times? | SCR-043 | none yet | Open |
| H-S004 | 2026-11-12 | Builder (CLAUDE.md, DECISIONS.md) | Point builders to the handoff queue; record Blake's documentation process | SCR-018 | S1, step 1 (amended) | Done (`a67b467`) |
| H-S003 | 2026-11-12 | Builder | Check whether the `gh-pages` branch is stale; delete it if so | SCR-014 | S1, step 2 | Done (deleted; restore SHA in the S1 note) |
| H-S002 | 2026-11-12 | Builder | Alt text, and signal state not carried by colour alone | SCR-012 | S3, step 1 | Done (`ffcb352`) |
| H-S001 | 2026-11-12 | Builder | `docs/` section with drafts hidden | SCR-007 | S2, step 1 | Done (`706d1bb`; drafts in `docs/_drafts/`) |

---

### H-S005 to H-S020: questions from the architecture review (2026-11-25)

Source: `docs/ARCHITECTURE.md`, section 8. One line each; no prompt is written
until the Steward folds an item into a batch and Blake approves.

- **H-S005:** `latexTable` exists in `tools/figure-editor/src/latex-table.js`, `tools/logic/truth-table/src/table.js` and `tools/logic/analyze/src/export.js`: is one shared copy wanted, and in which module?
- **H-S006:** `.github/workflows/publish.yml` runs three suites; should the five logic-tool suites (`tools/logic/*/test/run.js`, 90 tests) join the `test` job so a failure blocks the deploy?
- **H-S007:** `tools/figure-editor/test/boundary.test.js` lists only `schematic-editor`, `timing` and `figure-editor`; should it cover `tools/shared/` and `tools/logic/*`, and is `kmap` importing `truth-table/src/table.js` (and `truth-table` importing `analyze/src/export.js` and `forms.js`) allowed, or should those go through a shared module?
- **H-S008:** `tools/timing/src/nav.js` holds the tool list for every toolbar and `tools/timing-diagram/index.qmd` and `tools/figure-editor/index.qmd` load `../schematic-editor/editor.css`; should both move to `tools/shared/`, and should the logic tools be in the list?
- **H-S009:** the header of `tools/schematic-editor/src/index.js` says the format is "circuit/0.2 text", but the editor writes `circuit/0.3` or `0.4`: update the comment.
- **H-S010:** `tools/shared/src/sim/README.md` (a pinned copy, written by `copy-model.js`) lists `cli.mjs`, which the copy does not contain: fix it in circuit-model, or stop copying the README?
- **H-S011:** the MathJax URL and SHA-384 are written by hand in `_quarto.yml`, `scripts/third-party.json`, `tools/schematic-editor/src/mathjax.js`, `tools/logic/common/src/ui.js` and `tools/logic/analyze/src/app.js`; should one test check that they agree, or one file hold them?
- **H-S012:** `tools/schematic-editor/src/app.js` assigns the parts a host lends (`PARTS`, slide and timing helpers) to module-level variables, so two editors on one page would share them; is more than one editor per page ever needed?
- **H-S013:** the simulator is copied three times (`tools/shared/src/sim/`, `tools/shared/src/sv/sim/` at `model-v0.14.0`, `tools/logic/analyze/model/sim/` at `model-v0.10.0`); is there a plan to move the logic tools to the editors' tag and to share one copy?
- **H-S014:** `tools/figure-editor/test/browser/check.js` is not run in CI (it needs headless Chrome); once the T-fix scenarios pass, should the browser checks run in the deploy workflow?
- **H-S015:** `scripts/third-party.json` says to update `THIRD_PARTY.md` when a hash changes, but no such file exists (licences are in `DECISIONS.md`): create it, or change the note?
- **H-S016 (Steward), closed:** the Current state block was the sync of 2026-11-25 11:45 when the architecture review began; the Steward refreshed it at 23:35, so this row needs no action.
- **H-S017:** `paths-ignore` in `publish.yml` skips only `docs/SCRIBE_*.md` and `docs/STEWARD_HANDOFF.md`, so a push that changes only `docs/ARCHITECTURE.md`, a HOW_TO, a `REVIEW_*.md` or a README runs the full test and deploy; is that wanted?
- **H-S018:** `FORMATS` in `tools/shared/src/tool.js` lists `scenario`, `trace` and `function`, but no tool's `load`/`save` handles them, and the logic tools do not use the mount interface; is that the plan for the logic tools, or should they get an `index.js`?
- **H-S019 (Steward):** the Scribe brief for the all-docs viewer and the Current state block both name `docs/SUITE_ARCHITECTURE.md`, but no such file exists in any repository and this repository-level session did not write it; which session writes the suite-wide one?
- **H-S020:** `manifests.test.js` checks that `tools/_metadata.yml` carries the `noindex` include, but nothing checks `about.qmd`, `explorations.qmd`, `projects.qmd`, `home.qmd`, the two other `_metadata.yml` files or a new page; add a test?

---

### H-S004: point builders to the handoff queue; record the process

**Superseded in part.** The Steward's amendment (batch S1, step 1 in
`STEWARD_HANDOFF.md`) replaces "What and where" below: builders are pointed to
`docs/STEWARD_HANDOFF.md`, not to this file. The text is kept for the record.

- **Goal:** Make sure every agent working in this repo sees Scribe's
  handoffs, and that `CLAUDE.md` matches Blake's documentation process.
- **What and where:**
  - `CLAUDE.md`, opening paragraph: add "Before starting work, read
    `docs/SCRIBE_HANDOFF.md` and take its Open items into account."
  - `CLAUDE.md`, Workflow section: after "Work on a branch. `main` deploys.
    Commit or push only when Blake asks.", add "Exception (Blake,
    2026-11-12): Scribe commits documentation-only changes directly to
    `main`."
  - `DECISIONS.md`: add an entry dated 2026-11-12, "Documentation process":
    Scribe commits documentation-only changes directly to `main`; builder
    work goes from `docs/SCRIBE_HANDOFF.md` into the Steward's queue;
    docs live in each module's repo and are copied into `docs/` here only
    once the module is public, then on every update. Reason: Blake's
    instruction, so he does not commit for Scribe or copy prompts by hand.
- **Scope limits:** do not edit VISION.md; change nothing else in CLAUDE.md.
- **Mandatory:** the privacy scan before push (CLAUDE.md, Privacy).
- **Review stop:** show Blake the diff before committing.

### H-S003: stale `gh-pages` branch

- **Goal:** Find out whether the `gh-pages` branch is still used, and delete
  it only if it is stale.
- **What to check:**
  1. The GitHub Pages source setting:
     `gh api repos/blakeaaronroberts/blakeaaronroberts.github.io/pages`.
     A `build_type` of `workflow` means Pages deploys from
     `.github/workflows/publish.yml` and not from the branch.
  2. That no workflow, script or doc in the repo refers to `gh-pages`.
  3. The date of the branch's last commit, compared with the last successful
     run of the publish workflow.
- **Decision rule (Blake, 2026-11-12):** if Pages builds from the workflow and
  nothing refers to the branch, it is stale. Delete it with
  `git push origin --delete gh-pages` **without asking Blake**. If anything
  shows it is still in use, or the Pages API can't be read, keep it and
  report why.
- **Scope limits:** no other branch; no change to Pages settings, `main` or
  `projects-showcase`.
- **Mandatory:** before deleting, record the `build_type` value and the
  branch's last commit SHA in the step's note in `docs/STEWARD_HANDOFF.md`, so the branch can be restored from that SHA.
- **Report:** one line to Blake: kept or deleted, with the evidence.

### H-S002: alt text, and state not shown by colour alone

- **Goal:** Every figure on the site has real alt text, and no interactive
  figure shows logic state by colour alone (VISION.md §7).
- **What and where:**
  1. `explorations/kmaps/index.qmd`: replace the placeholder
     `fig-alt="Describe the figure."` with a factual description of
     `kmap.svg`; add alt text to the WaveDrom (`#fig-timing`) and DigitalJS
     (`#fig-circuit`) figures, for example with an `aria-label` on the wrapper
     or a visually hidden description.
  2. `projects/*/index.qmd`: find the OJS cells that draw figures (there are
     17 OJS cells across the four pages; not all draw a figure) and give each
     figure a `fig-alt` describing what the plot shows, factually, from the
     data. Do not change Blake's prose.
  3. DigitalJS: check whether buttons and lamps show their value (0/1) and
     not only a colour. If not, report the options to Blake; don't patch
     DigitalJS itself.
- **Scope limits:** alt text and accessibility attributes only; no change to
  theme files, figures' data or page prose.
- **Mandatory:** the render cadence and privacy scan in CLAUDE.md; check with
  a screen-reader view or the accessibility tree that the text is exposed.
- **Review stop:** show Blake the diff and one screenshot per changed page
  before committing.

### H-S001: `docs/` section with drafts hidden

**Done in batch S2 (`706d1bb`), amended:** drafts live in `docs/_drafts/`,
which Quarto never renders; `draft-mode: gone` stays as a backstop, because
it still writes an empty HTML file at a draft's address (DECISIONS.md,
2026-11-12). The text below is kept for the record.

- **Goal:** Let docs pages live in `docs/` and stay invisible until Blake
  approves them. (Toolchain approved by Blake, 2026-11-12: Quarto with
  quartodoc for API reference.)
- **What and where:** in `_quarto.yml`, add `"docs/**/*.qmd"` to
  `project.render` and set `website.draft-mode: gone`. Add
  `docs/_metadata.yml` with the `noindex` include, as in
  `explorations/_metadata.yml`. Scribe's handoff files in `docs/` are `.md`,
  so they stay outside the render list. Exclude `docs/templates/` from
  rendering (for example `"!docs/templates/"` in `project.render`; confirm
  Quarto skips it): the templates are full of placeholders and are not pages.
- **Scope limits:** no theme, maths or navbar changes; no new top-level page;
  do not edit VISION.md.
- **Mandatory:** the render cadence in CLAUDE.md; confirm that a test page
  with `draft: true` is absent from `_site/` and from the search index, then
  remove the test page; the privacy scan before push.
- **Review stop:** show Blake the diff and the render check before
  committing.

## Full documentation pass (2026-12-29)

Findings and suggestions for builders are in [SITE_REVIEW_2026-12-29.md](SITE_REVIEW_2026-12-29.md). Of the older notes below, these no
longer hold: `PILOT_NOTES.md` in `cards-check.js`; the stale sections of `ARCHITECTURE.md`; the block diagram test title that said 0.3;
`interface-definition/src/views.js` (deleted); the CI gaps for `doc-generator`, `function-lab` and `logic/requirements`; the comments in
`tools/requirements/src/{core,index}.js`; the missing README of `tools/shared/src/logic/`.

## CARDS7 close-out (2026-12-10)
- Deleted `docs/cards/PILOT_NOTES.md`; all pilot items resolved in DESIGN.md and CARDS6a/6b/7.
- Builder question (site): `scripts/cards-check.js` line 8 still lists `PILOT_NOTES.md` in SKIP and line 7 in its comment. Harmless; remove in next builder-site batch.

## SCRIBE1A drift notes (tools/shared, workbench, figure-editor, figure-editor-beta, specimen)
READMEs rewritten to the Blake standard. Drift found in code or in docs I could not fix in my folders:
- `docs/ARCHITECTURE.md` sections 2, 3, 4 still describe `tools/logic/common`, `analyze/model`, and a 3-folder boundary test. Layout is now `tools/shared/src/logic/` (+ `model/`), `src/sim`, `src/sv`. Boundary test is in `tools/shared/test/boundary.test.js`.
- `tools/shared/src/sim/README.md` is a pinned file (listed in `sim/MANIFEST.json`, written by `copy-model.js`); not edited. It names `format.mjs`, `cli.mjs`, `schema/`, `tests/`, `examples/traces/` and `DECISIONS.md`, none of which are in this repo. Fix belongs in circuit-model or in the copy list.
- The simulator exists three times: `src/sim/` (v0.19.0), `src/sv/sim/` (v0.19.0), `src/logic/model/sim/` (v0.20.0, different tag).
- `tools/shared/src/tools.js` `toolHref` and `src/design/nav.js` `toolHref` share a name, differ in meaning (REV1 E7).
- `tools/shared/src/handoff.js` and `src/logic/handoff.js` split one job; `functionOfLine` is only used by its test (REV1 E9, E10).
- `tools/figure-editor/src/zip.js` is a self-declared copy of `tools/shared/src/zip-write.js` (REV1 E5). `shared/src/project.js` comment says the shared one is "a copy of the Figure Editor's zip.js".
- Old `tools/figure-editor/README.md` said `test/run.js` runs `boundary.test.js` and that 8 browser scenarios failed on main. Neither holds now (boundary test lives in shared; SCN2 retired stale scenarios). Fixed in the README.
- `tools/shared/test/browser/shell-check.mjs` was not read; the test README describes it only by name.
- Quarto may render the new README.md files under `tools/` if the project render list is not restricted; check `_quarto.yml` before a push (existing READMEs in `tools/` already coexist).
## SCRIBE1B drift notes (2026-12-16): schematic-editor, simulator, fsm-editor, block-diagram, timing, timing-diagram

READMEs rewritten to the modularity standard. Items below are code facts the docs cannot fix. Builder work only.

| Folder | Finding | Needs |
|---|---|---|
| `tools/schematic-editor/src/doc.js` | `newDoc` makes a `circuit/0.2` document while `SCHEMA` is `circuit/0.3`; `serialize` picks the schema. Confusing names. | Builder: rename or comment |
| `tools/simulator/scripts/build-examples.js` | Imports `schematic-editor/src/pack.js` and `doc.js`; boundary test scans `src/` only (REV1 E4). | Builder: export from the editor's `index.js`; extend the test |
| `tools/simulator/src/vcd.js` | `traceToVcd` is tested but no pane control calls it. | Builder or Blake: wire or remove |
| `tools/simulator/test/module.test.js` | One `Deno.test` file named `module`; fine, but `examples.test.js` has 21 tests tied to the example list. | none |
| `tools/block-diagram/test/config.test.js` | A test title still says "migration: the saved file is 0.3" while `FORMAT` is `block-diagram/0.6`. | Builder: fix the title |
| `tools/fsm-editor/src/doc.js` | `setStateTitle` unused outside its file (REV1 Appendix B); `reverse.js` `openHandoff` is used only by the page. | Builder |
| `tools/timing/src/themewatch.js` | Duplicates `tools/slides/src/themewatch.js` (REV1). | Builder: share |
| `tools/timing/` | Folder is `timing`, tool id `timing-diagram`, page folder `timing-diagram`: three names for one tool. | Blake: decide |
| Strings | `tools/block-diagram/strings.md` is the editable copy; the old README named `strings/block-diagram.md`. Fixed in the README. | none |
## SCRIBE1C drift notes (2026-12-16)
Docs fixed in tools READMEs; code or other docs to fix by others.
- `docs/ARCHITECTURE.md` sections 2, 5, 6.2, 6.9: says logic tools lack the mount interface and lists `tools/logic/common` and `analyze/model`. Code: every logic tool has `meta`, `formats`, `mount`, `load`, `save`, `on`. Scribe fix in ARCHITECTURE (not in SCRIBE1C scope).
- Builder (site): CI runs no tests for `tools/doc-generator` (82), `tools/logic/function-lab` (8), `tools/logic/requirements` (18). `docs/cards/skills/checks.md` says CI runs all. (Engineer E1.)
- Builder: `tools/requirements/src/core.js` comment says the logic core has no `src/index.js`; it has one. `tools/requirements/src/index.js` header says "version 1"; the tool is v2.
- Builder: `requirements`, `interface-definition`, `doc-generator` `mount()` return `load(text)` and `save()` with one argument, and `meta.reads/writes` are empty. `tool.js` says `load(format, text)`. Decide: add a format name or document as exception.
- Builder: `tools/interface-definition/src/views.js` is now a re-export of `block-diagram/src/index.js`. Old README said it stays until PLAN1 step 6; step 6 is done. Move the Doc Generator's import to block-diagram and delete the shim.
- Builder: `tools/logic/analyze/PLAN.md` (L5.1, "draft until Blake approves") is stale history; code does more (FSM, SystemVerilog input, check box). Delete or mark done.
- Two requirements models (E3): `tools/logic/requirements` (v1 + `migrateToV2`) and `tools/requirements/src` (v2). Both READMEs say so.
- `tools/logic/analyze` has no `strings.md`/`strings.js` (text inline in `app.js`); `/updatestrings` does not cover it.
- Not documented (out of scope, no source read): `tools/shared/src/logic/*` (chrome, table, forms, machine) is the real logic core; needs its own README by whoever owns `tools/shared`.
