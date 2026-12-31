# fsm-editor

## STRINGS

### `STRINGS.select`
Select

### `STRINGS.state`
State

### `STRINGS.arc`
Arc

### `STRINGS.undo`
Undo

### `STRINGS.redo`
Redo

### `STRINGS.remove`
Delete

### `STRINGS.open`
Open

### `STRINGS.saveProject`
Save project

### `STRINGS.saveJson`
Save file

### `STRINGS.hintSelect`
Choose State, then click the canvas to place a state. Drag a state to move it. Choose Arc, then drag from one state to another.

### `STRINGS.hintState`
Click the canvas to place a state.

### `STRINGS.hintArc`
Drag from one state to another to join them. Drop on the same state for a loop.

### `STRINGS.none`
Nothing selected. Select a state or an arc to edit it.

### `STRINGS.tooClose`
Too close to another state.

### `STRINGS.startArc`
Start the arc on a state.

### `STRINGS.copy`
Copy

### `STRINGS.paste`
Paste

### `STRINGS.tables`
Tables

### `STRINGS.stateEncoding`
State encoding

### `STRINGS.stateTransitions`
State transitions

## OUTPUT_STRINGS

### `OUTPUT_STRINGS.title`
Output

### `OUTPUT_STRINGS.copy`
Copy

### `OUTPUT_STRINGS.download`
Download

### `OUTPUT_STRINGS.png`
PNG

### `OUTPUT_STRINGS.schematic`
Open in schematic

### `OUTPUT_STRINGS.workbench`
Open in Workbench

### `OUTPUT_STRINGS.replaceTiming`
Replace the Timing Diagram's current diagram with this run?

### `OUTPUT_STRINGS.timing`
Open in Timing Diagram

### `OUTPUT_STRINGS.exportAll`
Export all (ZIP)

### `OUTPUT_STRINGS.sequence`
Input sequence

### `OUTPUT_STRINGS.sequenceHint`
One 0 or 1 per input in each cycle, for example 1011.

### `OUTPUT_STRINGS.timingHead`
Timing

### `OUTPUT_STRINGS.copied`
Copied.

### `OUTPUT_STRINGS.noClipboard`
This browser would not copy.

### `OUTPUT_STRINGS.noSequence`
Type an input sequence first, for example 1011.

### `OUTPUT_STRINGS.noStorage`
This browser would not keep the hand-off.

### `OUTPUT_STRINGS.timingReplaced`
The Timing Diagram now shows this run.

## PANE_STRINGS

### `PANE_STRINGS.machine`
Machine

### `PANE_STRINGS.options`
Options

### `PANE_STRINGS.removing`
Removing states

### `PANE_STRINGS.onRemove`
Connected transitions

### `PANE_STRINGS.onRemoveDelete`
Delete them

### `PANE_STRINGS.onRemoveReconnect`
Keep, reconnect to a state

### `PANE_STRINGS.onRemoveAsk`
Ask each time

### `PANE_STRINGS.reconnectTo`
Reconnect to

### `PANE_STRINGS.askRemove`
Delete the transitions connected to\s

### `PANE_STRINGS.encoding`
Encoding

### `PANE_STRINGS.tables`
Tables

### `PANE_STRINGS.equations`
Equations

### `PANE_STRINGS.source`
Source

### `PANE_STRINGS.derived`
Derived

### `PANE_STRINGS.tableSource`
Table is now the source.

### `PANE_STRINGS.equationSource`
Equations are now the source.

### `PANE_STRINGS.overwriteTables`
Overwrite typed tables?

### `PANE_STRINGS.overwriteEquations`
Overwrite typed equations?

### `PANE_STRINGS.stateTable`
State table

### `PANE_STRINGS.transitionTable`
Transition table

### `PANE_STRINGS.raw`
Raw

### `PANE_STRINGS.minimized`
Minimized

### `PANE_STRINGS.fixes.dontcare`
Don't care

### `PANE_STRINGS.fixes.stay`
Stay in state

### `PANE_STRINGS.fixes.reset`
Go to reset

### `PANE_STRINGS.fixOf`
Inputs left out of\s

### `PANE_STRINGS.fixed.dontcare`
The inputs left out of # are now don't cares.

### `PANE_STRINGS.fixed.stay`
\# now stays for the inputs left out.

### `PANE_STRINGS.fixed.reset`
\# now goes to the reset state for the inputs left out.

