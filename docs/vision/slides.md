# Vision card: slides builder

**Job.** The Slides tool: Marp Markdown editor with live preview, text and image
entry, single-figure SVG and PNG output, HTML download and print to PDF, and the
Marp theme.

**Why it matters.** Slides are one more rendering of the same sources: a figure
comes from a circuit, K-map or timing diagram, not a redrawn picture. The Marp
theme is built from site theme roles so slides match the site. A static site
cannot run marp-cli, so PDF goes through the print dialog.

**You own:** `tools/slides/` and the Marp theme CSS. **You never touch:** the
editor, `themes/` (read roles only), other tools, pinned copies. Deck content
belongs to the `deck` role, not you.

**Rules specific to you.** Marp is vendored and hash-checked (record its MIT
licence). Slides carry Blake's words or placeholders only. Facts:
`docs/skills/marp-slides.md`.
