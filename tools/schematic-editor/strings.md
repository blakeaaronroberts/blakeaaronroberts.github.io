# schematic-editor

## MSG

### `MSG.customRegionsMovedBy`
Custom (regions moved by hand)

### `MSG.dividerBetweenAnd`
Divider between {first} and {second}

### `MSG.node`
Node\s

### `MSG.nodes`
Nodes\s

### `MSG.undone`
Undone.

### `MSG.redone`
Redone.

### `MSG.notTypesetYet`
not typeset yet

### `MSG.notDrawn`
Not drawn: {labelProblems}.

### `MSG.labelStyleChanged`
Label style changed.

### `MSG.addedALabel`
Added a label.

### `MSG.labelChanged`
Label changed.

### `MSG.blockChanged`
Block changed.

### `MSG.blockEnlargedForPins`
Block changed. The size was raised to {width} by {height} modules: the pins need the room.

### `MSG.portChanged`
Port changed.

### `MSG.aLabelNeedsSome`
A label needs some text; delete it to remove it.

### `MSG.solderDotAdded`
Solder dot added: the junction is connected.

### `MSG.solderDotRemoved`
Solder dot removed: the crossing paths are separate.

### `MSG.netLabelPlacementChanged`
Net label placement changed.

### `MSG.levelTagPlacementChanged`
Level tag placement changed.

### `MSG.netLabelSet`
Net label {label} set.

### `MSG.netLabelCleared`
Net label cleared.

### `MSG.arrowheadsRemoved`
Arrowheads removed.

### `MSG.arrowheadsSet`
Arrowheads set.

### `MSG.busMarkSet`
Bus mark set.

### `MSG.busMarkRemoved`
Bus mark removed.

### `MSG.labelCancelled`
Label cancelled.

### `MSG.mirroredVertically`
Mirrored vertically.

### `MSG.mirrored`
Mirrored.

### `MSG.notMirroredTheSymbol`
Not mirrored: {refused}. The symbol pack does not mark {them} mirrorable.

### `MSG.wiresThatNoLonger`
\sWires that no longer cross lost their solder dot.

### `MSG.selectModuleToOpen`
Select a module's block to open it.

### `MSG.couldNotOpen`
Could not open {id}: {message}.

### `MSG.openedModuleInside`
Opened {id}: the inside of module {name}. Back returns to {parent}.

### `MSG.couldNotGoBack`
Could not go back: {message}.

### `MSG.pinsNowMatchPorts`
\sThe pins of {blocks} now match the module's ports ({ids}).

### `MSG.backToModuleChanged`
Back to {back}. Module {name} changed; one Undo takes back every change made inside it.{pins}

### `MSG.backTo`
Back to {back}.

### `MSG.aModuleCannotContain`
A module cannot contain itself.

### `MSG.containsSoItCannot`
{name} contains {inside}, so it cannot go inside it.

### `MSG.selectOneOrMore`
Select one or more wires or elements first.

### `MSG.themeLacksLevelColour`
This theme has no colour for level {level}.

### `MSG.levelSetOn`
Level {level} ({name}) set on {noun}.

### `MSG.levelCleared`
Level cleared.

### `MSG.recalculateTimingToUpdate`
{message} Recalculate timing to update computed levels.

### `MSG.levelFor`
Level for {name}

### `MSG.unset`
Unset

### `MSG.addPortOrWireForLevel`
Add a port or wire to set its level.

### `MSG.couldNotTypesetNode`
Could not typeset node names: {message}

### `MSG.nodeNoLongerAvailable`
The node is no longer available.

### `MSG.inCycle`
{name}: {level} in Cycle {selectedFrame}.

### `MSG.partsSnapToHalf`
Parts snap to half a module.

### `MSG.partsSnapToWhole`
Parts snap to a whole module.

### `MSG.placedArrowKeysMove`
Placed {id}. Arrow keys move it; R rotates.

### `MSG.placingClickToPlace`
Placing {type}: click to place (Shift keeps placing), R rotates, Esc cancels.

### `MSG.hintDiagonalOnShort`
diagonal legs on: 45-degree steps, Alt for any angle; D turns them off

### `MSG.horizontalAndVerticalD`
horizontal and vertical; D turns diagonal legs on

### `MSG.wireClickToAdd`
Wire: click to add corners ({horizontalAndVerticalD}). Click a pin, junction or wire to finish; click twice or press Enter to end here; Esc cancels.

### `MSG.addedWire`
Added wire {id}.

### `MSG.aWireNeedsSome`
A wire needs some length.

### `MSG.couldNotAddWire`
Could not add the wire: {message}

### `MSG.onNet`
\son net {label}

### `MSG.placedPort`
Placed port {id}{label}.

### `MSG.portLabel`
Port label

### `MSG.netLabel`
Net label

### `MSG.netLabelChanged`
Net label changed.

### `MSG.elementLabel`
Element label

### `MSG.label`
Label

### `MSG.solderDotAddedCrossing`
Solder dot added: crossing wires are connected.

### `MSG.selectClickOrDrag`
Select: click or drag a box; drag to move.

### `MSG.theElementsPaneBelongs`
The Elements pane belongs to the Schematic view.

### `MSG.elementsChooseAPart`
Elements: choose a part to place it.

### `MSG.hintDiagonalIsOn`
diagonal legs are on (D turns them off)

### `MSG.hintDiagonalIsOff`
legs are horizontal and vertical (D turns diagonal legs on)

### `MSG.wireClickAPin`
Wire: click a pin, junction, wire or empty grid point to start; {legs}.

### `MSG.diagonalLegsTurnedOn`
Diagonal legs on: the wire tool draws straight legs at 45-degree steps (Alt for any angle). D turns them off.

### `MSG.diagonalLegsTurnedOff`
Diagonal legs off: every leg is horizontal or vertical.

### `MSG.portClickAPoint`
Port: click a point, a pin tip or a wire end.

### `MSG.labelToolHint`
Label: click where the label goes.

### `MSG.solderDotToolHint`
Solder dot: click the crossing to connect its wires.

### `MSG.rotated`
Rotated {elements}.

### `MSG.linkSwitchesSelectExactly`
Link switches: select exactly two switches.

### `MSG.mechanicalLinkRemoved`
Mechanical link between {a} and {b} removed.

### `MSG.mechanicalLinkAdded`
{a} and {b} are mechanically linked.

### `MSG.deleted`
Deleted {n}.

### `MSG.copiedSelection`
Copied {elements} and {wires}.

### `MSG.pasted`
Pasted.

### `MSG.newFigureStarted`
New: the figure and the timing diagram are cleared (Undo brings the figure back).

