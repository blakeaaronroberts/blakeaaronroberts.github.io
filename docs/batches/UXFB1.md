# UXFB1: Blake's review of the 38 baseline pictures (2026-12-30)

Result: 0 approved, 38 denied. The pictures were captured 2026-12-29, so re-check each
finding against the current site before fixing. Light pictures with no reason repeat
the dark one. No baseline is approved; check 29 stays skipped.

This feedback **supersedes** the earlier BD4 choice of one 247 px side pane width.

## Verbatim reasons

- adder-delay-dark: "The right tool pane is too wide. It should be only slightly wider than the tool icons. It should also be on the left side by default. The rest of this is a good start, but I'd like to see this developed more."
- adder-delay-light: "See dark mode reasons."
- analyze-dark: "There shouldn't be two \"type a...\" prompts on this page."
- analyze-light: "see dark mode reason"
- block-diagram-dark: "Same awkward tool pane issue. We need this to be the correct width on all tools. Only slightly wider than the icons. The horizontal tools at the top are a little beefy too. Let's make the entire UI only as big as it needs to be to support it's text/icons. Let's set a standardized margin across the whole site."
- doc-generator-dark: "This is a good start, but that brown is weird. Let's try a different accent color. Maybe the orange? Also, I was thinking that instead of having a bunch of text input fields in a column below, maybe we could have a switching system, like tabs or buttons, that change the persistent window to a different section where you can upload markdown, fiugres, enter text, etc. Let's make this a streamlined tool that is easy to use and understand."
- fsm-editor-dark: "Same tool pane issues. Also the horizontal pane has fields that are clipping out of the page. Maybe this is what's making the width weird on other pages??"
- function-lab-dark: "Let's use the orange bar and highlighted horizontal line like in the analyze-dark page for all of the \"type a...\" prompts. Also let's use that in more places. I like it."
- interface-definition-dark: "The checker in the selection pane is very awkward. The text is all wacked out. That \"Checker\" button has some strange alternate styling. I'm starting to wonder if this needs to go somewhere else entirely. Include this brainstorm in the document generator brainstorm. These tools should be unified."
- kmap-dark: "Let's wrap all these outputs up like we do in the systems tools into nice little boxes and highlights and unify the design with the system tools."
- md-to-latex-dark: "Same issue with the brown, but overall this is a nice start. Let's include this in the restyling brainstorm."
- number-systems-dark: "Same issue with weird text and banner style prompts. We only want the banners."
- requirements-dark: "See issues with interface definitions and other systems tools."
- schematic-editor-dark: "Corners should be rounded. Selection and tool panes seem to be glitching into the same side. Tool icons are right of export. Lots of problems here."
- setup-hold-dark: "The setup/hold line is not lined up with the rising edge. If the page is in dark mode, the timing diagram should be in dark mode. We need units and better formatting (latex) for the calculations. There seems to be something pushing the header down. The question mark is weirdly floating int he middle of the top horizontal bar."
- simulator-dark: "I'm going to need a rundown on this. I don't understand what I'm looking at."
- slides-dark: "Great start, but I'd like this to be more fully-featured. Give me all the marp functionality you can. I want o be able to change themes, layouts, etc. all from the UI. Make the code collapsed by default."
- solver-dark: "Same pane issues"
- timing-diagram-dark: "Timing diagram should be dark in dark mode."
- truth-table-dark: "clipping buttons in top bar and weird prompts"
- workbench-dark: "The orange border is clipping through the rounded shell. The panes have the same problems as everywhere else. If tabs are going to clip behind the split and embed buttons, there should be a way to get them back, or they should minimize to just an icon with a tooltip."

## Proposed batches (none dispatched)

1. UXFB1a shell (builder-editor): side pane just wider than its icons on every tool, tools on the left by default, slimmer top bar, one standard margin, no clipping (FSM top bar, truth table, Workbench tabs, orange border), rounded corners, Schematic pane mix-up. Includes the BD4 findings.
2. UXFB1b prompts and outputs (builder-logic): one banner-style "Type a..." prompt everywhere, one per page; boxed outputs as in the system tools.
3. UXFB1c dark mode and setup-hold: dark timing diagrams; setup/hold line alignment, units, LaTeX, header gap, question mark.
4. UXFB1d design brainstorm (ux-designer, spec only): accent colour (orange instead of brown), Doc Generator and Interface Definition unified with tabbed sections, Markdown-to-LaTeX restyle.
5. UXFB1e Slides (builder-slides): more Marp features in the UI (themes, layouts), code collapsed by default.
6. Owed to Blake: a short rundown of what the Simulator page is.

## Blake, 2026-12-30 (follow-up)

- The complaint is the icon strip that opens the selection pane, not the pane. Panes must scale to their content per tool; the top bar and icon strip stay persistent.
- REVFIX-E merges together with REVFIX-L, after its browser check.

## Status

UXFB1a: review stop 2026-12-30, branch uxfb1a f0178039. No new on-screen strings (tab tips reuse tab titles). Check 29 skipped.
