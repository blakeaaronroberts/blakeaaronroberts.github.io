---
id: skills/toys/conway
kind: skill
owner: builder-toys
covers:
  - toys/conway.qmd
  - assets/js/life-rules.js
  - assets/js/life-patterns.js
  - assets/js/life-observer.js
needs: [skills/toys/protocol, skills/checks]
verified: 229276cf
---

# Conway's Game of Life

**What it is.** The Life toy: a fixed-layout canvas world with pattern and automaton detection, aging and oscillation chances, population histograms and a history log. It emits a `life:generation` message to its parent after each step.

**Architecture.** The page and its drawing script are in `conway.qmd`. Pure rules in `assets/js/life-rules.js` (`nextLifeCell`, aging and oscillation probabilities), `life-patterns.js` (find patterns, automata), `life-observer.js` (sightings, timeline, histogram). Run history is kept in `sessionStorage` for `history.qmd`; a notice appears when storage is full.

**Rules and gotchas.**
- Posts the message only when embedded (`?embed=1`), to the parent, with `location.origin` as target.
- `--gol-*` properties map to `--role-*` and `--fig-dark-*` roles; never a literal colour.
- Page-only: history is per tab session, nothing is sent anywhere.
- Rules and patterns have unit tests; keep new logic in `assets/js/`.

**Tests.** `quarto run toys/test/run.js`; browser: `toys/test/conway-browser.js`
