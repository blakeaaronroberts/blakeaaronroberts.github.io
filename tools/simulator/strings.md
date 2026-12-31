# simulator

## S

### `S.run`
Run

### `S.pause`
Pause

### `S.step`
Step

### `S.back`
Back

### `S.reset`
Reset

### `S.speed`
Speed

### `S.goto`
Go to t

### `S.go`
Go

### `S.speeds.0`
1 per s

### `S.speeds.1`
2 per s

### `S.speeds.2`
5 per s

### `S.speeds.3`
10 per s

### `S.speeds.4`
50 per s

### `S.delays`
Unit delays

### `S.filter`
Filter

### `S.outputs`
Show element outputs

### `S.copyLog`
Copy log

### `S.copyReport`
Copy report

### `S.saveLog`
Save log

### `S.withCircuit`
Include circuit in report

### `S.stimulus`
Stimulus

### `S.fill`
Fill

### `S.fillWith`
with

### `S.period`
period

### `S.apply`
Apply

### `S.clock`
Clock

### `S.hold`
Hold

### `S.openScenario`
Open scenario

### `S.saveScenario`
Save scenario

### `S.circuit`
Circuit

### `S.openCircuit`
Open circuit

### `S.inWorkbench`
Open in the Workbench

### `S.breakpoints`
Breakpoints

### `S.breakOn`
Break on

### `S.anyChange`
any change

### `S.set`
Set

### `S.none`
None set.

### `S.noCircuit`
No circuit loaded.

### `S.runNoCircuit`
Nothing to run: no circuit is loaded. Pick one from the Circuit list or open a circuit file.

### `S.noInputs`
The circuit has no input ports.

### `S.beforeRun`
Before the run. Press Step or Run.

### `S.copied`
Copied.

### `S.copyFailed`
Could not copy. Select the log and copy it by hand.

### `S.atEnd`
End of the run.

### `S.undo`
Undo

### `S.redo`
Redo

### `S.state`
Start state and forces

### `S.startState`
Start state

### `S.stateOf`
of

### `S.force`
Force

### `S.forceAt`
at

### `S.forceFrom`
from step

### `S.forceTo`
to step

### `S.addForce`
Add

### `S.clearState`
Not set

### `S.noState`
No start state or force set.

### `S.poke`
Poke

### `S.pokeTip`
Append a step with this input flipped, from the values at the playhead

### `S.noStateElements`
The circuit has no flip-flop or latch with stored state.

### `S.gridLabel`
Stimulus grid: one row per step, one column per input

### `S.logLabel`
Simulation log

### `S.waves`
Waveforms

### `S.waveZoomIn`
Zoom in

### `S.waveZoomOut`
Zoom out

### `S.waveFit`
Fit

### `S.waveLeft`
Pan left

### `S.waveRight`
Pan right

### `S.waveUp`
Move up

### `S.waveDown`
Move down

### `S.waveSignals`
Signals

### `S.waveNone`
No signals shown.

### `S.outputWave`
Waveforms

### `S.outputLog`
Simulation log

### `S.outputGrid`
Stimulus grid

### `S.title`
Simulator

### `S.transport`
Transport

### `S.logHeading`
Log

### `S.headIndex`
\#

### `S.headLabel`
Label

### `S.headDur`
Dur

### `S.fillInput`
Input to fill

### `S.fillPattern`
Pattern

### `S.clockPeriod`
Clock period in steps

### `S.startLevel`
Start level

### `S.forceLevel`
Force level

### `S.signal`
Signal

### `S.level`
Level

### `S.addStep`
Add a step after step {step}

### `S.addStepTip`
Add a step after this one

### `S.deleteStep`
Delete step {step}

### `S.deleteStepTip`
Delete this step

### `S.stepLabel`
Label of step {step}

### `S.stepDuration`
Duration of step {step}

### `S.cell`
{input}, step {step}: {level}

### `S.badCircuit`
Could not open that circuit: {error}

### `S.badCircuitFile`
Could not read that circuit: {error}

### `S.badScenario`
Could not open that scenario: {error}

### `S.cannotSimulate`
Cannot simulate: {error}

### `S.logError`
error: {error}

### `S.dropped`
{n} breakpoint(s) removed: the signal is no longer in the circuit.

### `S.stoppedAt`
Stopped at breakpoint: {what}, t={t}.

### `S.breakpointAt`
Breakpoint: {what}.

### `S.badTime`
Enter a time as a number.

### `S.position`
t={t}   step {step} of {last}   instant {instant} of {count}

### `S.earlier`
({n} earlier lines not shown; Copy log has them all)

### `S.startsAt`
{id} starts at {level}

### `S.startOf`
start state of {id}

### `S.forced`
{net} forced to {level}, steps {from} to {to}

### `S.forceOn`
force on {net}

### `S.removeEntry`
Remove the {what}

### `S.removeBreakpoint`
Remove the breakpoint on {signal}

## MODE

### `MODE.noInputs`
Add an input port in the Schematic to drive the circuit.

### `MODE.noStateElements`
Add a flip-flop or latch in the Schematic to give the circuit stored state.

## LOG

### `LOG.noModel`
note: {id} ({type}) has no simulation model; nothing drives its outputs.

### `LOG.circuitLine`
{schema}  circuit {circuit}  scenario {scenario}

### `LOG.sizeLine`
{signals} signals, {steps} steps, end t={end}

### `LOG.forced`
note: {net} is forced from step {from} to step {to}.

### `LOG.step`
-- step {index} (t={start} to {end})

### `LOG.noChange`
t={t}  no change

### `LOG.warning`
warning: {kind} in step {step}: {signals}

### `LOG.end`
-- end of run at t={end}

### `LOG.allSimulated`
Every element in this circuit simulates.

### `LOG.notSimulated`
Not simulated: {list}. Nothing drives their outputs.

### `LOG.notYet`
Not simulated yet in any circuit: {list}. A decoder wider than 1 bit is refused. A register file or SRAM shows its words in the log only when its params.trace is "words".
