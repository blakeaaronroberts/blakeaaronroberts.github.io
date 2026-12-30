---
title: "Site documentation pass, 2026-12-29: summary and suggestions"
module: site
doc-type: audit
updated: 2026-12-29
---

# Site documentation pass, 2026-12-29

The Scribe read the whole site against its documentation at `ac9e2324` and
brought the documentation up to date. This page says what changed and lists
problems seen on the way. It is not a code review: nothing here was hunted
for, and no behaviour was changed. The Steward decides what becomes a batch.

## What was done

| Area | Result |
|---|---|
| Site-wide pages | `README.md`, `docs/ARCHITECTURE.md`, `docs/SUITE_ARCHITECTURE.md`, the three HOW_TO guides, `docs/PROJECT_FORMAT.md`, `THIRD_PARTY.md` and `CHANGELOG.md` checked against the code and corrected |
| READMEs | Every module, test and script folder has one that matches the code. New: `tools/`, `guides/`, `assets/vendor/`; `adder-delay`, `setup-hold` and `md-to-latex` written in full |
| Code comments | Header comments and docstrings where there were none, in tools, toys and tests. Comments only |
| Cards | All skill cards checked. Two new: `skills/md-to-latex`, `skills/logic/timing-pages` |
| New draft | `docs/_drafts/guides/md-to-latex.qmd`, waiting for Blake |

Not touched: `VISION.md`, `docs/vision/`, `docs/STEWARD_HANDOFF.md`, role
cards, Blake's own pages, pinned and vendored folders.

## Needs a decision from Blake

1. **Setup and hold page: the sign of clock skew.** The page defines skew as
   how much later the capturing clock arrives. A late capture gives the setup
   check more time. The code (`timing()` in
   `tools/logic/setup-hold/src/calc.js`) instead adds skew to the time needed:
   it checks t_pcq + t_pd + t_setup + t_skew ≤ T_c. That form is right when
   skew means worst-case uncertainty, which has no sign. The hold check agrees
   with the page's definition. Either subtract skew in the setup check, or
   define skew as an uncertainty for both checks. Students will read this page,
   so it comes first.
2. **Old pages to retire.** `FOR_BLAKE.md` is dated 2026-12-10 and out of date.
   `docs/guides/` holds the drafts of the live `guides/` pages; two copies will
   drift.
3. **Review-queue link.** `docs/SCRIBE_TODO.md` and `docs/SCRIBE_HANDOFF.md`
   contain the link to the claude.ai review queue, and this repository is
   public. The link opens nothing for others while the artifact is private.
   Remove it if you would rather not show it.
4. **One tool, three names.** The timing tool is `tools/timing/` (code),
   `tools/timing-diagram/` (page) and `timing-diagram` (id).

## Suggestions for builders

### Tests and CI

- CI does not run the suites of `tools/md-to-latex`, `tools/workbench` and
  `toys`, or `scripts/test/navbar-tools-owner.test.js`. All pass when run by
  hand.
- A push that changes only documentation runs the whole deploy:
  `paths-ignore` in `publish.yml` names only the Scribe and Steward files.
- `NO_MOUNT` in `tools/shared/test/boundary.test.js` still lists
  `logic/number-systems`, which now has a mount, so that check skips it.
- The DigitalJS chunk files are served without a hash check.
- The role path guard (`scripts/role-paths-hook.js`) does not guard a separate
  worktree: it compares paths with the main folder.

### Duplicate code

- ZIP writer: `tools/figure-editor/src/zip.js` and
  `tools/shared/src/zip-write.js`.
- `latexTable` and `texEscape` exist in several tools.
- Document classes are listed in `md-to-latex` (`CLASSES`) and `doc-generator`
  (`STYLES`), and their IEEEtran options differ, so the same text gives two
  looks.
- `themewatch.js` is in both `timing` and `slides`.
- `toolHref` is two different functions, in `shared/src/tools.js` and
  `shared/src/design/nav.js`. `handoff.js` also exists twice, in
  `shared/src/` and `shared/src/logic/`.
- Two requirements models: `tools/logic/requirements` (v1) and
  `tools/requirements` (v2).

### Structure

- `slides` and `figure-editor` import each other.
- `tools/schematic-editor/editor.css` is loaded by most other tools; it belongs
  in `tools/shared/`.
- `traceToVcd` in `tools/simulator/src/vcd.js` is tested, but no control calls
  it.
- The project ZIP carries the block diagram and the requirements, not the
  interface set. A Workbench project loses the interfaces.
- `docs/viewer/build.js` leaves out the pinned copies it knew in November; add
  `tools/shared/src/logic/model/`.

### Strings and guides

- `adder-delay`, `setup-hold` and `analyze` have no `strings.md`, so
  `/updatestrings` cannot reach their text.
- Markdown to LaTeX has no guide page and no guide button. A draft is ready.

### Leftovers

- `docs/.json` (empty), `docs/images/lamp_review.*`,
  `docs/STRINGS_TO_APPROVE.md`, `tools/logic/analyze/PLAN.md` and
  `tools/figure-editor/PLAN-sv*.md` look finished or stray.
- `themes/palette-mount.html`, `themes/picker.js` and
  `tools/shared/test/ux1g.test.js` start with a byte-order mark.
- Comments in `scripts/sri.js` still mention Google Fonts, which the site no
  longer loads.
