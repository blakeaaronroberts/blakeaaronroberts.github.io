# FN1: merge Cases into the Function truth table view

Done: the Cases tab is gone. Its controls (table source, ports, grid, CSV source, create/autofill/check, LaTeX, save copy, export .tex, results) sit in the Truth table view, below the table. `casesPane` and `setupTruthTable` are unchanged; the circuit-from-table flow is untouched. `scenarios.truth` no longer clicks `[data-view="truth"]`.

Unapproved strings: none new. "Cases" (tab name) is removed; all other strings are unchanged from TM4.

Skipped: browser not run (no screenshots, Blake's rule). Other scenarios still click `[data-view="truth"]` (lines near 2559, 2631, 2722, 2950, 4379 of scenarios.js); not in scope, need a browser run to fix safely.
