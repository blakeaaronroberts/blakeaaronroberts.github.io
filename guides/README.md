# guides

Short user guides, one page per tool. Published but reachable only by URL and
marked `noindex`. **Every page here is a draft** until Blake approves it.

## Position and data flow

```mermaid
flowchart LR
  META["_metadata.yml<br/>(toc, noindex, guide-embed)"] --> PAGE["guides/SLUG.qmd"]
  IDX["index.qmd<br/>list of guides"] --> PAGE
  SLUG["tools/shared/src/guide-slug.js<br/>tool or tab to slug"] --> PANEL["tools/shared/src/guide-panel.js<br/>book button on the tool rail"]
  PANEL -->|"iframe SLUG.html?embed=1"| PAGE
```

`guides/*.qmd` is in `project.render`. With `?embed=1`,
`_includes/guide-embed.html` hides the navbar, the contents list and the
footer, so the page fits the pop-up.

## Files

| File | Guide for |
|---|---|
| `index.qmd` | The list; also what an unknown tool opens |
| `workbench.qmd` | Workbench |
| `schematic-editor.qmd`, `timing-diagram.qmd`, `fsm-editor.qmd`, `simulator.qmd` | The circuit tools |
| `logic-tools.qmd` | Function Lab, truth table, K-map, Boolean Solver, analyzer, Number Systems, adder delay, setup and hold |
| `block-diagram.qmd`, `interface-definition.qmd`, `requirements.qmd`, `doc-generator.qmd` | The systems tools |
| `slides.qmd` | Slides |

Markdown to LaTeX has no published guide yet; a draft is in
`docs/_drafts/guides/md-to-latex.qmd`.

The first versions of these texts are in [docs/guides/](../docs/guides/README.md).
The pages here are the current ones.

## Extend

1. Write the draft in `docs/_drafts/guides/`. Quote button labels from the
   tool's `strings.md`.
2. When Blake approves, move it here and add it to `index.qmd`.
3. If a tool's rail should open it, a builder adds the slug to `GUIDE_SLUGS`
   in `tools/shared/src/guide-slug.js` (test: `tools/shared/test/guide-slug.test.js`).

Test of the embed mode: `quarto run scripts/test/guide-embed.test.js`.
