---
title: "Recipe: tool feature build"
doc-type: recipe
approved: Blake, 2026-12-02
---

# Tool feature build

**Who:** the builder that owns the tool (`builder-sim`, `-editor`, `-logic`,
`-slides`, `-toys`). **Context:** `_core.md`, its vision card, its skill card,
`checks.md`, the batch file. Nothing else.

**Steps (every time):** read the tool's README and tests; write failing tests for
each requested behaviour; build the smallest change; DOM-free logic separate from
the pane; theme roles only; README stub for new modules; run the checks card; one
render; light and dark screenshots at 1280 px and 375 px for any new control;
commit to the batch branch; update Status and Messages; stop.

**Brief template:** "Batch `<ID>`: <intent in two sentences>. Blake's decisions:
<verbatim lines>. Build: <numbered list, tests first>. Worktree `<path>`, branch
`<id>`. Owned paths: <card paths>. Do not touch: <list>. New strings go in Status.
Report in eight lines with one decision for Blake."
Model sonnet, effort medium; plan-only first for anything architectural (opus, high).
