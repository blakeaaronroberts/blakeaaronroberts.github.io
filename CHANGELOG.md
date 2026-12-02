# Changelog

All notable changes to this repository are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). The site is not
versioned yet; suite modules documented here will carry their own versions.

## [Unreleased]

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
