# Toy embedding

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
