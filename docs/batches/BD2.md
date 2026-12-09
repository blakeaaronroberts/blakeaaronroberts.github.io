# BD2: Block Diagram as a Workbench tab, typeset edge labels

Status: Review (branch `bd2`, not merged)

## Done
- Workbench tab `blocks` ("Block Diagram", before Slide), `?embed=1` storage under the embed prefix.
- Project ZIP part `diagram` (`diagram.json`, role diagram); an empty diagram is omitted; import review reads it.
- LaTeX edge labels typeset with the shared MathJax; SVG, PNG and project exports wait for it.

## Not done
- No browser scenarios run, no screenshots.
- `tools/shared/src/project.js` STORAGE_KEYS does not list the diagram (not my path); the import side keeps a local entry. Steward to add it.

## Unapproved on-screen strings
- Tab: "Block Diagram"
- Import review title: "Block diagram"; label "N blocks, N edges"
- Error status: "Could not open the Block Diagram section: ..."
- BD1 strings reused unchanged.
