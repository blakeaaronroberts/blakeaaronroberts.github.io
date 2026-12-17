# projects

Project reports. One folder per project, each an `index.qmd` plus its
`thumbnail.png` and, where cited, `references.bib`. The reports' text is
Blake's.

## Position and data flow

```mermaid
flowchart LR
  META["_metadata.yml<br/>(code folded, toc left, noindex)"] --> PAGE
  PAGE["projects/NAME/index.qmd"] -->|"OJS cell: import"| FT["assets/js/figtools.js"]
  FT -->|"palette, plotStyle"| CSS["--fig-* properties<br/>(themes/ via custom.scss)"]
  PAGE -->|"listing: contents: projects"| LIST["projects.qmd<br/>grid, sort: priority"]
```

Figures are computed in the browser (Observable JS) from the numbers each
report publishes. The code is shown, folded, under each figure
(`echo: true`, `code-fold: true`, summary "Show the code"), so readers can
audit it. `projects/*/*.qmd` is in `project.render`.

## Projects

| Folder | Title | `priority` |
|---|---|---|
| `csnn/` | Compressive Sensing Neural Network | 1 |
| `pll/` | Low Power, Wide Tuning Range PLL with 8 Output Phases | 2 |
| `sc-filter/` | Low-Pass Switched Capacitor Filter Design | 3 |
| `touchsynth/` | TouchSynth Modular Audio Synthesis System | 4 |

## Front matter used

`title`, `subtitle`, `description`, `priority` (the listing's sort key),
`image`, `categories`, `abstract`, and `bibliography` when citing.

## Extend

Copy a folder. Import only what the page needs from `figtools.js`. If a
recomputed figure differs from its source report, tell Blake; do not correct it
quietly. Never publish contact details. See
[docs/HOW_TO_add_a_page.md](../docs/HOW_TO_add_a_page.md).
