---
title: "Scribe TODO: site"
module: site
doc-type: handoff
updated: 2026-12-29
---

# Scribe TODO: site

Steward copies these rows into Blake's action-items tracker. Newest first.
Rows are never deleted; Status changes instead. IDs are shared across the
suite's repos, so gaps are rows kept in another repo. Items that need a
builder are written up in [SCRIBE_HANDOFF.md](SCRIBE_HANDOFF.md) (H-S…); the
Steward folds approved ones into [STEWARD_HANDOFF.md](STEWARD_HANDOFF.md),
where builders record Status.

| ID | Date | Repo | Item | Needs | Status |
|----|------|------|------|-------|--------|
| SCR-054 | 2026-12-29 | site | Role cards (`docs/cards/roles/`) are flagged by `cards-check.js` (files changed since `verified`; `roles/steward.md` is over the word cap). They are the Steward's | Steward | Open |
| SCR-053 | 2026-12-29 | site | Retire `docs/guides/` (drafts of the live `guides/` pages) and `FOR_BLAKE.md` (stale since 2026-12-10)? | Blake | Open |
| SCR-052 | 2026-12-29 | site | Review the draft guide `docs/_drafts/guides/md-to-latex.qmd` | Blake | Open |
| SCR-051 | 2026-12-29 | site | Suggestions from the full pass: `docs/SITE_REVIEW_2026-12-29.md`, for the Steward to fold into batches | Steward | Open |
| SCR-050 | 2026-12-29 | site | Full documentation pass: READMEs, architecture, comments and docstrings, skill cards, project format, changelog | Scribe | Done |
| SCR-049 | 2026-11-28 | site | Wrote `docs/SUITE_ARCHITECTURE.md`, the suite-wide page (repositories, formats, pins, tools, seams); marked `draft: true`. Mermaid diagrams checked with Mermaid 11.4.1. Answers H-S019 and `circuit-model` H-C011. Needs Blake's review | Blake | Open |
| SCR-048 | 2026-11-25 | site | Add `docs/ARCHITECTURE.md` and the three HOW_TO guides to the review queue if Blake wants them reviewed (they are plain Markdown in `docs/`, not rendered into the site, so the draft rule does not apply unless he says so) | Blake | Open |
| SCR-047 | 2026-11-25 | site | Still undocumented in the tool READMEs: the features listed in "Notes for the Scribe" (`STEWARD_HANDOFF.md`, 2026-11-13 to 11-16): block presets and their pin names, wire arrows and bus marks, element levels, level-tag options, ZIP contents and project JSON, latch and flip-flop calculation and its limits, timing LaTeX labels, spacer lanes, data-signal colours, key list (`KEYS` in `src/app.js`) and the private-theme file format. The READMEs now name the modules; per-feature reference pages are left | Scribe | Done 2026-12-29 (in the tool READMEs) |
| SCR-046 | 2026-11-25 | site | Rebuild the all-docs viewer artifact ("Rising Edge: all project docs") from the repositories after each docs session. Build script and notes: `docs/viewer/README.md` | Scribe | Done 2026-11-25 (see the report); rerun each session |
| SCR-045 | 2026-11-25 | site | `docs/SYNCED.md`: templates re-checked against `manimations` (content identical; last commit `698c2f0`). `docs/STYLE.md` unchanged (`f4f3abe`) | Scribe | Done |
| SCR-044 | 2026-11-25 | site | Brought up to date: `README.md` (tools, tests, three-job workflow, guides), `tools/schematic-editor/README.md`, `tools/timing/README.md`, `tools/figure-editor/README.md` (stubs replaced; stale commands and API fixed), `docs/REVIEW_L1.md` and `docs/REVIEW_L2.md` (pages are on `main`), `docs/SCRIBE_AUDIT.md` (marked historical), `CHANGELOG.md` | Scribe | Done |
| SCR-043 | 2026-11-25 | site | Sixteen builder questions from the architecture review, H-S005 to H-S020 (H-S016 closed already), for the Steward to fold into batches | Steward | Open |
| SCR-042 | 2026-11-25 | site | Write `docs/ARCHITECTURE.md` (modules, classes, four Mermaid diagrams, principles with "How it is enforced", extension points, weaknesses) and the guides `docs/HOW_TO_add_a_tool.md`, `docs/HOW_TO_update_a_pinned_copy.md`, `docs/HOW_TO_add_a_page.md`. Mermaid diagrams were parsed and rendered with Mermaid 11.4.1 in headless Chrome (all four passed) | Scribe | Done |
| SCR-036 | 2026-11-12 | site | Review, in the review queue (https://claude.ai/artifact/FDHW1JabMUu84xd2VTm1JV), the product overviews (`docs/_drafts/products/`). On approval Scribe moves them into `docs/`. (The README no longer needs review: SCR-011) | Blake | Open |
| SCR-035 | 2026-11-12 | site | Product overviews: Toolbox, Studio, Explorations, Practice, Labs (drafts, from VISION.md) | Scribe | Done |
| SCR-018 | 2026-11-12 | site | CLAUDE.md says "commit or push only when Blake asks"; Blake now lets Scribe commit docs-only changes to `main`. Point builders to the handoff file; log in DECISIONS.md. H-S004 | Builder agent | Done (`a67b467`) |
| SCR-014 | 2026-11-12 | site | Check whether the `gh-pages` branch is stale; delete it if so (Blake pre-authorised). H-S003 | Builder agent | Done (branch deleted; restore SHA in STEWARD_HANDOFF.md, S1) |
| SCR-012 | 2026-11-12 | site | Alt text: kmaps placeholder, WaveDrom and DigitalJS figures, figure-drawing OJS cells on project pages; check DigitalJS shows values, not colour alone. H-S002 | Builder agent | Done (`ffcb352`, batch S3) |
| SCR-011 | 2026-11-12 | site | Write `README.md` (what the repo is, how to preview on Windows, how it deploys). Written; published at the root by Scribe, which approves READMEs itself (Blake, 2026-11-12) | Scribe | Done |
| SCR-007 | 2026-11-12 | site | `docs/` in the render list with `draft-mode: gone`. H-S001 | Builder agent | Done (`706d1bb`) |
