# toys

Small, self-contained browser toys. Each toy is one Quarto page here, with its
code and styles in `assets/js/` and `assets/css/`. Pages are unlisted and
`noindex` (`toys/_metadata.yml`); the navbar's Toys menu links them.

## Position and data flow

```mermaid
flowchart TD
  META["_metadata.yml<br/>noindex + css: tools/shared/frame.css"] --> PAGES
  subgraph PAGES["toys/*.qmd"]
    CW["conway.qmd"]
    RS["harmonic-loom.qmd<br/>(Resonance Studio)"]
    OL["orbit-loom.qmd"]
    SP["still-point.qmd"]
    AC["aftercurrent.qmd"]
    HI["history.qmd"]
    PB["playbench.qmd"]
  end
  PAGES -->|"script"| TE["assets/js/toy-embed.js<br/>frame + ?embed=1"]
  TE --> FR["tools/shared/src/frame.js"]
  PAGES --> JS["assets/js/ toy modules"]
  PAGES --> CSS["assets/css/ styles"]
  PB -->|"iframe ?embed=1"| CW
  PB -->|"iframe ?embed=1"| RS
  PB -->|"iframe ?embed=1"| OL
  CW -->|"life:generation<br/>(toybench-v1)"| PB
  PB -->|"forwards"| RS
  PB -->|"forwards"| OL
```

| Page | Toy |
|---|---|
| `conway.qmd` | Conway's Game of Life with pattern detection |
| `harmonic-loom.qmd` | Resonance Studio (audio synthesis and spectrum surface) |
| `orbit-loom.qmd` | Orbit Loom |
| `still-point.qmd` | Still Point (wave field) |
| `aftercurrent.qmd` | Aftercurrent (complex-lattice oscillator simulation; `_aftercurrent-guide.md` is its guide text) |
| `history.qmd` | Simulation History |
| `playbench.qmd` | Playbench: hosts Conway beside Resonance Studio or Orbit Loom, in iframes, and relays Conway's events |

Controls take the tools' look: the shared tooltip (`data-tip`) and drop-down
come from `tools/shared/src/` through `assets/js/toy-select.js`, which keeps
each page's native `<select>` as the model.

## Tests

```powershell
quarto run toys/test/run.js                       # all Deno tests in toys/test/
quarto run toys/test/aftercurrent-views.js        # the four projection views (after a full render)
quarto run toys/test/aftercurrent-browser.js      # Chrome checks (after a full render)
```

`run.js` runs `deno test` with read access to the repository. `*.test.js`
cover the model code (`life-rules`, `life-patterns`, `life-observer`,
`harmonic-engine`, `toy-protocol`, `still-point`, the Aftercurrent model,
camera, colours, guide, experiments) and the pages' use of the shared
controls (`toyuxb`, `toyux-c`, `uxfixb`). The files without `.test` in the name
(`*-browser.js`, `-failures.js`, `-performance.js`, `-views.js`) drive Chrome
and need a rendered site. **None of these run in CI.**

## Extend

A new toy: a `toys/<name>.qmd` page (loads `../assets/js/toy-embed.js`), its
module in `assets/js/`, a test in `toys/test/`, and a navbar entry in
`_quarto.yml`. Keep pure logic free of DOM so Deno can import it.

## Toy embedding

The toy pages remain usable independently. Embed one in a same-origin iframe
with `?embed=1` to hide the site navigation. Playbench is an example host.

The `toybench-v1` message protocol currently provides Conway generation data:
`{ protocol, type: "life:generation", generation, population, capacity, bands }`.
`bands` contains live-cell counts in eight left-to-right vertical bands. Conway
sends this to its parent after each simulation step. A host may forward it to
Resonance Studio; Studio accepts it only from its same-origin parent. The user
must enable Life music in Studio before it can play. The most populated band
selects a C-major note; ties use the leftmost band and an empty world is silent.
Playback is limited to 12 notes per second. No browser storage or server is
used to transmit the messages. When selected in Playbench, the same event drives
Orbit Loom's base multiplier linearly from 0.25 at zero population to 32 at
full capacity. Orbit accepts the event only from its same-origin parent.

Still Point accepts `{ protocol: "toybench-v1", type: "still-point:impulse",
x, y }` from its same-origin parent, with normalized coordinates from 0 to 1.
It sends `still-point:change` events to the parent for impulses, pause, resume
and clear; impulse events include `x` and `y`.

## Aftercurrent

Open `/toys/aftercurrent.html` on the rendered Quarto site. Append
`?backend=cpu` to force the worker solver or `?embed=1` to hide site navigation.
The worker uses WebGL2 float targets when available. Both paths require
OffscreenCanvas. Run `quarto run toys/test/run.js` for the model checks and
`quarto run toys/test/aftercurrent-browser.js` after a full render for Chrome.

Aftercurrent fills the area beneath the navbar by cropping a square field.
Tall views turn the lattice clockwise. Instruments → Fit grid restores the
entire domain. A and B show local phase, amplitude and recent real voltage.
The Vortex pair brush rotates the complex voltage around two opposite cores,
tapering the change to zero at the edge. Vortex ring starts with four pairs.

The visualization menu offers four illustrative mappings of the lattice
alongside Flow, Storm and Crystal. Electric Nebula and Liquid Electricity
advect 3,600 tracers with local phase current and its perpendicular.
Living Circuitry connects sampled neighbors along quantized phase gradients.
Mathematical Hallucination folds the field into eight mirrored sectors.
Projection views disable direct cell editing. Tracers and optical grain are
display effects and never enter measurements or snapshots. Run
`quarto run toys/test/aftercurrent-views.js` to check all four views.

The inputs are a seeded complex lattice, oscillator parameters, boundary
conditions, local drive weights, detuning and pointer or keyboard gestures.
Outputs include field images, dual probe traces, spectra, optional stereo
sonification, aggregate statistics and RMS separation for a fork. Global
measurements refresh periodically and hold their last value between samples.
The two audio oscillators track the absolute probe phase velocities with
smoothed gain and pitch. The speed control changes playback independently.

A version 1 JSON snapshot contains `name`, ISO `created`, numeric `version`
and `worlds` (one lattice or a synchronized pair). Each world stores preset
`id`, size `n`, `seed`, generator state `rng`, normalized time `t`, parameters
`p`, field display `view`, two integer `probes`, row-major interleaved real
and imaginary values `z`, and four `map` values per cell (unit disorder,
detuning, real and imaginary drive weights). Files resume paused. Histories
and audio sessions are transient. Named copies use local IndexedDB.

An embedded same-origin parent may send
`{protocol:"toybench-v1", type:"aftercurrent:impulse", x, y, strength}`.
Coordinates run from 0 to 1 starting at the top left. Optional strength
ranges from −3 to 3 and defaults to 1. Radius and phase use the current brush.
The toy replies to its parent with `{protocol:"toybench-v1",
type:"aftercurrent:change", action}` for run, pause, step and perturbation.
Perturbations include the tool and normalized x and y.
