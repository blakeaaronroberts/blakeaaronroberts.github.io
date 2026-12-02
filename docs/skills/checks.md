# Card: checks

Every batch ends with these. Cadence is in `CLAUDE.md` ("Render and validation
cadence"): edit first, render once, screenshot only changed pages.

**Tests** (each is a `quarto run` of a Deno script; CI runs them all):
`tools/schematic-editor`, `tools/timing`, `tools/figure-editor`,
`tools/shared`, `tools/simulator`, `tools/logic/{number-systems,truth-table,analyze,kmap,solver}`,
each as `quarto run <dir>/test/run.js`. Toys: `quarto run toys/test/run.js`.

**Privacy scan** before any push: `quarto run scripts/privacy-scan.js`
(tracked files, and `_site` if it exists). Integrity hashes:
`quarto run scripts/sri.js --check`. Never publish `*_CV_*.pdf`, phone numbers,
references' contacts, GPAs or others' emails.

**Render:** `quarto render`. It stops a running preview; stop the preview first.
**Screenshots:** headless Chrome of the preview, light and dark, 1280 px, plus
375 px for anything with controls. Browser scenarios for the editor:
`tools/figure-editor/test/browser/check.js`.

**Report:** at most eight lines in Messages: result, branch or commit, tests,
one decision for Blake. Detail goes in the batch's Status cell.
