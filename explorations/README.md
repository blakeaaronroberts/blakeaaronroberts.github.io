# explorations

Interactive essays. One folder per exploration, each an `index.qmd`. The text
of a finished exploration is Blake's; this README documents the mechanism.

## Position and data flow

```mermaid
flowchart LR
  META["_metadata.yml<br/>(numbered sections, toc left,<br/>reading time, noindex)"] --> PAGE
  PAGE["explorations/NAME/index.qmd<br/>+ references.bib, images"] -->|"listing: contents: explorations"| LIST["explorations.qmd<br/>grid, sort by date desc, feed"]
  PAGE -->|"include-in-header"| INC["_includes/wavedrom.html<br/>_includes/digitaljs.html"]
  PAGE -->|"csl, crossref"| Q["_quarto.yml, _csl/ieee.csl"]
```

`explorations/*/*.qmd` is in `project.render`, so a new folder needs no config
change.

## Files

| File | Job |
|---|---|
| `_metadata.yml` | Applies to every page here: `number-sections`, `abstract-title: Summary`, `toc-location: left` (keeps the right margin for margin notes), `reading-time`, and the `noindex` include |
| `kmaps/` | The **template** exploration. Shows LaTeX maths, numbered equations (`{#eq-minterms}`), tables (`{#tbl-groups}`), a margin note, a WaveDrom figure in a `#fig-` div with `aria-label`, a DigitalJS plate (`circuit.json` listed in `resources:`), and a bibliography. Contents are placeholder |

Front matter of the template:

```yaml
title: "K-Maps (template)"
description: "Placeholder post ..."
date: 2026-11-11
categories: [template]
image: kmap.svg
resources: [circuit.json]
bibliography: references.bib
include-in-header:
  - ../../_includes/wavedrom.html
  - ../../_includes/digitaljs.html
```

## Add an exploration

Copy `kmaps/`, delete what is not needed, edit the front matter. Every figure
needs real alt text. See [docs/HOW_TO_add_a_page.md](../docs/HOW_TO_add_a_page.md).
