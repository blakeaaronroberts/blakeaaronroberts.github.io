---
id: skills/simulator/engine-pin
kind: skill
owner: builder-model
covers:
  - tools/shared/src/sim/README.md
  - tools/shared/src/sim/MANIFEST.json
  - tools/shared/scripts/copy-model.js
  - tools/schematic-editor/MODEL_PIN.json
  - docs/HOW_TO_update_a_pinned_copy.md
needs: [skills/checks]
verified: 229276cf
---

# Engine pin

**What it is.** `tools/shared/src/sim/` is a pinned copy of the circuit-model simulator: `simulate(circuit, scenario, options) -> trace`, four levels `0 1 X Z`, zero delay by default, `{ delays: true }` for one unit per output. `describe(circuit)` lists simulated and unsimulated types.

**Architecture.** `MODEL_PIN.json` (the only place a tag is written: `tag` for the editors, `logic_tag` for the logic tools) feeds `scripts/copy-model.js`, which writes `sim/`, `sv/` and the test schemas, each with a `MANIFEST.json` of SHA-256 hashes. `src/manifest.js` verifies a manifest.

**Rules and gotchas.**
- Never edit a pinned folder by hand: a test fails on any changed file. Change circuit-model, Blake tags it, the Steward edits `MODEL_PIN.json`, re-copy.
- `copy-model.js` refuses a tag whose commit differs from the pin.
- New element models and format changes belong to circuit-model, with tests.
- `tools/simulator/src/log.js` is the site's own log; the pinned README names files that are not copied.
- Procedure: `docs/HOW_TO_update_a_pinned_copy.md`.

**Tests.** `quarto run tools/schematic-editor/test/run.js` (`manifests.test.js`); `quarto run tools/shared/test/run.js`
