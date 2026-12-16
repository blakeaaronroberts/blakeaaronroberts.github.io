---
title: BUG29
---

# BUG29

Blake's text (2026-12-16):

Blake (2026-12-16): shell light/dark mode is wrong, follower.js did not fix it. Do not patch; find the root cause in the shared shell module (one module reused by each tool) and fix there; retire follower.js. Also Timing Diagram with Light Canvas selected: controls too light, field backgrounds stay dark.

- Timing Diagram is not switching correctly when Light Canvas is selected in the theme rail option. The controls in the main diagram tool are too light and the fields backgrounds stay dark.
- Your new follower.js does not fix the shell light/dark mode issue. Let's not patch this, we need to figure out where it happened and fix the root.
  - Look at the shell module.
    - If you built this right, it should be one module that is reused for each tool, right?
    - Shouldn't be terribly difficult to dispatch a low-effort haiku looking for the bug.