### `MSG.savedJson`
Saved {id}.json.

### `MSG.notExported`
Not exported: {message}

### `MSG.andMoreProblems`
\s(and {more} more)

### `MSG.notExportedProblems`
Not exported: {problems}{more}.

### `MSG.exportedStepsItNeeds`
Exported {name}: {steps} steps; it needs {id}.sv beside it.

### `MSG.exported`
Exported {name}.

### `MSG.chooseSvgOrPng`
Choose SVG or PNG.

### `MSG.zipExportIsPart`
ZIP export is part of the Workbench.

### `MSG.roomForOneModule`
There is room for one module at this width.

### `MSG.noCyclesYet`
No cycles yet.

### `MSG.dividersReset`
Dividers back to the layout's defaults.

### `MSG.levelColoursAreBack`
Level colours are back to the theme's defaults.

### `MSG.cycleCaptured`
Captured "{name}" (cycle {selectedFrame}) from the current levels.

### `MSG.cycleUpdated`
Cycle "{name}" now holds the current levels.

### `MSG.nameOfThisCycle`
Name of this cycle

### `MSG.renamedTo`
Renamed to "{name}".

### `MSG.cycleDeleted`
Cycle deleted.

### `MSG.noCyclesToExport`
There are no cycles yet.

### `MSG.timingDiagrams`
timing diagrams

### `MSG.exportedAs`
Exported {count} {what} as {format}.

### `MSG.noCyclesCapture`
There are no cycles yet: set the levels and press Capture cycle.

### `MSG.exportedCyclesOneSlide`
Exported {id} and .png: {count} cycles on one slide, SVG and PNG.

### `MSG.backToThePack`
Back to the pack's default theme.

### `MSG.circuitOf`
Circuit of {id}.

### `MSG.timingDiagramOf`
Timing diagram of {id}.

### `MSG.timingDiagram`
timing diagram

### `MSG.truthTableOf`
Truth table of {id}.

### `MSG.kMapOfOutput`
K-map of ${output}$ in {id}.

### `MSG.slideOf`
Slide of {id}.

### `MSG.systemverilog`
SystemVerilog

### `MSG.kMapLatexOf`
K-map LaTeX of {output}

### `MSG.andMoreCount`
\s(and {count} more)

### `MSG.testbench`
Testbench

### `MSG.verilogAssign`
Verilog assign

### `MSG.functionFile`
Function file

### `MSG.markdownTable`
Markdown table

### `MSG.latexTable`
LaTeX table

### `MSG.latexEquations`
LaTeX equations

### `MSG.csvTable`
CSV table

### `MSG.aKMapShows`
A K-map shows 2 to 4 inputs; this design has {n}.

### `MSG.slideSectionMissing`
The Slide section is not on this page.

### `MSG.circuit`
Circuit

### `MSG.timingDiagramName`
Timing diagram

### `MSG.truthTable`
Truth table

### `MSG.slide`
Slide

### `MSG.data`
Data

### `MSG.title`
Title

### `MSG.author`
Author

### `MSG.rememberOnThisDevice`
Remember on this device

### `MSG.course`
Course

### `MSG.date`
Date

### `MSG.description`
Description

### `MSG.includeLayoutAndView`
Include layout and view settings

### `MSG.includeEarlierSaves`
Include earlier saves

### `MSG.schematic`
Schematic

### `MSG.thisView`
This view ({what})

### `MSG.allCycles`
All cycles ({n})

### `MSG.format`
Format

### `MSG.png300Dpi`
PNG, 300 dpi

### `MSG.slides`
Slides

### `MSG.thisSlide`
This slide

### `MSG.oneSlidePerCycle`
One slide per cycle ({n})

### `MSG.notIncluded`
Not included: {skipped}.

### `MSG.notCarried`
Not carried: {notes}.

### `MSG.writingTheProject`
Writing the project...

### `MSG.notIncludedSuffix`
; not included: {skipped}

### `MSG.wroteFiles`
Wrote {fileName}, {count} files{skippedNote}.

### `MSG.writingTheDeck`
Writing the deck...

### `MSG.notCarriedSuffix`
; not carried: {notes}

### `MSG.wroteSlide`
Wrote {fileName}, {slides} slide{plural}{notesNote}.

### `MSG.exportedList`
Exported {written}.

### `MSG.includegraphics`
\\includegraphics{{png}}

### `MSG.selectCycleFirst`
Select a cycle in the list first.

### `MSG.showingCycle0Set`
Showing Cycle 0: set initial levels on the canvas.

### `MSG.showingCycleItsLevels`
Showing cycle "{name}": its levels are on the canvas.

### `MSG.updatedTimingStep`
Updated timing step {step} from the schematic logic levels.

### `MSG.noMatchingTimingSignals`
No matching timing signals to update.

### `MSG.thereIsNoTiming`
There is no timing diagram yet.

### `MSG.unmatchedSignalNames`
\sNo wire, port or element named: {unmatched} (name a wire with its Net label).

### `MSG.timingSynced`
Cycle 0 and {steps} timing steps are now synced. Drives: {matched}.{count}

### `MSG.openTheTimingEditor`
Open the timing editor first.

### `MSG.enableCalculatedLogicLevels`
Enable calculated logic levels before calculating timing.

### `MSG.addTimingSignalsBefore`
Add timing signals before calculating.

### `MSG.cannotCalculateClock`
Cannot calculate with {name}: with period {period}, phase {phase} and delay {delay} its level changes inside a step, and a cycle holds one level per step.

### `MSG.cannotCalculateACalculated`
Cannot calculate {name}: a calculated signal needs period 1 and zero phase and delay.

### `MSG.oneStep`
one step

### `MSG.feedbackDidNotSettle`
Feedback did not settle in {count}; those outputs are X.

### `MSG.calculationStopped`
Calculation stopped: {message}

### `MSG.calculatedStepsWithProblem`
Calculated {count} timing steps. {problem}

### `MSG.calculatedSteps`
Calculated {count} timing steps.

### `MSG.topLevelToEditSignalLabel`
Go back to the top level to edit a signal's label.

### `MSG.labelOfSet`
Label of {name} set.

### `MSG.labelOfCleared`
Label of {name} cleared.

### `MSG.topLevelToRenameNet`
Go back to the top level to rename a net.

### `MSG.renamedTheNetTo`
Renamed the net {from} to {to}.

### `MSG.theFileSNets`
The file's nets did not match its drawing. Saving writes the nets the drawing makes.

### `MSG.opened`
Opened {id}.

### `MSG.calculateTimingFromSchematic`
Calculate timing from schematic

### `MSG.input`
Input

### `MSG.output`
Output

