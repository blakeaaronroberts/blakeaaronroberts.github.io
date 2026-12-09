
## Builder notes (tm4 branch)

Done: one editor (the drawn Diagram view) in the page, the dock and the Workbench; the Edit tab and the Timing "Truth table" tab are gone. Diagram and Source are icon tabs (`viewTabs`) in the page toolbar and, in the Workbench, in a `timingviews` toolbar group shown only on the Timing tab (`viewTabsRoot`). The truth-table controls are the Function section's "Cases" tab (`tools/figure-editor/src/function-cases.js`), driven by the unchanged `setupTruthTable`. "Convert to plain" is a lane-strip button (`op: "plain"`, shown only for a lane with `<...>`; one Undo step). `betaFeatures` now defaults to true.

Unapproved strings (Blake to approve): "Convert to plain" (and its title "Rewrite the lane as period 0.5, one character per half step"); "Diagram", "Source" (tab names, as before); "Cases" (Function tab); status "D is now plain: period 0.5, one character per half step."; "D cannot be converted: its period is not a whole number of half steps."

Not done / skipped: browser scenario `scenarios.truth` in tools/figure-editor/test/browser still clicks `[data-view="truth"]` and needs the Function > Cases tab instead (could not run a browser); dead `editing` branches in tools/timing/src/app.js are left for a cleanup batch. Decision for Blake: Function already has its own Truth table view, so "Cases" overlaps it; merge them later (needs the logic builder).
