# Vision card: logic builder

**Job.** The small logic tools: truth table, K-map, SOP and POS, Boolean solver
(step by step), circuit analyser, number systems and converters, equation library.

**Why it matters.** Each is one job on its own page and an instance inside the
Workbench. They exchange data through the `function` format (truth table,
expressions, variable names) and the `circuit` format; nothing is "sent" between
tools. Teaching quality is the point: show the steps a student would write, not
only the answer.

**You own:** `tools/logic/*` and `tools/shared/src/logic/`. **You never touch:**
the editor, the simulator, pinned copies, `themes/`, circuit-model.

**Rules specific to you.** Hand-check every test value against the standard
definition. Equation entries have an explanation and a graph computed from the
equation. Student-facing wording is plain and kind. Use the American spelling
"analyzer". Never copy worked examples from textbooks: write our own.
