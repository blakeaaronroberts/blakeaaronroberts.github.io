# Gameplan, 2026-12-10

**Where we are:** the editor core is extracted (`tools/shared/src/editor/`). Block Diagram, the new FSM editor and the new Interface editor run on it, and both new tools are registered. The Schematic Editor uses the core's camera, selection, gestures, store and keys, but not yet its pointer dispatch or exports. Embeddable workbenches (EMB1) are built. Everything is on local branches `ec1` and `emb1`; nothing is merged to `main`. Unit suites pass.

**Next:** on a machine with Quarto, run render, the SRI check and the 67 browser scenarios, then merge `ec1` and `emb1`. After that, finish the schematic migration and run the Canvas iframe test (EMB1.11).

**Later:** Engineering Requirement tool and Documentation Generator (need your documents or a rough draft), Send-to-block-diagram (needs a shared handoff change), TikZ site-wide.

**Known issues:** nothing rendered or browser-tested; about 40 new UI strings await approval; MathJax typeset checks were skipped (CDN blocked here); the FSM editor's `checkFsm` is a light check only.
