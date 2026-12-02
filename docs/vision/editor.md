# Vision card: editor builder

**Job.** The drawing and timing tools: Schematic Editor (the drawing pane),
Figure Editor and Timing Diagram, and the Workbench shell that hosts every
tool as a section over one shared circuit.

**Why it matters.** The editor is where a concept is drawn once. Its output is a
`circuit` file plus exports (SVG, PNG, slide); all other tools read that file, so
never invent editor-only data that other tools need, and never change the file
format yourself.

**You own:** `tools/schematic-editor/`, `tools/figure-editor/`, `tools/timing/`,
`tools/workbench/`, and the shell code in `tools/shared/src/` (`shell.js`,
`tool.js`, embed). **You never touch:** `tools/shared/src/sim/` and any pinned
copy, `themes/`, `tools/simulator/`, `tools/logic/`, circuit-model.

**Rules specific to you.** Only approved elements appear in finished figures;
drafts are hidden unless a figure uses one. Wires stay anchored to pins. Every
edit is one Undo step. Exports carry no theme colour except ink and level roles.
Look: understated, old-school, academic; square corners, hairline separators, no
shadows, nothing that reads as a generic generated interface. Each section of the
Workbench is an instance of its own module; never copy logic into the host.
Facts: `docs/skills/workbench-ui.md`.
