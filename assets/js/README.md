# assets/js

Browser ES modules. Plain files, no build step; the pages load them as they
are. Colours come from CSS properties (`--fig-*`), never literals.

## Shared

| File | Job | Used by |
|---|---|---|
| `figtools.js` | Numerics and plot style for computed figures | `projects/*/index.qmd` OJS cells |
| `embed-resize.js` | Resizes each `iframe[data-tool-embed]` to the height its tool asks for | `{{< tool >}}` pages |
| `toy-embed.js` | Toy page frame: imports `tools/shared/src/frame.js` to measure the navbar (`--ui-top`); with `?embed=1` inside an iframe adds class `toy-embedded` | every toy page |
| `beta-reporter.js` | Bug icon and debug-mode reporter in the navbar: right-click an element (or Alt+Shift+B on the focused one), write a note, open a prefilled GitHub issue. Makes no network call. Its text builders (`cssSelector`, `buildMarkdown`, `buildIssueUrl`) are pure and tested | `_includes/beta-reporter.html`, every page |
| `toy-select.js` | Gives every native `<select>` on a toy page the shared `ui-select` as its visible control; the native one stays as the model | toy pages |
| `toy-protocol.js` | The `toybench-v1` message protocol: `TOY_PROTOCOL`, `lifeBands`, `lifeNote` | Conway, Resonance Studio, Still Point, Playbench |

### figtools.js

```js
export function polyMul(a, b)  // coefficient arrays in DESCENDING powers
export function polyEval(p, z)
export function roots(p, iters = 500)
export function freqz(num, den, f, fs)
export function stepResponse(num, den, nSamples)
export function ellipK(k)
export function lowpassOrders(fp, fs_, fsamp, Ap, As)
export const midiToHz = (m, a4 = 440) => a4 * Math.pow(2, (m - 69) / 12);
export const centsError = (measured, target) => 1200 * Math.log2(measured / target);
export const palette    // roles read from --fig-*: background ink muted rule grid shade accent high flow highlight
export const plotStyle  // { fontFamily, fontSize: "13px", background, color, overflow }
export const linspace = (a, b, n) => ...
```

Use in a page:

```js
import {midiToHz, centsError, palette, plotStyle} from "../../assets/js/figtools.js"
```

Outside a browser (tests) the roles are `undefined`.

### embed-resize.js protocol

A tool page in an iframe posts `{ type: "tool-size", tool, height }`
(`tools/shared/src/embed.js`); only the iframe that sent it is resized, and
only its height changes.

## Toys

| Toy | Page | Modules |
|---|---|---|
| Conway's Game of Life | `toys/conway.qmd` (inline script) | `life-rules.js`, `life-patterns.js`, `life-observer.js`, `toy-protocol.js` |
| Resonance Studio | `toys/harmonic-loom.qmd` | `toys/harmonic-loom/`: `harmonic-loom.js` (page), `harmonic-engine.js`, `harmonic-surface.js`, `strings.js`; uses `toy-protocol.js` |
| Still Point | `toys/still-point.qmd` | `toys/still-point/`: `still-point.js`, `still-point-field.js`, `strings.js`; uses `toy-protocol.js` |
| Playbench | `toys/playbench.qmd` | `toys/playbench/`: `playbench.js`, `strings.js`; uses `toy-protocol.js`; hosts Conway and Resonance Studio in iframes |
| Aftercurrent | `toys/aftercurrent.qmd` | see below |
| Simulation History | `toys/history.qmd` | `life-rules.js` |
| Orbit Loom | `toys/orbit-loom.qmd` | inline; receives `toybench-v1` events |

### Aftercurrent module graph

```mermaid
flowchart TD
  A["aftercurrent.js<br/>page controller"] --> CAM["-camera.js"]
  A --> MOD["-model.js<br/>ranges, make, step, save, validate"]
  A --> DISP["-display.js"]
  A --> STO["-storage.js<br/>IndexedDB copies"]
  A --> AUD["-audio.js"]
  DISP --> PRB["-probe.js"]
  DISP --> MOD
  DISP --> ANA["-analysis.js<br/>fft, spectrum, rms"]
  W["-worker.js<br/>CPU solver, Web Worker"] --> MOD
  W --> ANA
  W --> ART["-art.js<br/>illustrative views"]
  W --> GPU["-gpu.js<br/>WebGL2 solver"]
  GPU --> SHD["-shade.js"]
```

The toys' protocol, tests and use are in [toys/README.md](../../toys/README.md).

## Extend

A new toy module goes here with its test in `toys/test/`. Keep the module free
of DOM where it can be, so Deno tests import it directly.

Toy on-screen strings: `toys/<toy>/strings.js`, edited through `strings.md` beside it (`scripts/README.strings.md`).
