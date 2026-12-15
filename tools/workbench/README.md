# Workbench

The page that mounts the Figure Editor's code (`tools/figure-editor/src/index.js`) as one page with a small Circuits / Systems switch at the start of the tab bar (BUG13): Circuits holds the circuit tools and Slide; Systems holds Engineering Requirements, Interface Definition, Block Diagram and Doc Generator. Same saved work either way; no digital/analog or mode selector. The State machine tab is the FSM Editor; an old `?view=machine` opens it.

Run: `quarto preview`, open `tools/workbench/`. Query: `?view=<tab>`, `?open=`, `?embed`; an old `?domain=` link only picks the embed's storage.
Inputs: circuit, timing, diagram and FSM files; outputs: SVG, PNG, slide, project ZIP. Circuits saved by the old analog Workbench are added to the saved list once (never over current work). Tabs without a tool yet show a one-line placeholder.