### `PANE_STRINGS.newArc`
\sThe new arc's outputs are 0.

### `PANE_STRINGS.disagree`
The arcs disagree on the outputs of these states, so set them:\s

### `PANE_STRINGS.bits`
State bits

### `PANE_STRINGS.stayOn`
Unspecified inputs are set to Stay in state, so none can be a don't care.

### `PANE_STRINGS.marksGone`
The don't cares are now transitions.

### `PANE_STRINGS.srBoth`
S and R of # would both be 1

### `PANE_STRINGS.notChanged`
; the equation was not changed.

### `PANE_STRINGS.tablesWait`
Tables need a readable machine:\s

### `PANE_STRINGS.equationsWait`
Equations need a complete machine:\s

## RUN_STRINGS

### `RUN_STRINGS.title`
Run

### `RUN_STRINGS.sequence`
Input sequence

### `RUN_STRINGS.start`
Start

### `RUN_STRINGS.step`
Step

### `RUN_STRINGS.back`
Back

### `RUN_STRINGS.reset`
Reset

### `RUN_STRINGS.stop`
Stop

### `RUN_STRINGS.hint`
One 0 or 1 per input in each cycle, for example 1011.

### `RUN_STRINGS.noSequence`
Type an input sequence first, for example 1011.

### `RUN_STRINGS.end`
End of the sequence.

### `RUN_STRINGS.cycle`
Cycle

### `RUN_STRINGS.state`
State

### `RUN_STRINGS.next`
Next

### `RUN_STRINGS.caption`
Cycles so far

## UI

### `UI.sv`
SystemVerilog

### `UI.steps`
Worked steps

### `UI.eqTex`
Equations, LaTeX

### `UI.tabTex`
Tables, LaTeX

### `UI.csvState`
State table, CSV

### `UI.csvTrans`
Transition table, CSV

### `UI.eqImage`
Equations, image

### `UI.tabImage`
Tables, image

### `UI.timing`
Timing

### `UI.circuit`
Circuit

### `UI.either`
- (either)

### `UI.moore`
Moore

### `UI.mealy`
Mealy

### `UI.binary`
Binary

### `UI.gray`
Gray

### `UI.oneHot`
One-hot

### `UI.user`
User

### `UI.type`
Type

### `UI.resetState`
Reset state

### `UI.encoding`
Encoding

### `UI.label`
Label

### `UI.expression`
Expression

### `UI.patterns`
Input patterns

### `UI.stateHead`
State {id}

### `UI.name`
Name

### `UI.code`
Code

### `UI.arcHead`
Arc {from} to {to}

### `UI.condition`
Condition

### `UI.curve`
Curve

### `UI.machine`
Machine

### `UI.inputs`
Inputs

### `UI.outputs`
Outputs

### `UI.statePlaced`
State placed.

### `UI.noMachine`
This project has no state machine in it.

### `UI.opened`
Opened {name}.

### `UI.openFailed`
Could not open {name}: {message}

### `UI.downloaded`
Downloaded {name}.

### `UI.arcAdded`
Arc added.

### `UI.editorLabel`
State machine editor

### `UI.states`
States

### `UI.emptyTitle`
Empty state machine

### `UI.emptyHint`
Add a state with the State tool, then click the canvas.

### `UI.count`
States {n}

### `UI.keysDo`
Click a state or an arc

### `UI.keysResult`
Select it; the Selection pane edits it

### `UI.stateRemoved`
State removed.

### `UI.arcRemoved`
Arc removed.

### `UI.connectMiss`
Drop the arc on a state.

### `UI.storageFailed`
Could not save to this browser.

### `UI.noOutput`
There is no output "{item}".

### `UI.clockEdge`
Clock edge

### `UI.rising`
Rising

### `UI.falling`
Falling

### `UI.reset`
Reset

### `UI.sync`
Synchronous

### `UI.async`
Asynchronous

### `UI.resetLevel`
Reset level

### `UI.activeHigh`
Active high

### `UI.activeLow`
Active low

### `UI.unused`
Unused states

### `UI.goReset`
Go to reset

### `UI.dontCare`
Don't care

### `UI.flipflop`
Flip-flop

### `UI.unlisted`
Unspecified inputs

### `UI.flag`
Flag

### `UI.stay`
Stay in state

### `UI.stateCol`
State

### `UI.next`
Next

### `UI.cleared`
Cleared.

### `UI.notMachine`
This is not a state machine: {message}
