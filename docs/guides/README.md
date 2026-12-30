# User guides

Status: superseded (2026-12-29). The live guides are the pages in [`guides/`](../../guides/README.md), which the tools open in the guide
panel. Edit those. These are the drafts they came from, kept until Blake says to delete them. The wiring list below is done, except that
the Simulator is still not in the Tools menu.

## Contents

- [Simulator guide](simulator.md)
- Per-tool guides, one short page each:
  - [Workbench](tools/workbench.md)
  - [Schematic Editor](tools/schematic-editor.md)
  - [Timing Diagram](tools/timing-diagram.md)
  - [Slides](tools/slides.md)
  - [Logic tools](tools/logic-tools.md) (Function Lab, Boolean Solver, Number Systems)
  - [FSM Editor](tools/fsm-editor.md)
  - [Requirements](tools/requirements.md)
  - [Interface Definition](tools/interface-definition.md)
  - [Block Diagram](tools/block-diagram.md)
  - [Documentation Generator](tools/doc-generator.md)

## Proposed site wiring (for a builder; not done here)

Nothing in `_quarto.yml` or `tools/` was changed. These guides sit under `docs/`, which the site does not render.

1. Publish: copy each guide to a Quarto page, for example `guides/index.qmd` and `guides/<name>.qmd`. Fix relative links. Add `_includes/noindex.html` to each page (pre-launch rule in CLAUDE.md).
2. Add a **Guides** entry to the navbar `left:` list in `_quarto.yml`, pointing at `guides/index.qmd`.
3. Per tool: add a one-line **Guide** link at the top of each `tools/<id>/index.qmd` to its guide. For the Simulator, which has no Tools menu entry, link from the Workbench Simulator section and from `tools/simulator/index.qmd`.
4. Simulator: the page is not in the Tools menu. Decide whether to add it (`_quarto.yml`, Tools menu, Circuits group).
5. Tool UI strings stay in their own `STRINGS` objects; the guides quote button labels from the source. If a label changes, update the guide.
