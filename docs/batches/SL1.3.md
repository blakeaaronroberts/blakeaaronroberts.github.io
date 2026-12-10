# SL1.3

Status: dispatched 2026-12-10 (builder-slides, sonnet, low), branch `sl13`.

Intent: browser scenario for the Slides drawer and editor paths that the SL1.2 DOM stub cannot exercise (open and close the Edit drawer, then destroy; no stray listeners or errors). Blake (2026-12-10): add the scenario.

SL1.3 finding: the Workbench (Figure Editor mount) leaves 12 listeners on page/window after Slides destroy(). Queued as FE-DESTROY after SCH2.
