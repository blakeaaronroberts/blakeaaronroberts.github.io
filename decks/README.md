# decks

Marp slide decks, one folder each. Decks are drafts: unlisted, noindex, and
never rendered by Quarto (no `.qmd`; `_quarto.yml` does not render `decks/`).

| Folder | Deck |
|---|---|
| [`fpga-lab/`](fpga-lab/README.md) | FPGA lab deck for the 2026-12-03 STSF meeting (D1) |

## Format

A deck is `deck.md` with standard Marp front matter. It renders with stock
Marp (VS Code Marp extension, `marp-cli`) and opens in the site's Slides tool
(`tools/slides/`, see its README). Text that is not yet known is written
`[TO FILL: ...]`; no deck states an invented number. Mockups are labelled as
mockups, never as screenshots.

## Extend

Make `decks/<name>/deck.md`, a `resources.md` with the reading list, and a
README stating what is still `[TO FILL]`. Builder: the `deck` agent.
