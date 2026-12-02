---
title: "Vision cards"
doc-type: reference
updated: 2026-12-02
---

# Vision cards

`VISION.md` is the charter for Blake and the Steward. **Builders do not read it.**
Each builder role reads three things only: `docs/vision/_core.md`, its own card
here, and the batch it was given. The Steward keeps these cards current
(weekly routine, `docs/WEEKLY.md`) and rewrites a card whenever `VISION.md`, a
format, a boundary or a pinned tag changes. If a card disagrees with the code or
with `VISION.md`, `VISION.md` wins: report it in Messages and stop.

Hierarchy: Blake decides, the Steward plans and enforces boundaries, builders
build inside their card, reviewers report. Modularity: a builder owns the paths
on its card and nothing else; anything outside goes to the Steward in Messages.
Regularity: every tool has the same mount interface, theme roles, report format
and checks.

| Card | Role file | Owns |
|---|---|---|
| [_core.md](_core.md) | all builders | Rules every builder follows |
| [editor.md](editor.md) | builder-editor | Schematic Editor, Figure Editor, Timing, Workbench shell |
| [simulator.md](simulator.md) | builder-sim | The simulator pane (site side) |
| [logic.md](logic.md) | builder-logic | Truth table, K-map, solver, analyser, converters |
| [slides.md](slides.md) | builder-slides | The Slides page and Marp theme |
| [toys.md](toys.md) | builder-toys | Toys pages |
| [site.md](site.md) | builder-site | Pages, theme wiring, navigation, CI, scripts |
| [model.md](model.md) | builder-model | The `circuit-model` repository |

## Model and effort for subagents (Blake, 2026-12-02)

The role file sets the model; the Steward sets effort when launching (the model
never changes inside a session).

| Work | Model | Effort |
|---|---|---|
| `builder-model` (the circuit-model repository) | opus | high |
| Other builders and `deck`, routine batches | sonnet | medium |
| Plan-only runs (design plans, architecture memos), `ux-designer` and reviewers | opus | high |
| `local-runner`, `scribe` | sonnet | low to medium |

A prompt may override this for one launch when Blake asks.
