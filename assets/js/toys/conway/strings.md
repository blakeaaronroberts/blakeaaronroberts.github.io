# conway

## S

### `S.controls.show`
Show controls

### `S.controls.minimize`
Minimize controls

### `S.button.pause`
Pause

### `S.button.resume`
Resume

### `S.button.showOnBoard`
Show on board

### `S.stability.chaotic`
Chaotic

### `S.stability.stable`
Stable

### `S.stability.settling`
Settling

### `S.notice.generation`
{name} · generation {generation}

### `S.notice.unavailable`
{name} · last-seen location unavailable after resize

### `S.notice.current`
{name} · current match, generation {generation}

### `S.notice.lastSeen`
{name} · last seen in generation {generation}

### `S.notice.historyUnavailable`
Session history unavailable.

### `S.observed.seen`
First matched at generation {first}; last matched at generation {last}, near row {row}, column {column}. {sightings} sightings in this run.

### `S.observed.unknown`
Unknown

### `S.observed.none`
Not observed in this simulation.

### `S.kind.Still life`
Still life

### `S.kind.Oscillator`
Oscillator

### `S.kind.Spaceship`
Spaceship

### `S.kind.Methuselah`
Methuselah

### `S.kind.Gun`
Gun

### `S.kindHeading.Still life`
Still lifes

### `S.kindHeading.Oscillator`
Oscillators

### `S.kindHeading.Spaceship`
Spaceships

### `S.kindHeading.Methuselah`
Methuselahs

### `S.kindHeading.Gun`
Guns

### `S.pattern.period`
{kind} · Period {period}

### `S.pattern.starting`
{kind} · Starting form

### `S.pattern.matches`
Matches in the current generation:

### `S.pattern.requires`
Automata recognition requires the Moore neighborhood and 0% oscillation.

### `S.pattern.now`
{count} now

### `S.pattern.unavailableNow`
Unavailable now

### `S.pattern.observed`
Observed

### `S.pattern.notObserved`
Not observed

### `S.pattern.count`
{seen} · {current} · {sightings} sightings

### `S.pattern.countLabel`
{seen}; {current}; {sightings} sightings

### `S.world.noPopulation`
Population history is not available for this older run.

### `S.world.noPopulationLabel`
Population history unavailable

### `S.world.populationNote`
Generations 0–{generations}; population 0–{max}. Sampling interval: {stride} generation(s).

### `S.world.populationLabel`
Population over generations 0 to {generations}, from 0 to {max} living cells

### `S.world.noAutomata`
Automata history is not available for this older run.

### `S.world.noneObserved`
No automata have been observed in this run.

### `S.world.lowerBound`
For older runs, ≥ marks a lower bound from retained events and snapshots.

### `S.world.timeline`
Generations 0–{generations}.{truncated}

### `S.world.truncated`
\sEarlier events were discarded; unknown intervals are blank.

### `S.world.scale`
{name} · scale 0–{max}

### `S.world.chartLabel`
{name} matches over generations 0 to {generations}; scale 0 to {max}. Exact recorded changes follow in the event log.

### `S.world.currentRun`
Current run ({number})

### `S.world.run`
Run {number}

### `S.world.typesObserved`
{count} automata types observed

### `S.world.historyUnavailable`
Automata history unavailable

### `S.world.summary`
Generation {generation} · Living cells {living} · Peak {peak} · {seen}

### `S.world.recognition`
Automata recognition

### `S.world.matched`
Generation {generation}: {name} · {count} matched

### `S.world.resumed`
Generation {generation}: recognition resumed

### `S.world.unavailable`
Generation {generation}: recognition unavailable

### `S.world.showing`
Showing {start}–{end} of {total} changes.{truncated}

### `S.world.logTruncated`
\sEarlier changes were discarded to limit storage.

### `S.world.noChanges`
No automata changes recorded for this run.

### `S.patterns.block.name`
Block

### `S.patterns.block.description`
Four living cells form a square that remains unchanged in an undisturbed grid.

### `S.patterns.beehive.name`
Beehive

### `S.patterns.beehive.description`
Six living cells form a still life with an empty center.

### `S.patterns.loaf.name`
Loaf

### `S.patterns.loaf.description`
Seven living cells form an asymmetric still life.

### `S.patterns.boat.name`
Boat

### `S.patterns.boat.description`
Five living cells form a small still life.

### `S.patterns.tub.name`
Tub

### `S.patterns.tub.description`
Four living cells surround an empty center and remain unchanged in an undisturbed grid.

### `S.patterns.blinker.name`
Blinker

### `S.patterns.blinker.description`
Three living cells alternate between a horizontal and a vertical line every generation.

### `S.patterns.toad.name`
Toad

### `S.patterns.toad.description`
Six living cells alternate between two shapes, returning to the starting shape every two generations.

### `S.patterns.beacon.name`
Beacon

### `S.patterns.beacon.description`
Two groups of cells alternate between six and eight living cells every two generations.

### `S.patterns.pulsar.name`
Pulsar

### `S.patterns.pulsar.description`
A symmetric oscillator returns to its starting state every three generations.

### `S.patterns.pentadecathlon.name`
Pentadecathlon

### `S.patterns.pentadecathlon.description`
This oscillator returns to its starting state after fifteen generations.

### `S.patterns.glider.name`
Glider

### `S.patterns.glider.description`
Five living cells cycle through four phases, moving one cell diagonally every four generations on an undisturbed grid.

### `S.patterns.lwss.name`
Lightweight spaceship

### `S.patterns.lwss.description`
A spaceship that moves two cells horizontally or vertically every four generations.

### `S.patterns.mwss.name`
Middleweight spaceship

### `S.patterns.mwss.description`
A spaceship that moves two cells horizontally or vertically every four generations.

### `S.patterns.hwss.name`
Heavyweight spaceship

### `S.patterns.hwss.description`
A spaceship that moves two cells horizontally or vertically every four generations.

### `S.patterns.r-pentomino.name`
R-pentomino

### `S.patterns.r-pentomino.description`
This five-cell starting form evolves for 1,103 generations before stabilizing in an unbounded world.

### `S.patterns.diehard.name`
Diehard

### `S.patterns.diehard.description`
This seven-cell starting form dies out after 130 generations in an unbounded world.

### `S.patterns.acorn.name`
Acorn

### `S.patterns.acorn.description`
This seven-cell starting form evolves for 5,206 generations before stabilizing in an unbounded world.

### `S.patterns.gosper-gun.name`
Gosper glider gun

### `S.patterns.gosper-gun.description`
A stationary source emits a glider every 30 generations in an unbounded world.

### `S.patterns.simkin-gun.name`
Simkin glider gun

### `S.patterns.simkin-gun.description`
A stationary source emits a glider every 120 generations in an unbounded world.