### `MSG.net`
Net

### `MSG.case`
Case {i}, {j}

### `MSG.couldNotTypesetTable`
Could not typeset table names: {message}

### `MSG.outputSUnresolvedX`
\s{unresolved} output(s) unresolved (X).

### `MSG.unresolvedExpectedGotX`
{name}: UNRESOLVED (expected {expected}, got X)

### `MSG.pass`
{name}: PASS

### `MSG.expectedGot`
{name}: expected {expected}, got {actual}

### `MSG.caseDetail`
Case {case} ({value}): {detail}

### `MSG.casesMatched`
{passed} of {count} cases match the circuit.{unresolved}

### `MSG.loadedSavedCopy`
Loaded this project's saved copy.

### `MSG.couldNotLoadSavedCopy`
Could not load the saved copy: {message}

### `MSG.casesReadyToEdit`
{count} cases ready to edit.

### `MSG.generatedCasesCheck`
Generated {count} cases. Edit the table, then check it against the circuit.

### `MSG.generatedInputCases`
Generated {count} input cases.

### `MSG.truthTableCasesMatched`
{passed} of {count} truth-table cases match the circuit.{unresolved}

### `MSG.enterTruthTableToSave`
Enter a valid truth table before saving a copy.

### `MSG.savedTableAndLatex`
Saved the table and LaTeX with this project in this browser.

### `MSG.savedATruthTable`
Saved a truth-table copy with this project.

### `MSG.enterTruthTableToExport`
Enter a valid truth table before exporting a copy.

### `MSG.exportedTruthTableTex`
Exported {id}-truth-table.tex.

### `MSG.topLevelToChangeFunction`
Go back to the top level to change the function.

### `MSG.functionFollowsCircuit`
The function follows the circuit.

### `MSG.builtCircuitFromFunction`
Built the circuit from the function.

### `MSG.couldNotOpenBlockDiagram`
Could not open the Block Diagram section: {message}

### `MSG.couldNotOpenInterface`
Could not open the Interface section: {message}

### `MSG.couldNotOpenFsm`
Could not open the FSM section: {message}

### `MSG.couldNotOpenSimulator`
Could not open the Simulator section: {message}

### `MSG.couldNotOpenTab`
Could not open this tab: {message}

### `MSG.couldNotUpdate`
Could not update {key}: {message}

### `MSG.couldNotPassCircuit`
Could not pass the circuit on: {message}

### `MSG.thisTabHasNothing`
This tab has nothing to export.

### `MSG.functionFollowsCircuitSuffix`
\sThe function follows the circuit.

### `MSG.importedUndoCtrlZ`
Imported {id}. Undo (Ctrl+Z) brings the figure back.{functionNote}

### `MSG.couldNotOpenSystemVerilog`
Could not open the SystemVerilog section: {message}

### `MSG.couldNotOpenFunction`
Could not open the Function section: {message}

### `MSG.cycle0InitialLevels`
Cycle 0: initial levels.

### `MSG.cycleOf`
Cycle {selectedFrame} of {count}: {name}

### `MSG.canvas`
Canvas: {value}.

### `MSG.svgPngExportsUseTheme`
SVG and PNG exports will use the dark theme.

### `MSG.svgPngExportsUseLight`
SVG and PNG exports will use the default light theme.

### `MSG.includeTheBackdropIn`
Include the backdrop in this export?

### `MSG.loadedAsABackdrop`
Loaded {name} as a backdrop.

### `MSG.backdropRemoved`
Backdrop removed.

### `MSG.backdropOpacityChanged`
Backdrop opacity changed.

### `MSG.backdropScaleChanged`
Backdrop scale changed.

### `MSG.backdropPositionChanged`
Backdrop position changed.

### `MSG.couldNotLoadBackdrop`
Could not load backdrop: {message}

### `MSG.fileTooLarge`
Could not open {name}: it is {size} MB, over the {limit} MB limit. The figure on the canvas is unchanged.

### `MSG.openedFromTheCircuit`
Opened {id} from the circuit inside {name}.

### `MSG.couldNotOpenFile`
Could not open {name}: {message}. The figure on the canvas is unchanged.

### `MSG.openedProjectSwitchedTo`
Opened project {name}: {written}. Switched to {domain}.

### `MSG.openedTheProjectBut`
Opened the project, but {message}.

### `MSG.earlierCircuitInRestore`
\sThe earlier circuit is in Restore.

### `MSG.openedProject`
Opened project {name}: {written}.{restoreNote}

### `MSG.nameIsNowFiles`
Name is now {name}. Files are named {stem}_….

### `MSG.loadedThePrivateTheme`
Loaded the private theme {name}. It stays in this browser only.

### `MSG.couldNotUseAs`
Could not use {name} as a theme: {message}

### `MSG.nameIsNow`
Name is now {name}.

### `MSG.calculatedLevelsClearedSet`
Calculated levels cleared. Set logic levels manually.

### `MSG.calculatedLogicLevelsAre`
Calculated logic levels are on.

### `MSG.placed`
Placed {id}.

### `MSG.dragTheWireEnd`
Drag the wire end to a pin, port, wire or grid point.

### `MSG.dragToResizeBlock`
Drag to resize the block in whole modules. One drag is one undo step.

### `MSG.wireRunSelected`
selected. Drag sideways to move this run; Delete removes it.

### `MSG.nodeSelectedDragHint`
Unconnected node selected. Drag sideways to move this run; Delete removes it.

### `MSG.selectedDragToMove`
selected. Drag to move it; Delete removes it.

### `MSG.nodeSelectedMoveDelete`
Unconnected node selected. Drag to move it; Delete removes it.

### `MSG.movedAWireEnd`
Moved a wire end.

### `MSG.resizedTheBlock`
Resized the block.

### `MSG.movedAWireRun`
Moved a wire run.

### `MSG.moved`
Moved.

### `MSG.wireCancelled`
Wire cancelled.

### `MSG.openedFrom`
Opened {id} from {pathname}.

### `MSG.couldNotOpenLink`
Could not open the link: {message}

### `MSG.restoredTheAutosavedFigure`
Restored the autosaved figure.

### `MSG.autosaveUnreadable`
The autosaved figure could not be read ({message}). It is left alone until your next edit replaces it.

### `MSG.openDropAJson`
Open: drop a .json or .svg file, or choose one.

## KEYHELP

### `KEYHELP.wireToolHelp`
Wire tool: click to add corners; every leg is horizontal or vertical. Click a pin, junction or wire to finish; Enter ends the wire where it is; Backspace removes a corner

### `KEYHELP.diagonalLegsToggle`
Diagonal legs on or off (off at the start): while on, the wire tool draws each leg straight at 45-degree steps (Alt for any angle)

