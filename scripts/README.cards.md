# Card tree scripts

- `quarto run scripts/cards-check.js` checks `docs/cards/**/*.md` (body at most 250 words, required frontmatter, live `covers`/`needs`/`parent`, no covered file changed after `verified`; every `tools/*` directory, `tools/logic/*` module, `toys/*.qmd` and `toys/test` has a card, unless listed as `{path, reason}` in `scripts/cards-exempt.json`). Exit 1 with one line per problem.
- Also checked: `owner` (`shared` ok), `status` draft|approved, `stale-after` date (reported once past), role cards need `model`, `effort`, `paths`; a `covers` directory is allowed on role cards, and on skill cards only under `tools/` or `toys/`.
- `quarto run scripts/cards-check.js --diff <range> --role <role-id>` lists files changed in the git range outside that role card's `paths:` (leading `!` excludes). Report only; exit 1 if any.
- `quarto run scripts/cards-matrix.js` writes `docs/cards/MATRIX.md` from card frontmatter; `--check` fails if it is out of date.
- Tests: `quarto run scripts/test/cards.test.js` (fixture cards in a temp git repo).

Inputs: card frontmatter per `docs/cards/DESIGN.md`. No dependencies. A `verified` value that is not a commit in this clone (a batch name, a deleted branch) is reported as "cannot compare".
