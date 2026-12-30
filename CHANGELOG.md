# Changelog

All notable changes to this repository are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). The site is not
versioned yet; suite modules documented here will carry their own versions.

## [Unreleased]

### Documentation (2026-12-29 full pass)
- New READMEs: `tools/`, `guides/`, `assets/vendor/`. New summary with suggestions: `docs/SITE_REVIEW_2026-12-29.md`.
- `docs/ARCHITECTURE.md`, `docs/SUITE_ARCHITECTURE.md`, the three HOW_TO guides, the root, CI, scripts, themes and
  module READMEs checked against the code at `ac9e2324` and corrected; the module diagram redrawn.
- `THIRD_PARTY.md`: licences filled in, vendored libraries and development packages added.
- Header comments and docstrings added to tool, toy and test files that had none (comments only, no behaviour change).
- Skill cards checked and shortened; new cards for Markdown to LaTeX and the adder and setup/hold pages.

### Added (2026-12-18 to 2026-12-29)
- **Block Diagram** (BDHOT1): format `block-diagram/0.7` with open arrows (an arrow with one free end); edit the linked
  interface's name, description and signals from the pane; Ctrl+D duplicate, double-click rename, alignment guides,
  starter example.
- **Adder pages** (L2, FLAG1): `tools/logic/adder-delay/`, `tools/logic/setup-hold/` and `tools/logic/adder-flagship/`
  (one full adder used as a ripple-carry adder and as a serial adder).
- **Markdown to LaTeX** (MDTEX and follow-ups): `tools/md-to-latex/`, with IEEEtran, article and corporate classes, cover
  page, footnotes, figure groups and alignment, page-break control, and source line numbers on warnings.
- **Guides** (DOC2, GUIDE1): `guides/`, one short page per tool, and a book button on the tool rail that shows the guide
  in a pop-up.
- **Editor shell** (SHELL4, SHELL5): pane controls in the rail; a properties pane docked beside the canvas, and as a
  bottom sheet on a phone.
- **Palette picker** (UX1g): Blueprint, Okabe-Ito and Graphite, light and dark, in the navbar. **Bug reporter** (BETA1):
  bug icon and debug mode. **Site version** (NAVVER): commit and date in the navbar.
- **Symbol pack** `symbols-v0.6.1` (SYM1): lamp symbols, inductor cores, a dashed mechanical link between switches.
- **Checks**: Playwright browser tests in `scripts/browser/` (STAB1), a commit hook with the privacy scan and the Steward
  rules check (CHK1, PROT1), a Lychee link check, a colour linter and a contrast check, all script tests in CI.
- Information Hub demo replaced with DEMO4, then DEMO5 (INFOHUB4, INFOHUB5).

### Changed (2026-12-18 to 2026-12-29)
- WaveDrom, DigitalJS and all fonts are served by this site (F26); MathJax is the one library left on a CDN.
- Workbench: each tab's code and styles load on the tab's first use; the symbol pack reads its drawings on demand
  (PERF2, PERF3).
- One tooltip (`data-tip`) and one drop-down (`ui-select`) across tools and toys; native `title=` tooltips removed
  (TIP1, TIPS2, SEL1, SEL2).
- Interface Definition, Documentation Generator and Markdown to LaTeX take the Requirements form look
  (`tools/shared/form-card.css`).
- Slides: toolbar as icons, figure and theme panes, local fonts only, stricter export security policy.
- Function Lab: view controls are in the Inputs pane. FSM Editor: arc and loop labels stay clear of every line.

### Added and changed (2026-12-03 to 2026-12-17)
- **One editor core and shell** (SHELL1 to SHELL3): Schematic, Block Diagram, Interface, FSM, Timing, logic tools, Slides
  and the form tools share `tools/shared/src/editor/` and one rail, toolbar and Export window.
- **New tools**: FSM Editor, Block Diagram, Interface Definition, Requirements, Documentation Generator, Function Lab, and
  Slides rewritten with editing on the slide.
- **Workbench**: Circuits and Systems tab sets, split view, floating and docked panes, layout saved in the project.
- **Project files** (PX1): `project/0.1` ZIP, see `docs/PROJECT_FORMAT.md`. Design data shared between the systems tools
  (PLAN1): `tools/shared/src/design/`.
- **Strings documents** (STR1): each module's on-screen text in `strings.md`, checked in CI.
- **Look** (UX1, UX2): design tokens, flat borderless chrome, floating labels.
- Simulator, importer and schemas re-pinned to `model-v0.19.0`; the logic library to `model-v0.20.0`.
- Aftercurrent toy; Information Hub demo at `/infohub/`.
- READMEs for every module (SCRIBE1, 2026-12-16).

### Changed (2026-12-02, SIM1.3)
- Simulator, validator and importer copies re-pinned to circuit-model `model-v0.16.0` (was `model-v0.15.2`); the logic tools stay on `model-v0.10.0`. New narrow models: XNOR, half adder, tristate buffer, 2/4/8:1 multiplexer and 1 to 3 bit decoder (each with optional EN), 1-bit equality and magnitude comparators. A model's `outputs` may now be a function (`outputPins`); `simlevels.js` and `scenario.js` use it, and `drivenWireIds` counts every model output pin.
- Simulator: 13 example circuits with scenarios in `tools/simulator/examples/` (built by `scripts/build-examples.js`), a picker that loads a scenario with the circuit, an "Open in the Workbench" link, and a line naming the element types in the circuit that do not simulate.