### `KEYHELP.openTheElementsPane`
Open the Elements pane

### `KEYHELP.portToolHelp`
Port tool: click a point, a pin tip or a wire end to put an input or output port there

### `KEYHELP.labelToolHelp`
Label tool: click a point, then type the label (TeX such as $A_0$) in the panel and press Enter

### `KEYHELP.rotateTheSelectedParts`
Rotate the selected parts 90° counter-clockwise (or the part being placed)

### `KEYHELP.mirrorLeftRight`
Mirror the selected parts left to right, for elements the symbol pack marks mirrorable

### `KEYHELP.mirrorTopBottom`
Mirror the selected parts top to bottom (the same elements)

### `KEYHELP.deleteBackspace`
Delete, Backspace

### `KEYHELP.deleteTheSelection`
Delete the selection

### `KEYHELP.setTheLogicLevel`
Set the logic level the selected wires and elements are drawn at (low, high, unknown, floating)

### `KEYHELP.selectedWire`
Selected wire

### `KEYHELP.thePanelSetsArrowheads`
The panel sets arrowheads (at either end or both) and a bus mark: a slash across the wire, with a label

### `KEYHELP.ctrlZCtrlY`
Ctrl+Z, Ctrl+Y

### `KEYHELP.undoRedoCtrlShift`
Undo, redo (Ctrl+Shift+Z also redoes)

### `KEYHELP.ctrlCCtrlV`
Ctrl+C, Ctrl+V, Ctrl+A

### `KEYHELP.copyPasteSelectAll`
Copy, paste, select all

### `KEYHELP.saveTheFigureAs`
Save the figure as a .json file

### `KEYHELP.ctrlEnter`
Ctrl+Enter

### `KEYHELP.inTheExportWindow`
In the Export window: export, from any field

### `KEYHELP.exportWindowUpDown`
Export window: Up, Down

### `KEYHELP.chooseWhatToExport`
Choose what to export; Tab walks the contents, options, files and buttons; Space ticks; Esc closes

### `KEYHELP.arrowKeys`
Arrow keys

### `KEYHELP.moveSelectionSteps`
Move the selection (a grid step for parts, as the Grid control sets it; half a module for wires and labels); pan when nothing is selected

### `KEYHELP.clickAWire`
Click a wire

### `KEYHELP.selectWireHint`
Select it (it is highlighted); Delete or Backspace removes it, Ctrl+Z brings it back

### `KEYHELP.dragAWire`
Drag a wire

### `KEYHELP.slideTheRunUnder`
Slide the run under the pointer sideways: the next runs stretch, the ends stay on their pins, one step at a time. One drag is one undo step

### `KEYHELP.shiftClick`
Shift+click

### `KEYHELP.addToOrRemove`
Add to or remove from the selection; while placing, keep placing

### `KEYHELP.dragOnEmptyCanvas`
Drag on empty canvas

### `KEYHELP.boxSelect`
Box select

### `KEYHELP.mouseWheelKeys`
Mouse wheel, + and −

### `KEYHELP.zoom`
Zoom

### `KEYHELP.spaceDragMiddleButton`
Space+drag, middle button+drag

### `KEYHELP.pan`
Pan

### `KEYHELP.fitTheCurrentView`
Fit the current view in the window

### `KEYHELP.esc`
Esc

### `KEYHELP.cancelWhatYouAre`
Cancel what you are doing, go back to Select, or clear the selection

### `KEYHELP.showHideKeyList`
Show or hide this list

### `KEYHELP.nextModule`
Next module

### `KEYHELP.previousModule`
Previous module

### `KEYHELP.splitTheWorkspace`
Split the workspace

### `KEYHELP.showHideSidePane`
Show or hide the side pane

## PAGE

### `PAGE.loadingTheSymbolPack`
Loading the symbol pack…

### `PAGE.couldNotLoadSymbols`
Could not load the symbol pack: {message}

### `PAGE.elements`
Elements

### `PAGE.calculate`
Calculate

### `PAGE.calculateLogicLevels`
Calculate logic levels

### `PAGE.calculateOffHint`
Turn this off to clear calculated levels and set them manually. This choice is saved with the figure.

### `PAGE.results`
Results

### `PAGE.export`
Export

### `PAGE.scale`
Scale (%)

### `PAGE.labelSizePt`
Label size (pt)

### `PAGE.levelTagsToggle`
Level tags (0, 1, X, Z)

### `PAGE.levelTagSizePt`
Level tag size (pt)

### `PAGE.matchTagColourTo`
Match tag colour to logic level

### `PAGE.showNetNames`
Show net names

### `PAGE.exportInDarkTheme`
Export in dark theme

### `PAGE.theme`
Theme

### `PAGE.canvas`
Canvas

### `PAGE.autoFollowsSystem`
Auto (follows system)

### `PAGE.light`
Light

### `PAGE.dark`
Dark

### `PAGE.privateTheme`
Private theme…

### `PAGE.defaultTheme`
Default theme

### `PAGE.levelLightCanvas`
Level {value}, light canvas

### `PAGE.levelDarkCanvas`
Level {value}, dark canvas

### `PAGE.levelColourReset`
Level {value} back to the theme default

### `PAGE.backToTheTheme`
Back to the theme default

### `PAGE.resetAllColours`
Reset all to the defaults

### `PAGE.coloursSavedNote`
Colours are saved with the figure; defaults follow the theme.

### `PAGE.canvasButton`
Canvas {name}

### `PAGE.levelColours`
Level colours

### `PAGE.slide`
Slide

### `PAGE.configureSlideSizeLayout`
Configure slide size, layout, and regions. Drag regions in the slide view.

### `PAGE.slideSize`
Slide size

### `PAGE.layout`
Layout

### `PAGE.arrangement`
Arrangement

### `PAGE.schematic`
+ Schematic

### `PAGE.timing`
+ Timing

### `PAGE.truthTable`
+ Truth table

### `PAGE.kMap`
+ K-map

### `PAGE.text`
+ Text

### `PAGE.headerHeightCm`
Header height (cm)

### `PAGE.footerHeightCm`
Footer height (cm)

### `PAGE.regions`
Regions

### `PAGE.addARegion`
Add a region

### `PAGE.showTheSlideInstead`
Show the slide (instead of the canvas)

### `PAGE.slideSizeButton`
Slide size {name}

### `PAGE.headerAndFooterHeights`
Header and footer heights (cm)

### `PAGE.layoutButton`
Layout {name}

### `PAGE.panes`
Panes

### `PAGE.arrangementButton`
Arrangement {name}

