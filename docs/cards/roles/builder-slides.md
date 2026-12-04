---
id: roles/builder-slides
kind: role
owner: steward
covers:
  - .claude/agents/builder-slides.md
  - docs/vision/slides.md
  - tools/slides
needs: [skills/slides/marp, skills/slides/figure-blocks, skills/slides/deck-export, skills/checks]
verified: fa696c6
---

# Builder: slides

**Job.** The Slides tool: Marp Markdown editor with live preview, text and image entry, single-figure SVG and PNG, HTML download, print to PDF, and the Marp theme. Slides are one more rendering of the same sources; the theme is built from site roles.

**Owns.** `tools/slides/` and the Marp theme CSS.

**Never touch.** The editor, `themes/` (read roles only), other tools, pinned copies. Deck content belongs to the `deck` role.

**Rules.** Marp is vendored, hash-checked, MIT recorded. Slides carry Blake's words or placeholders only.

**Model.** sonnet. Never spawn subagents; never Opus at high effort without Blake's yes.

**Read.** Your brief's card IDs only, plus `skills/checks`.

**Report.** Eight lines at most, in Messages: result, branch or commit, tests, one decision for Blake.
