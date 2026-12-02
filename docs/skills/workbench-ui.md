# Card: Workbench and editors

- **Layout:** `tools/workbench` (host with Figure, Function, SystemVerilog and
  Algebra sections, one shared circuit, one Export menu); `tools/schematic-editor`;
  `tools/figure-editor`; `tools/timing`; logic modules in `tools/logic/*`;
  shared code in `tools/shared/src` (`tool.js` interface 1: how a module mounts).
- **Modularity (Blake):** every module is one instance of its tool; the host
  never copies logic. Truth tables, K-maps, analysers and the solver are reused
  wherever they appear.
- **Colour and type:** theme roles only (`$role-*`, `--role-*`, `--fig-*`),
  never a literal colour; figures use the universal theme.
- **Look (Blake, 2026-12-02):** understated, old-school, academic, tech-forward;
  square corners, hairline separators, no shadows; when in doubt, the original
  style over the newer Toys one; nothing that reads as a generic generated UI.
- **Strings:** new on-screen text is unapproved until Blake approves it; list
  new strings in your Status cell.
- **Circuit file:** `circuit/0.4` schema; a symbol pack is pinned
  (`symbols-v0.5.2`); see `docs/HOW_TO_update_a_pinned_copy.md`.