### `PAGE.tableColumns`
Table columns

### `PAGE.kMapsFor`
K-maps for

### `PAGE.dividers`
Dividers

### `PAGE.resetDividers`
Reset dividers to the layout's defaults

### `PAGE.markTheSelectedCycle`
Mark the selected cycle's step on the timing diagram

### `PAGE.colourTheTimingDiagram`
Colour the timing diagram like the nets (by level)

### `PAGE.timingHeading`
Timing

### `PAGE.nodeLevels`
Node levels

### `PAGE.cycleBeingEdited`
Cycle being edited

### `PAGE.levelsApplyToThe`
Levels apply to the selected cycle.

### `PAGE.cycle`
Cycle {attrs}

### `PAGE.cycles`
Cycles

### `PAGE.cycle0HoldsInitial`
Cycle 0 holds initial levels; later cycles correspond to timing steps.

### `PAGE.fillFromTimingDiagram`
Fill from timing diagram

### `PAGE.captureCycle`
Capture cycle

### `PAGE.updateSelected`
Update selected

### `PAGE.rename`
Rename

### `PAGE.moveUp`
Move up

### `PAGE.moveDown`
Move down

### `PAGE.delete`
Delete

### `PAGE.exportEachCycleHeading`
Export each cycle as

### `PAGE.schematicHeading`
Schematic

### `PAGE.timingDiagram`
Timing diagram

### `PAGE.exportCycles`
Export cycles

### `PAGE.exportAllOnOne`
Export all on one slide

### `PAGE.editTheSelectedCycle`
Edit the selected cycle

### `PAGE.exportEachCycleAsFormat`
Export each cycle as {name}

### `PAGE.backdrop`
Backdrop

### `PAGE.chooseSvgOrPng`
Choose SVG or PNG…

### `PAGE.removeBackdrop`
Remove backdrop

### `PAGE.opacity`
Opacity (%)

### `PAGE.shiftRightUpGrid`
Shift right, up (grid steps)

### `PAGE.warnings`
Warnings

### `PAGE.back`
Back

### `PAGE.backToTheLevel`
Back to the level above

### `PAGE.figureCanvas`
Figure canvas

### `PAGE.moduleLevel`
Module level

### `PAGE.emptyFigure`
Empty figure

### `PAGE.wire`
Wire

### `PAGE.port`
Port

### `PAGE.label`
Label

### `PAGE.keys`
Keys

### `PAGE.schematicEditor`
Schematic Editor

### `PAGE.tool`
Tool

### `PAGE.edit`
Edit

### `PAGE.clipboard`
Clipboard

### `PAGE.view`
View

### `PAGE.partSnapStepFor`
Part snap: step for placing parts

### `PAGE.file`
File

### `PAGE.help`
Help

### `PAGE.openSaveAndExport`
Open, save and export

### `PAGE.selection`
Selection

### `PAGE.tourStepCounter`
Tour 0/0

### `PAGE.replayTheTour`
Replay the tour

### `PAGE.snap`
Snap ½

### `PAGE.noCycles`
No cycles

## PALETTE

### `PALETTE.blockWithThesePins`
{name}: a block with these pins; size, shape, pins and labels can all be changed

### `PALETTE.blockForModule`
{name}: a block for this module. Double-click a placed block to open it.

### `PALETTE.aModuleCannotContain`
A module cannot contain itself.

### `PALETTE.containsSoItCannot`
{name} contains {inside}, so it cannot go inside it.

### `PALETTE.modules`
Modules

### `PALETTE.inputsOrChannels`
Inputs or channels

### `PALETTE.selectLines`
Select lines

### `PALETTE.bits`
Bits

### `PALETTE.addressBits`
Address bits

### `PALETTE.dataBits`
Data bits

### `PALETTE.words`
Words

### `PALETTE.core`
Core

### `PALETTE.variant`
Variant

### `PALETTE.chooseASize`
{type}: choose a size

### `PALETTE.place`
Place

### `PALETTE.defaultEscCloses`
Default: {default}. Esc closes.

## PANEL

### `PANEL.realSize`
\s(real size)

### `PANEL.fileSizeCm`
File size: {widthCm} × {heightCm} cm{realSize}

### `PANEL.nothingToExportYet`
Nothing to export yet.

### `PANEL.privateThemeNote`
Private theme loaded. It is kept in this browser only and is never saved in a figure or sent anywhere.

### `PANEL.withTheDarkCanvas`
, with the dark canvas mapping

### `PANEL.defaultThemeNote`
Default theme ({theme}) from the symbol pack{withTheDarkCanvas}.

### `PANEL.variableMathItalic`
variable (math italic)

### `PANEL.textUpright`
text (upright)

### `PANEL.setTheLabelAs`
Set the label as a variable (math italic), upright text, or monospace

### `PANEL.sizePt`
Size (pt)

### `PANEL.textSizeInPoints`
Text size in points; empty uses the figure's size

### `PANEL.moveRightInGrid`
Move right, in grid steps (negative moves left)

### `PANEL.moveUpInGrid`
Move up, in grid steps (negative moves down)

### `PANEL.aSideNeedsOne`
A side needs one more module than it has pins.

### `PANEL.commaSeparatedPinNames`
Comma-separated pin names; append an optional label after a colon.

### `PANEL.block`
Block

### `PANEL.shape`
Shape

### `PANEL.width`
Width

### `PANEL.widthModules`
Width (modules)

### `PANEL.height`
Height

### `PANEL.heightModules`
Height (modules)

### `PANEL.blockText`
Block text

### `PANEL.text`
Text

### `PANEL.textInTheBlock`
Text in the block (TeX or words)

### `PANEL.pins`
Pins

### `PANEL.left`
Left

### `PANEL.right`
Right

### `PANEL.top`
Top

### `PANEL.bottom`
Bottom

### `PANEL.pinsOnSide`
Pins on the {side}

### `PANEL.pinLabels`
Pin labels

### `PANEL.labelTextTexSuch`
Label text (TeX, such as $A_0$)

### `PANEL.pressEnterToAdd`
Press Enter to add the label; Escape cancels.

### `PANEL.newLabelAt`
New label at [{at}]

### `PANEL.fourWayJunction`
Four-way junction

### `PANEL.at`
at [{at}]

### `PANEL.solderDot`
Solder dot

### `PANEL.presentConnected`
Present - connected

### `PANEL.absentPathsStaySeparate`
Absent - paths stay separate

### `PANEL.position`
Position

### `PANEL.rotation`
Rotation

### `PANEL.mirror`
Mirror

### `PANEL.label`
Label

### `PANEL.labelFieldTex`
Label (TeX, such as $R_1$)

