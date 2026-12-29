# FLAG1: adder flagship with a state machine demo

Blake, 2026-12-29: four-bit ripple-carry adder built from full adders, with a small sequential demo beside it. Demo chosen: serial adder (the same full adder reused each clock; carry is the state). Build starts after STAB1.

Readiness (2026-12-29, read-only): the FSM editor can carry the demo (133 tests pass, browser untested; no live state stepping, F23.4). `tools/logic/adder-delay` has delay formulas only, no adder circuit.

Steps:
1. Check the sample `examples/full-adder-levels.*` named in the handoff (unverified).
2. Full adder circuit, then four-bit ripple from four copies; test all 512 input cases.
3. Serial adder FSM file and tests.
4. Page with both side by side, noindex (site wiring is builder-site's).
5. Optional, hard: live state highlight (builder-editor).
