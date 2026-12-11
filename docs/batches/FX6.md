# FX6: figures.test.js slide fixture key

Blake 2026-12-11: "Dispatch now" (deferred item from 2026-12-11 Messages).
Goal: `tools/figure-editor/test/figures.test.js:36` (`withSlide`) writes the slide under `annotations["schematic-editor"]`; the real key is `"figure-editor"` (`annotations.js:14`). Fix the fixture and add a test that uses the real key.
Status: dispatched to builder-editor (sonnet/low), worktree `../blakeaaronroberts.github.io-fx6`, branch `fx6`.
