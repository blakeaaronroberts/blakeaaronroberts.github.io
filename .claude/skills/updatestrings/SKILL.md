---
name: updatestrings
description: Apply Blake's edits in tools/**/strings.md to the strings.js files. Use when Blake says /updatestrings or has edited a strings.md document.
---

# Update strings (STR1)

Run from the repository root. Read only the script output, not the documents.

1. `git pull origin main`, then branch (`strings-<date>`).
2. `quarto run scripts/strings.js`. "no changes": say so and stop.
3. Handle each entry:
   - **edited in document:** put the new text in the `strings.js` listed in the `strings.json` beside that document. Key is the export path (`STEP.sum`). Edit only the value.
   - **CONFLICT:** ask Blake with `AskUserQuestion` which text wins.
   - **changed, added or removed in code:** `quarto run scripts/strings.js --write` (keeps pending edits).
   - **rejected** (key added, deleted or repeated in a document): tell Blake; restore the key.
   - **slots differ warning:** every `{name}` slot in the code text must stay. Ask Blake.
4. Run the tests of each module touched (`quarto run <module>/test/run.js`). Failing tests that expect the old wording: update the expected string. Any other failure: stop and report.
5. `quarto run scripts/strings.js --accept`, then `quarto run scripts/test/strings.test.js`.
6. Commit the `strings.js` files, tests and the `strings.md`/`strings.state.json` files on the branch. Report changed keys (count per module) and ask Blake to merge.

This skill may edit any `strings.js`, whoever owns the module (Blake, 2026-12-13). Nothing else outside the `strings.md`/`strings.json`/`strings.state.json` files and the tests.
