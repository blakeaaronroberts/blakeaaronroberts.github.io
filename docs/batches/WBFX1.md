# WBFX1: workbench tab bar polish

Blake (2026-12-11): tabs (Schematic Editor, Timing Diagram, Simulator, etc.) on the workbench navbar look fuzzy.
1. Favicons a hair bigger.
2. Selected tab: drop the fuzzy glow; something more subtle.
3. Font looks thin and pixelated in places; a designer should review. Decision: fix pixels now, font swap is a separate ux-designer plan.
4. Fuzziness vanishes when zoomed in: investigate whether the bar renders too small and tears pixels (sub-pixel sizes, transforms, font-size rounding).

Status: Review (branch wbfx1). Changed editor.css tab bar only; test tabbar.test.js. Cause: weight swap 400 to 600 + 2px inset rule + .9rem padding + antialiased smoothing.
