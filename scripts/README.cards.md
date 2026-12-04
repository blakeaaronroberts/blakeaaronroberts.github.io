# Card tree scripts

- `quarto run scripts/cards-check.js` checks `docs/cards/**/*.md` (body at most 250 words, required frontmatter, live `covers`/`needs`/`parent`, no covered file changed after `verified`; every `tools/*` directory, `tools/logic/*` module, `toys/*.qmd` and `toys/test` has a card, unless listed as `{path, reason}` in `scripts/cards-exempt.json`). Exit 1 with one line per problem.
- `quarto run scripts/cards-matrix.js` writes `docs/cards/MATRIX.md` from card frontmatter; `--check` fails if it is out of date.
- Tests: `quarto run scripts/test/cards.test.js` (fixture cards in a temp git repo).

Inputs: card frontmatter per `docs/cards/DESIGN.md`. No dependencies.
