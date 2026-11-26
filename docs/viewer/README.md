---
title: "All-docs viewer: how to rebuild it"
module: site
doc-type: how-to
updated: 2026-11-25
---

# All-docs viewer

A private single-page viewer of every `.md` and `.qmd` file on `main` of the
site, circuit-model and toolbox (`manimations`) repositories, with a filter, a
page list grouped by repository and folder, a contents list for each page, and
links between documents that work inside the viewer. The Scribe owns it. It is
published as a private claude.ai artifact (Blake's link; sharing is never
changed from here). It is not part of the Quarto site and is not rendered by it.

## Files

| File | What |
|---|---|
| `build.js` | Reads the repositories with `git show main:<path>`, converts each page with Quarto's bundled pandoc, writes `index.html` and `docs.json` |
| `index.html` | The page template: layout, filter, contents list, Mermaid drawing. `{{COUNT}}`, `{{BUILT}}` and `{{COMMITS}}` are filled in |
| `.gitignore` | Keeps the build output `out/` out of git |

## Rebuild

Commit the docs to `main` first (the build reads `main`, not the working
tree), then, from the repository root:

```
quarto run docs/viewer/build.js
```

Options: `--out <dir>`, `--circuit-model <path>`, `--toolbox <path>`. By default
the other two repositories are siblings of this one (`../circuit-model`,
`../manimations`). The script prints the page count, what it left out and why,
every email address it removed, and which pages hold Mermaid diagrams.

Then publish `out/index.html` as the page and `out/docs.json` beside it to the
existing artifact (republish with its base version; never overwrite with a
partial read).

## What it leaves out

- The private `reviews` repository: never read.
- Page templates (`docs/templates/`), third-party and vendored files
  (`third_party/`, `node_modules/`, `_site/`, the pinned copies under `tools/`),
  licence texts and notices, and copies of `VISION.md` outside the site.
- Pages with CV content (`about.qmd`, `_title-block.qmd`).
- Any page that contains a phone number or a GPA. Email addresses are replaced
  by `[email removed]`.
- From every page that is kept: scripts, styles, frames, forms and event
  handlers; images (shown as `[image: alt text]`).

## How things are shown

- Links between documents are rewritten to the viewer's own addresses. A link
  to a file that is not in the viewer is shown dotted and does not navigate.
- Mermaid diagrams are **drawn** in the browser, with Mermaid 11.4.1 from
  `cdn.jsdelivr.net`. If the library cannot load, the source stays as a code
  block. Graphviz (`dot`) blocks are shown as formatted code blocks.
- Maths is shown as the original TeX.
