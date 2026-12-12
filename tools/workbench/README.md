# Workbench

The page that mounts the Figure Editor's code (`tools/figure-editor/src/index.js`) as one of three domain workbenches: Digital, Analog, System.

Run: `quarto preview`, open `tools/workbench/`. A bare URL opens the remembered domain (default Digital); `?domain=digital|analog|system`, `?mode=comb|seq`, `?view=<tab>`, `?open=`.
Inputs: circuit, timing, diagram and FSM files; outputs: SVG, PNG, slide, project ZIP. Tabs without a tool yet show a one-line placeholder.
