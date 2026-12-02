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
