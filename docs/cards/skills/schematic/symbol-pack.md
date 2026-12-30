---
id: skills/schematic/symbol-pack
kind: skill
owner: builder-editor
covers:
  - tools/schematic-editor/symbol-pack/MANIFEST.json
  - tools/schematic-editor/symbol-pack/VERSION
  - tools/schematic-editor/APPROVED.json
  - tools/schematic-editor/scripts/copy-symbol-pack.js
  - tools/schematic-editor/examples
needs: [skills/simulator/engine-pin, skills/checks]
verified: 229276cf
---

# Symbol pack and examples

**What it is.** The pinned symbol pack (one JSON per symbol) the Schematic Editor draws from, `APPROVED.json` (the registry list recorded with the pack tag, now `symbols-v0.6.1`, pack `symbols/0.6`), and the shipped sample circuits.

**Architecture.** `symbol-pack/` is written only by `scripts/copy-symbol-pack.js`; `MANIFEST.json` and `VERSION` record it. `examples/*.json` (with `.js` builders and `.svg`) are the samples `?open=examples/<file>` opens.

**Rules and gotchas.**
- Never edit `symbol-pack/` or `APPROVED.json` by hand; both are written by the copy script. A new pack comes from the pinned pack tag.
- Only approved elements in finished figures (role rule).
- The editor's own data stays in `annotations["schematic-editor"]`.
- `tex-needed.js` and `build-sample.js` in `scripts/` are maintenance helpers.

**Tests.** `quarto run tools/schematic-editor/test/run.js` (`manifests.test.js`)