### `PANEL.style`
Style

### `PANEL.openBlock`
Open block

### `PANEL.openBlockHint`
Open the block to see the module inside (or double-click it)

### `PANEL.instanceOfModule`
Instance of module

### `PANEL.notInThisFile`
{mod} (not in this file)

### `PANEL.port`
Port

### `PANEL.name`
Name

### `PANEL.idAlsoTheNet`
Id (also the net's name)

### `PANEL.direction`
Direction

### `PANEL.labelInputTex`
Label (TeX, such as $A_0$)

### `PANEL.side`
Side

### `PANEL.labelSide`
Label side

### `PANEL.atPosition`
at

### `PANEL.textTexSuchAs`
Text (TeX, such as $A_0$)

### `PANEL.selectionCounts`
{elements}, {wires}, {ports} and {labels} selected

### `PANEL.wire`
Wire

### `PANEL.to`
{id}: {from} to {to}

### `PANEL.netLabelTheSignal`
Net label: the signal name used by the timing diagram

### `PANEL.thisGateDrivenLevel`
This gate-driven level is calculated from its input levels.

### `PANEL.logicLevel`
Logic level

### `PANEL.level`
Level

### `PANEL.tagSide`
Tag side

### `PANEL.levelTagPosition`
Level tag position

### `PANEL.gap`
Gap

### `PANEL.levelTagOffsetExtra`
Level tag offset (extra grid steps from its anchor)

### `PANEL.automaticAboveOrRight`
automatic (above or right)

### `PANEL.netLabelPosition`
Net label position

### `PANEL.netLabelOffsetExtra`
Net label offset (extra grid steps away from the wire)

### `PANEL.showABusSlash`
Show a bus slash, even when the bus label is blank.

### `PANEL.bus`
Bus

### `PANEL.busText`
Bus text

### `PANEL.busLabelOptionalLeave`
Bus label (optional): leave blank to show the bus slash without a label

### `PANEL.netLabel`
Net label

### `PANEL.busLabel`
Bus label

### `PANEL.levelTag`
Level tag

### `PANEL.mixedLevels`
Mixed levels

### `PANEL.mechanicalLink`
Mechanical link

### `PANEL.unlinkSwitches`
Unlink switches

### `PANEL.linkSwitches`
Link switches

### `PANEL.removeTheDashedMechanical`
Remove the dashed mechanical link between the two

### `PANEL.linkSwitchesHint`
Join the two with a dashed mechanical link (ganged)

## SLIDE

### `SLIDE.dark`
Dark

### `SLIDE.light`
Light

### `SLIDE.levelColourSet`
Level {level}: {mode} colour set.

### `SLIDE.levelBackToDefault`
Level {level} is back on the theme default.

### `SLIDE.addedARegionDrag`
Added a {kind} region. Drag it into place in the slide view.

### `SLIDE.kind`
Kind

### `SLIDE.levelsShown`
Levels shown

### `SLIDE.levelsAsOnCanvas`
Levels: as on the canvas

### `SLIDE.levelsCount`
Levels: {count} {name}

### `SLIDE.svg`
SVG

### `SLIDE.png`
PNG

### `SLIDE.labelOfRegion`
Label of region {id}

### `SLIDE.deleteRegion`
Delete region {id}

### `SLIDE.delete`
Delete

### `SLIDE.noRegionsPickA`
No regions: pick a layout or add one.

### `SLIDE.layout`
Layout

### `SLIDE.regionResized`
Region resized.

### `SLIDE.regionMoved`
Region moved.

### `SLIDE.layoutNamed`
Layout: {name}.

### `SLIDE.pickALayoutFirst`
Pick a layout first: dividers belong to a layout.

### `SLIDE.slideSizeChanged`
Slide size changed; the layout was fitted again.

### `SLIDE.header`
Header

### `SLIDE.footer`
Footer

### `SLIDE.heightChanged`
{footer} height changed.

### `SLIDE.tableColumnsSet`
Table columns set.

### `SLIDE.kMapsSet`
K-maps set.

### `SLIDE.regionChanged`
Region changed.

### `SLIDE.regionDeleted`
Region deleted.

### `SLIDE.exportedAtTheRegion`
Exported {name}.{part} at the region's size.

## BARS

### `BARS.untitledFigure`
Untitled figure

### `BARS.autosaveIsOffThisBrowser`
Autosave is off: this browser will not store the figure. Use Save to keep it.

### `BARS.noCycles`
No cycles

### `BARS.cycle`
Cycle {selected}/{count}

### `BARS.noCyclesLower`
no cycles

### `BARS.snap`
Snap {grid}

### `BARS.notSavedYet`
Not saved yet

### `BARS.autosavedInThisBrowser`
Autosaved in this browser

### `BARS.untilTheTourIsSeen`
\suntil the tour is seen,\s

### `BARS.tour`
Tour {seen}/{total}

## CATEGORY

### `CATEGORY.logicGates`
Logic gates

### `CATEGORY.sequential`
Sequential

### `CATEGORY.arithmeticAndSelection`
Arithmetic and selection

### `CATEGORY.dataConverters`
Data converters

### `CATEGORY.passiveAndSemiconductor`
Passive and semiconductor

### `CATEGORY.sourcesGroundAndMeters`
Sources, ground and meters

### `CATEGORY.blocks`
Blocks

### `CATEGORY.other`
Other

## PRESET

### `PRESET.halfAdder`
Half adder

### `PRESET.halfAdderChevron`
Half adder (chevron)

### `PRESET.fullAdder`
Full adder

### `PRESET.fullAdderChevron`
Full adder (chevron)

### `PRESET.carryPropagateAdder`
Carry-propagate adder

### `PRESET.carryPropagateAdderChevron`
Carry-propagate adder (chevron)

### `PRESET.nBitCLA`
N-bit CLA

### `PRESET.nBitCLAChevron`
N-bit CLA (chevron)

### `PRESET.subtractor`
Subtractor

### `PRESET.subtractorChevron`
Subtractor (chevron)

### `PRESET.comparator`
Comparator

### `PRESET.shifter`
Shifter

### `PRESET.rotator`
Rotator

### `PRESET.multiplier`
Multiplier

### `PRESET.registerFile`
Register file

### `PRESET.shiftRegister`
Shift register

### `PRESET.gain`
Gain

### `PRESET.summingJunction`
Summing junction

### `PRESET.integrator`
Integrator

### `PRESET.genericBlock`
Generic block

## EDIT

### `EDIT.portLabel`
Port label

### `EDIT.label`
Label

### `EDIT.blockLabel`
Block label

## EXPORT

### `EXPORT.notTypesetYet`
{describe}: not typeset yet

## FSMFOLLOW

### `FSMFOLLOW.theCircuitIsUnchanged`
The circuit is unchanged: {why}

## LEVELCOLOUR

### `LEVELCOLOUR.lowContrast`
Level {row} has contrast {value}:1 with the background; at least {MIN_CONTRAST}:1 is needed to see a line.

### `LEVELCOLOUR.levelsLookAlike`
Levels {levelA} and {levelB} look alike.

### `LEVELCOLOUR.levelsHardToTell`
Levels {levelA} and {levelB} are hard to tell apart with {list}.

## FRAMES

### `FRAMES.step`
Step {value}

## NAMES

### `NAMES.notANet`
{old} is not a net of the circuit.

### `NAMES.hasNoWireToCarry`
{old} has no wire to carry a label.

### `NAMES.isAlreadyASignalName`
{name} is already a signal name.

## IMPORTUI

### `IMPORTUI.openProject`
Open project

### `IMPORTUI.chooseAnotherFile`
Choose another file

### `IMPORTUI.cancel`
Cancel

### `IMPORTUI.notOpened`
{name} was not opened. Nothing was changed.

### `IMPORTUI.replacesWhatIsOpen`
replaces what is open

### `IMPORTUI.skipped`
Skipped: {reason}

### `IMPORTUI.open`
Open

### `IMPORTUI.replaceCurrent`
Replace current

### `IMPORTUI.nothingWasChanged`
Nothing was changed.

### `IMPORTUI.replacesList`
Replaces: {list}. The earlier circuit is kept in Restore.

### `IMPORTUI.overTheSizeLimits`
Over the size limits.

### `IMPORTUI.couldNotReadTheFile`
Could not read the file ({message}).

### `IMPORTUI.files`
Files

## IMPORT

### `IMPORT.circuit`
Circuit

### `IMPORT.timingDiagram`
Timing diagram

### `IMPORT.truthTable`
Truth table

### `IMPORT.theSavedCopy`
the saved copy

### `IMPORT.enteredByHand`
entered by hand

### `IMPORT.theScenario`
the scenario

### `IMPORT.simulatorSetup`
Simulator setup

### `IMPORT.viewSettings`
view settings

### `IMPORT.theSettings`
the settings

### `IMPORT.layoutAndViewSettings`
Layout and view settings

### `IMPORT.paneLayout`
pane layout

### `IMPORT.theLayout`
the layout

### `IMPORT.paneLayoutName`
Pane layout

### `IMPORT.blockDiagram`
Block diagram

### `IMPORT.theDiagram`
the diagram

### `IMPORT.stateMachine`
State machine

### `IMPORT.theMachine`
the machine

### `IMPORT.requirements`
Requirements

### `IMPORT.theRequirementsFile`
the requirements file

### `IMPORT.document`
Document

### `IMPORT.theDocumentFile`
the document file

### `IMPORT.earlierSaves`
Earlier saves

### `IMPORT.earlierSave`
earlier save

### `IMPORT.formatIsNewerThanThis`
Format {format} is newer than this tool reads; the parts it knows are opened.

### `IMPORT.openedFromAnOlderCircuit`
opened from an older circuit version

### `IMPORT.circuitFileNotReadable`
Circuit file not readable ({message}).

### `IMPORT.skipped`
Skipped: {name} ({message}).

### `IMPORT.theProjectHoldsNoCircuit`
The project holds no circuit file (circuit.json).

### `IMPORT.notAFileThisTool`
not a file this tool reads

### `IMPORT.notOpenedByTheWorkbench`
not opened by the Workbench yet

### `IMPORT.slidesDeck`
Slides deck

### `IMPORT.skippedPath`
Skipped: {path} ({reason}).

### `IMPORT.couldNotStore`
Could not store {failed} in this browser (storage may be unavailable or full). Nothing was changed.

## SENDTIMING

### `SENDTIMING.noTraceToSendRun`
No trace to send: run the circuit first.

### `SENDTIMING.timingDiagramUnavailable`
The Timing Diagram is not available here.

### `SENDTIMING.couldNotSendToTiming`
Could not send to Timing: {message}

### `SENDTIMING.couldNotUpdateTiming`
Could not update Timing: {message}

## START

### `START.aFullAdderToStart`
A full adder to start: step through its eight cycles with ◀ ▶, or open Timing Diagram.

### `START.pickElementHint`
Pick an element on the left to place it, or press W to draw a wire. Press ? for the keys.

## STARTUI

### `STARTUI.recommended`
Recommended

### `STARTUI.eightCyclesAndATiming`
Eight cycles and a timing diagram

### `STARTUI.fullAdderExample`
Full adder example

### `STARTUI.placeElementsPressWTo`
Place elements, press W to wire

### `STARTUI.emptyFigure`
Empty figure

### `STARTUI.aSavedJsonOrAn`
A saved .json or an SVG

### `STARTUI.open`
Open…

## SVPANEL

### `SVPANEL.file`
File

### `SVPANEL.topModule`
Top module

### `SVPANEL.synthesisEngineDownload`
Synthesis engine download

### `SVPANEL.tooLarge`
{name} is too large: {count} KB, and the limit is {MAX_INPUT_BYTES} KB in all.

### `SVPANEL.opened`
Opened {list}.

### `SVPANEL.downloadingEngine`
Downloading the synthesis engine, {doneAll} of {totalAll} MB (once)

### `SVPANEL.preparingTheSynthesisEngine`
Preparing the synthesis engine

### `SVPANEL.synthesising`
Synthesising

### `SVPANEL.enginePrompt`
The synthesis engine is {size} MB. Download it now?

### `SVPANEL.importing`
Importing…

### `SVPANEL.theImportWasCancelled`
The import was cancelled.

### `SVPANEL.engineLoadFailed`
The synthesis engine could not be loaded ({engineProblem}). Structural code still imports; code with always_comb or always_ff needs it. Try again.

### `SVPANEL.chooseTopModule`
More than one module could be the top. Choose one, then import again.

### `SVPANEL.problemsNothingImported`
{count} problem{plural}; nothing was imported.

### `SVPANEL.importedElements`
Imported {id}: {count} elements{modulesNote}.

### `SVPANEL.confirmReplaceFigure`
Replace the figure with this circuit? The current figure is replaced; Undo (Ctrl+Z) brings it back.

### `SVPANEL.couldNotReplaceFigure`
The figure could not be replaced: {message}

## SWEEP

### `SWEEP.thisCircuitStoresStateSwitch`
This circuit stores state. Switch to Sequential to draw its state table.

### `SWEEP.canStoreLevel`
The circuit can store a level (a flip-flop, a latch or feedback).

### `SWEEP.canStoreNoTruthTable`
The circuit can store a level (a flip-flop, a latch or feedback), so it has no truth table.

### `SWEEP.chooseAtLeastOneInput`
Choose at least one input and one output net.

### `SWEEP.aTimingDiagramHoldsAt`
A timing diagram holds at most 64 cases; choose {MAX_SWEEP_INPUTS} or fewer inputs.

## LANES

### `LANES.unconnected`
Unconnected {id}

### `LANES.unconnectedPrefix`
Unconnected\s

## TOOLBAR

### `TOOLBAR.exportEachCycleInThe`
Export each cycle in the active workspace as SVG or PNG

### `TOOLBAR.exportCycles`
Export cycles

### `TOOLBAR.keys`
Keys

## TOUR

### `TOUR.youReSetPressAny`
You’re set. Press ? any time for the keys.

### `TOUR.tourSkipped`
Tour skipped. Replay it from the status bar.

### `TOUR.pickElementOrDraw`
Pick an element on the left to place it, or press W to draw a wire. Press ? for the keys.

### `TOUR.placeElements`
Place elements

### `TOUR.aFullAdderToStart`
A full adder to start: step through its eight cycles with ◀ ▶.

### `TOUR.stepThroughTheCycles`
Step through the cycles

### `TOUR.openIt`
Open it

### `TOUR.theSameEightCyclesAs`
The same eight cycles, as signals over time. Open it here, in its own tab.

### `TOUR.timingDiagram`
Timing Diagram

### `TOUR.pickElement`
Pick an element on the left to place it.

### `TOUR.pressWToDraw`
Press W to draw a wire; click a pin, junction or wire to finish it. Press ? for the keys.

### `TOUR.drawWires`
Draw wires

## TOURUI

### `TOURUI.back`
Back

### `TOURUI.next`
Next

### `TOURUI.done`
Done

## TRUTH

### `TRUTH.theTableNeedsAtLeast`
The table needs at least one input column and one output column.

### `TRUTH.inputsNeedRowsTheTable`
{inputs} inputs need {rows} rows; the table has {count}.

### `TRUTH.rowIsOutOfOrder`
Row {row} is out of order: the input columns count 0, 1, 2 ... in binary.

### `TRUTH.rowIsNot01`
Row {row}, {column}: "{value}" is not 0, 1 or X.

## CHECK

### `CHECK.levelNoColour`
{id}: level {level} has no colour in this theme, so it is drawn in the default colour

### `CHECK.soItIsNotDrawn`
{id}: {message}, so it is not drawn

### `CHECK.isNotInTheSymbol`
{id}: "{type}" is not in the symbol pack, so it is not drawn

### `CHECK.notMirrorable`
{id}: mirrored, but the pack does not mark {type} mirrorable (its text would print backwards)

### `CHECK.endsOnMissing`
{id}: ends on {value}, which does not exist

### `CHECK.runsThrough`
{id} runs through {element}

## SVHTML

### `SVHTML.importSystemVerilog`
Import SystemVerilog

### `SVHTML.alwaysComb`
always_comb

### `SVHTML.alwaysFf`
always_ff

### `SVHTML.openSv`
Open .sv…

### `SVHTML.systemverilogSource`
SystemVerilog source

### `SVHTML.pasteSystemVerilogHereOrOpen`
Paste SystemVerilog here, or open a .sv file.

### `SVHTML.download`
Download

### `SVHTML.notNow`
Not now

### `SVHTML.cancel`
Cancel

### `SVHTML.keptInThisBrowserSo`
Kept in this browser so it downloads once. Clearing site data removes it.

### `SVHTML.import`
Import

### `SVHTML.replaceTheFigure`
Replace the figure

### `SVHTML.close`
Close

### `SVHTML.selectThisLine`
Select this line

## TOURHTML

### `TOURHTML.skipTour`
Skip tour

## STARTHTML

### `STARTHTML.startAFigure`
Start a figure

### `STARTHTML.close`
Close

### `STARTHTML.autosaveStaysInThisBrowser`
Autosave stays in this browser; use Save to take a figure to another computer.

### `STARTHTML.dropAFigureHere`
Drop a figure here

### `STARTHTML.aSavedFigureJsonOr`
A saved figure (.json) or an SVG

### `STARTHTML.chooseFile`
Choose file…

### `STARTHTML.back`
Back

## TOOLHTML

### `TOOLHTML.select`
Select

### `TOOLHTML.wire`
Wire

### `TOOLHTML.port`
Port

### `TOOLHTML.label`
Label

### `TOOLHTML.solderDot`
Solder dot

### `TOOLHTML.connectCrossingWires`
Connect crossing wires

### `TOOLHTML.rotate`
Rotate

### `TOOLHTML.mirror`
Mirror

### `TOOLHTML.mirrorVertically`
Mirror vertically

### `TOOLHTML.delete`
Delete

### `TOOLHTML.copy`
Copy

### `TOOLHTML.paste`
Paste

### `TOOLHTML.zoomOut`
Zoom out

### `TOOLHTML.zoomIn`
Zoom in

### `TOOLHTML.fit`
Fit

### `TOOLHTML.snap`
Snap ½

### `TOOLHTML.snapHalfTip`
Snap parts to half a module

### `TOOLHTML.snapButton`
Snap 1

### `TOOLHTML.snapWholeTip`
Snap parts to a whole module

### `TOOLHTML.new`
New

### `TOOLHTML.importSystemVerilog`
Import SystemVerilog

### `TOOLHTML.importSystemVerilogPasteOrOpen`
Import SystemVerilog: paste or open a .sv file

### `TOOLHTML.openProject`
Open project…

### `TOOLHTML.openAProjectZIPWritten`
Open a project ZIP written by Download project

### `TOOLHTML.save`
Save

### `TOOLHTML.export`
Export

### `TOOLHTML.exportTheActiveViewAs`
Export the active view as SVG or PNG, or the circuit as SystemVerilog

### `TOOLHTML.previousCycle`
Previous cycle

### `TOOLHTML.nextCycle`
Next cycle

### `TOOLHTML.cycle`
Cycle

### `TOOLHTML.goToCycle`
Go to cycle

### `TOOLHTML.cycleNumberTip`
Type a cycle number and press Enter

### `TOOLHTML.untitledFigure`
Untitled figure

### `TOOLHTML.notSavedYet`
Not saved yet

### `TOOLHTML.downloadProject`
Download project

### `TOOLHTML.everyFigureAsSVGAnd`
Every figure as SVG and PNG, a LaTeX report, the SystemVerilog and the data, in one ZIP
