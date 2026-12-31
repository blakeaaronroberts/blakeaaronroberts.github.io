# Browser tests

Playwright tests: checks 1 to 29 are in `docs/batches/STAB1-checks.md`; 30 to 35 place, connect, rename, delete, undo and open in the Block Diagram, on its own page and in the Workbench tab; 36 covers its starter example, double-click rename, alignment guides and Ctrl+D; 37 covers the Slides Markdown box and Export; 38 covers the interface of an open arrow; 39 draws maths with every other host blocked; 51 converts, downloads and renames on the Markdown to LaTeX page; 60 runs a sequence in the State Machine, selects from a flag and closes a gap. 61 keeps arrows off open-arrow names in the system view. 90 keeps the dropdown arrow on the four form pages. 91 covers the Timing Diagram rail panes and 92 the Requirements shell (SHELL2). 100 to 106 (checks-tm5.js): the Workbench timing editor's edit options (TM5). Check 3 follows BDHOT1: Selection and the tool pane share a side and replace each other. They drive the Chrome already installed on this machine against the rendered site. The publish workflow does not run them.

Checks 40 to 50 cover merged work that was never tried in a browser: 40 and 41 the Workbench shell and split view, 42 Function Lab, 43 Workbench parity and Number Systems, 44 navbar, old addresses and analog import, 45 blocks, wires and states, 46 Slides, 47 the State Machine and Timing Diagram bars, 48 Timing Diagram cycles, 49 Doc Generator, 50 saved work and embeds. A check asserts what the batch asked for, so a failure can be a known fault.

## Run

```
quarto render
cd scripts/browser
npm ci --ignore-scripts        # once: playwright-core and @axe-core/playwright, no browser download
node run.js                    # all checks
node run.js 1 2 14             # some checks
node run.js --site <folder>    # another rendered site (default: ../../_site)
```

Prints PASS, FAIL or SKIP per page, then the failing check numbers. Exits non-zero on a failure. Read the text; open a picture only when check 29 fails.

## Pictures (check 29)

- `node run.js 29 --capture` writes one picture per tool page, light and dark, to `baselines/unapproved/`.
- `node run.js 29 --against unapproved` compares with those: a check that the pictures repeat.
- Approved pictures go in `baselines/approved/`, moved there only after Blake approves them. `node run.js 29` compares with these and skips a page that has none.
- More than 0.1% of pixels different is a failure; the new picture goes to `results/`.

`node_modules/`, `baselines/` and `results/` are not tracked.

## Files

| File | What it holds |
|---|---|
| `run.js` | The command: picks checks, prints results. |
| `checks.js` | The checks, by number. |
| `checks-merged.js` | Checks 40 to 50; `checks.js` adds them to its list. |
| `lib.js` | The page list, static server, Chrome launch, opening a page. |

Development packages, not part of the site: playwright-core 1.66.1 (Apache-2.0), @axe-core/playwright 4.14.1 and axe-core (MPL-2.0).

Check 24's bug report was a picture nobody opened; the check reads it as "one box placed, one arrow drawn".

The 19 pages leave out the two redirects (`figure-editor`, `figure-editor-beta`) and `specimen`.
