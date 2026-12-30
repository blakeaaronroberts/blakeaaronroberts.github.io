---
id: skills/shared/sv-input
kind: skill
parent: skills/shared
owner: builder-editor
covers:
  - tools/shared/src/svinput.js
  - tools/shared/src/svinput-panel.js
  - tools/shared/src/svjob.js
  - tools/shared/src/sv-worker.js
  - tools/shared/src/svlabels.js
  - tools/shared/src/svlayout.js
  - tools/shared/src/yowasp-cache.js
  - tools/shared/src/yowasp-fetch.js
  - tools/shared/svinput.css
  - tools/shared/scripts/copy-yowasp.js
  - tools/shared/src/sv/MANIFEST.json
needs: [skills/simulator/engine-pin, skills/checks]
verified: 229276cf
---

# SystemVerilog input

**What it is.** The panel and Worker that import SystemVerilog into a `circuit`: slang always, and the Yosys engine only when a module has `always_comb`, `always_ff` or `always_latch`. `mountSvInput(element, { onCircuit, onRefused })` is what a page mounts; the circuit analyzer is the first host.

**Architecture.** `svjob.js` `runImport` (applies `svlabels.js` port labels and `svlayout.js` spacing to each circuit); `sv-worker.js` runs the pinned importer in `src/sv/`; `yowasp-fetch.js` and `yowasp-cache.js` fetch the 17 MB engine on demand and keep it in Cache Storage, SHA-256 checked. The engine is written only by `scripts/copy-yowasp.js`.

**Rules and gotchas.**
- `onCircuit` receives a combinational module only; others go to `onRefused`.
- Ids and nets keep the SystemVerilog names; `c_out` is only drawn as $C_{out}$.
- Known limit: a large constant `case` whose default sits inside it is synthesised as a ROM and refused.
- Never edit `src/sv/` by hand.
- Plans: `tools/figure-editor/PLAN-sv.md`, `PLAN-sv-yosys.md`.

**Tests.** `quarto run tools/shared/test/run.js` (`svinput.test.js`, `sv/`); `quarto run tools/schematic-editor/test/run.js` (`svlabels`, `svlayout`)

- Code entry (CODE1): the source box is `.code-entry` (shared/shell.css, theme tokens only); `.svin-text` is a hook. Other source textareas (timing WaveDrom, SV in the Schematic Editor, analyze, slides, truth-table source) use the same class; a new one adds it.
