---
title: BUG32
---

# BUG32

Blake (2026-12-16): In the logic tools, everything is still in dark mode. In the schematic editor, everything but the canvas is still dark. Systems tools are all still dark. When you flip the site slider, the canvas and the very top site navigation go light and everything else stays dark.

BUG29 (merged) added a setter in tools/shared/src/theme.js and passed only headless tests. Fix the root: one shared module, no patches.
