# toys/test

Deno tests for the toys' pure code, and Chrome checks for their pages.

| File | Kind | Covers |
|---|---|---|
| `run.js` | runner | `deno test` over this folder, read access to the repository: `quarto run toys/test/run.js` |
| `life-rules.test.js`, `life-patterns.test.js`, `life-observer.test.js` | unit | Conway rules, pattern detection, sightings |
| `harmonic-engine.test.js` | unit | Resonance Studio's synthesis maths |
| `toy-protocol.test.js` | unit | The `toybench-v1` messages |
| `still-point.test.js` | unit | Still Point's field |
| `aftercurrent.test.js`, `aftercurrent-camera.test.js`, `aftercurrent-colours.test.js`, `aftercurrent-experiments.test.js`, `aftercurrent-guide.test.js` | unit | Aftercurrent model, camera, token colours, experiments, guide |
| `toyuxb.test.js`, `toyux-c.test.js`, `uxfixb.test.js` | static | The pages use the shared controls, tooltips and tokens; no hard-coded colours |
| `aftercurrent-browser.js`, `aftercurrent-failures.js`, `aftercurrent-performance.js`, `aftercurrent-views.js`, `conway-browser.js` | Chrome | Need a full `quarto render` first; run directly with `quarto run toys/test/<file>` |

None of these run in CI. See [toys/README.md](../README.md).