### Added (2026-11-25 documentation pass)
- `docs/ARCHITECTURE.md`: module map, key classes and data, four Mermaid diagrams, design principles with how each
  is enforced, extension points and known weaknesses. Checked against `main` at `d3f94ae`.
- `docs/HOW_TO_add_a_tool.md`, `docs/HOW_TO_update_a_pinned_copy.md`, `docs/HOW_TO_add_a_page.md`.
- `docs/SCRIBE_HANDOFF.md`: builder questions H-S005 to H-S020.
- `docs/viewer/`: the script that builds the all-docs viewer page, and its README.
- Modules present on `main` and now documented (README or ARCHITECTURE.md): `tools/schematic-editor/`,
  `tools/timing/`, `tools/figure-editor/`, `tools/shared/` (with the pinned simulator, SystemVerilog importer and
  Yosys engine copies), and the logic tools in `tools/logic/` (`analyze`, `truth-table`, `kmap`, `solver`,
  `number-systems`, `common`); the five logic tools are drafts for Blake's review.

### Changed (2026-11-25 documentation pass)
- `README.md`: now covers the tools, how to run the tests, the three-job workflow (test, build, deploy) and the guides.
- `tools/schematic-editor/README.md`, `tools/timing/README.md`, `tools/figure-editor/README.md`: stubs replaced.
  Fixed stale commands (the scripts live in `tools/schematic-editor/scripts/`, not `tools/figure-editor/scripts/`),
  the Timing Diagram's API (`src/index.js`, not `src/app.js`) and the schema version (`circuit/0.3`, `0.4`).
- `docs/REVIEW_L1.md`, `docs/REVIEW_L2.md`: the pages are on `main`, not on branches.
- `docs/SCRIBE_AUDIT.md`: marked historical. `docs/SYNCED.md`: template commit corrected to `698c2f0`.

### Added
- F25: tests and a privacy scan gate the deploy (`.github/workflows/publish.yml`), with per-job permissions and
  commit-pinned actions; `scripts/sri.js` and `scripts/third-party.json` add integrity hashes to CDN scripts;
  `scripts/privacy-scan.js`; `.github/dependabot.yml`; licence table in `DECISIONS.md`.
- `docs/SCRIBE_HANDOFF.md`, `docs/SCRIBE_TODO.md`: batch S3 (alt text) done.
- `docs/SCRIBE_HANDOFF.md`: every draft is listed in Blake's review queue
  (https://claude.ai/artifact/FDHW1JabMUu84xd2VTm1JV), with an approval dropdown Scribe reads each session.
- `README.md`: what the repository is, how to preview it on Windows, how it
  is published, and where things are. Approved by Scribe, which approves
  READMEs itself (Blake, 2026-11-12).
- `docs/SCRIBE_AUDIT.md`: first documentation audit of this repo, with
  Blake's decisions of 2026-11-12.
- `docs/SCRIBE_TODO.md`: Scribe's task list for this repo.
- `docs/SCRIBE_HANDOFF.md`: builder items, which the Steward folds into
  `docs/STEWARD_HANDOFF.md`.
- `docs/SCRIBE_HANDOFF.md`: standing rule that Scribe writes a ready-to-paste
  prompt whenever Blake must relay something to the Steward.
- `docs/STYLE.md` and `docs/templates/`: copies of the suite's documentation
  style guide and the four page templates (drafts), kept in sync with their
  originals; see `docs/SYNCED.md`.
- `docs/SCRIBE_HANDOFF.md`: standing rule that specs for a new module or
  schema are built by the Steward with Blake; H-S001 now excludes
  `docs/templates/` from rendering.

- `docs/_drafts/products/`: overviews of the five products (Toolbox, Studio,
  Explorations, Practice, Labs), drafts drawn from VISION.md.

### Changed
- `docs/SCRIBE_HANDOFF.md`: corrected for the Steward's queue
  (`docs/STEWARD_HANDOFF.md`): builders record Status there, and Scribe
  copies it back. The Steward is no longer called "Rising Edge" (the
  project's code name).
- `docs/SCRIBE_AUDIT.md`: the pre-launch arrangement and the third-party
  embeds are now settled in VISION.md.
- `docs/SCRIBE_AUDIT.md`, `docs/SCRIBE_HANDOFF.md`, `docs/SCRIBE_TODO.md`:
  batch S1 is done, including the deletion of the stale `gh-pages` branch.
- Draft pages moved into `docs/_drafts/`, which Quarto never renders (batch
  S2); `docs/STYLE.md` re-synced with the rule.
- `docs/STYLE.md`, `docs/SCRIBE_HANDOFF.md`: READMEs need no draft stage;
  Scribe approves them itself.
