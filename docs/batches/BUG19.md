# BUG19: Slides: figures, equations, circuits in the left pane; main window is highlighted Markdown (about 1/3, vertical) beside the slide.

Status: queued 2026-12-14, not dispatched. Role: builder-slides.

## Request (Blake, 2026-12-14)
- Slides
  - Move Figures and Equations and Circuits stuff into the left pane.
  - Only show the markdown and slide on the main window.
  - The markdown entry needs to inherit the code block class and have markdown highlighting
    - It should take up about 1/3rd of the main window and haev a vertical orientation. 
    - The slide itself should fill the rest. 
  -

## Builder report 2026-12-15
- Figures, Equations and circuits lists moved to a left pane (S.paneFigures). Work area: format bar, Markdown column (1fr) and slide (2fr).
- Markdown box: .code-entry textarea over a .code-entry highlight layer (src/mdhighlight.js). Strings added to strings.md and strings.js; strings.state.json not refreshed (run /updatestrings).
- Systems: domains.js WORKBENCHES.systems lists "slide"; a tab in both sets stays put (tabsOf, workbenchOf, workbench.js adjusted; outside owned paths, one-line brief widened).
- Tests written (mdhighlight.test.js, shell.test.js, domains.test.js); not run: no quarto/deno here.
