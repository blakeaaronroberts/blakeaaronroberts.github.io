# analyze

## S

### `S.sampleNames.halfAdder`
Half adder (expressions)

### `S.sampleNames.majority`
Majority of three (expressions)

### `S.sampleNames.decoder`
2-to-4 decoder (expressions)

### `S.sampleNames.fullAdder`
Full adder from gates (circuit)

### `S.sampleNames.comparator`
2-bit comparator (circuit)

### `S.sampleNames.bcd`
BCD to 7-segment (circuit)

### `S.sampleNames.latch`
NAND SR latch (circuit, not combinational)

### `S.sampleNames.flipflop`
D flip-flop (circuit, a state machine)

### `S.sampleNames.detector`
1011 detector (clocked circuit, Mealy)

### `S.sampleNames.traffic`
Traffic light (clocked circuit, Moore)

### `S.sample`
Sample

### `S.chooseSample`
Choose a sample…

### `S.open`
Open file…

### `S.openTitle`
A circuit, expressions as text, function files, or SystemVerilog

### `S.clear`
Clear

### `S.sampleGroup`
Sample and files

### `S.sv`
SystemVerilog input

### `S.svNote`
The import runs in this browser; nothing is uploaded. Code with always_comb loads a synthesis engine (18 MB, once) when you load it. Combinational modules and clocked modules (always_ff) are read.

### `S.editorLabel`
Circuit or expressions

### `S.hint`
Expressions: A' or ~A is NOT, AB or A*B is AND, + is OR, ^ is XOR. Circuits: the JSON the Schematic Editor saves. Up to {max} inputs.

### `S.expectedLabel`
Expected answer

### `S.expectedPlaceholder`
Y = A'B + C
or  Y(A,B,C) = 01101001

### `S.checkHeading`
Check my answer

### `S.checkHint`
Type what the circuit should do, as an expression or a compact table (first input is the most significant bit, X is a don't care). The first rows where it differs are listed.

### `S.statusCircuit`
Circuit

### `S.statusExpressions`
Expressions

### `S.statusTitle`
{mode}: {title}

### `S.sampleFailed`
Could not load the sample.

### `S.oneAtATime`
Open one circuit at a time, or several function files together.

### `S.empty`
Type or paste a circuit, or write one line per output such as  Y = A'B + C , or choose a sample.

### `S.stateMachine`
Sequential: a state machine

### `S.cannotDecide`
Cannot decide

### `S.combinational`
Combinational

### `S.notCombinational`
Not combinational

### `S.fromExpressions`
An expression has no memory and no loops, so what you typed is combinational.

### `S.fromCircuit`
No memory, no feedback loop, no tri-state, and every input and output is connected. Every input combination was simulated.

### `S.stateBitsLine.one`
{n} state bit: {bits}. Clock {port}, {edge} edge.

### `S.stateBitsLine.other`
{n} state bits: {bits}. Clock {port}, {edge} edge.

### `S.noTable`
No table is shown for this circuit.

### `S.referenceTable`
The table below is the simulator's answer for reference; the reasons above say why it does not describe a combinational circuit.

### `S.renames`
In expressions and equations the inputs are named {names}.

### `S.inputs.one`
{n} input

### `S.inputs.other`
{n} inputs

### `S.outputs.one`
{n} output

### `S.outputs.other`
{n} outputs

### `S.info`
{inputs}, {outputs}, {rows} rows

### `S.dontCaresCircuit.one`
, {n} don't-care cell (X or Z in the simulation, shown as X)

### `S.dontCaresCircuit.other`
, {n} don't-care cells (X or Z in the simulation, shown as X)

### `S.dontCares.one`
, {n} don't-care cell (shown as X)

### `S.dontCares.other`
, {n} don't-care cells (shown as X)

### `S.rowNumber`
Row number

### `S.inputsHead`
Inputs

### `S.outputsHead`
Outputs

### `S.dontCareTitle`
X or Z on this row: a don't care

### `S.tableLabel`
Truth table

### `S.copied`
Copied

### `S.copyFailed`
Copy failed

### `S.export`
Copy and export

### `S.copyMarkdown`
Copy Markdown

### `S.copyMarkdownTitle`
The verdict, the table and every form

### `S.copyLatexTable`
Copy LaTeX table

### `S.copyLatexTableTitle`
A tabular with one column per bit

### `S.copyLatexEquations`
Copy LaTeX equations

### `S.copyLatexEquationsTitle`
One aligned block for each output

### `S.copyLatexAll`
Copy LaTeX, all outputs in one block

### `S.copyCsv`
Copy CSV

### `S.copyVerilog`
Copy Verilog assign

### `S.copyVerilogTitle`
From the minimal form that costs least

### `S.downloadFunctions`
Download function files

### `S.downloadFunctionsTitle`
One function/0.1 file per output bit, for the other logic tools

### `S.copyLatex`
Copy LaTeX

### `S.downloadFunction`
Download function file

### `S.exportMarkdown`
Markdown

### `S.exportLatexTable`
LaTeX table

### `S.exportLatex`
LaTeX equations

### `S.exportLatexAll`
LaTeX, all outputs in one block

### `S.exportCsv`
CSV

### `S.exportVerilog`
Verilog assign

### `S.exportFunctions`
Function files

### `S.steps`
Steps to the minimal {kind}

### `S.badForm`
A form did not match the table, so it is not shown as an answer: {problems}

### `S.cost`
({terms}, {literals}, {gates})

### `S.termCount`
({terms})

### `S.terms.one`
{n} term

### `S.terms.other`
{n} terms

### `S.literals.one`
{n} literal

### `S.literals.other`
{n} literals

### `S.gateInputs.one`
{n} gate input

### `S.gateInputs.other`
{n} gate inputs

### `S.minterms`
Minterms

### `S.maxterms`
Maxterms

### `S.canonicalSop`
Canonical SOP

### `S.canonicalPos`
Canonical POS

### `S.minimal`
Minimal {kind}

### `S.minimalOf`
Minimal {kind}, form {i} of {n}

### `S.equallySmall`
More than one form is equally small, so all are listed. None of them can be reduced further.

### `S.cheapest`
Cheapest:\s

### `S.formsLabel`
{name} Boolean forms

### `S.theOutput`
The output

### `S.matches`
\s{name} matches on every row (don't cares match anything).

### `S.differs.one`
\s{name} differs on {n} row{listed}.

### `S.differs.other`
\s{name} differs on {n} rows{listed}.

### `S.firstListed`
; the first {n} are listed

### `S.yours`
Yours

### `S.expected`
Expected

### `S.checkLabel`
{name} answer check

### `S.bitHeads.0`
Variable

### `S.bitHeads.1`
Element

### `S.bitHeads.2`
Type

### `S.bitHeads.3`
Label

### `S.presentState`
Present state

### `S.code`
Code

### `S.nextState`
Next state

### `S.nextStateOutputs`
Next state / outputs

### `S.machineOutputs`
Outputs

### `S.diagram`
State diagram

### `S.tooMany`
This machine has {count} states; the diagram is drawn up to {max}.

### `S.downloadDiagram`
Download state diagram (SVG)

### `S.downloadDiagramTitle`
The diagram as a self-contained SVG in the figure colours

### `S.stateBits`
State bits

### `S.startState`
Start state

### `S.noReset`
No reset found. Start state:\s

### `S.unreachable`
Codes {codes} cannot be reached from {start}.

### `S.startLabel`
Start state and reset

### `S.stateTable`
State table

### `S.useDontCares`
\sTreat unreachable codes as don't cares

### `S.dInput`
Each flip-flop's D input equals its next-state equation, so it is listed once.

### `S.machineTitle`
State machine

### `S.copyMachineTitle`
The verdict, the state table and every equation

### `S.downloadFsm`
Download fsm file

### `S.downloadFsmTitle`
An fsm/0.1 file, for the state machine tools

### `S.downloadEquations`
One function/0.1 file per equation, state bits first, then inputs

### `S.storage.d_flipflop`
D flip-flop

### `S.storage.d_flipflop_sr`
D flip-flop with set and reset

### `S.storage.jk_flipflop`
JK flip-flop

### `S.storage.t_flipflop`
T flip-flop

### `S.storageElement`
storage element

### `S.anElement`
an element

### `S.storesState`
This circuit stores state ({element} is {article} {named})

### `S.switchSequential`
This circuit stores state. Switch to Sequential to see its state and outputs.

### `S.noTruthTable`
{what}, so it has no truth table.

### `S.addFlipFlop`
Add a flip-flop in the Schematic to start a state machine.

### `S.noState`
This circuit stores no state, so it is not a state machine. The Function tab shows its truth table.

### `S.line`
Line {n}:\s

### `S.listInputs`
list the inputs in brackets, for example  Y(A, B) = 01X0 .

### `S.badInput`
"{name}" is not an input name: use a letter, then digits if you like (A, B, X1).

### `S.sameName`
two inputs have the same name.

### `S.tooManyInputs`
{n} inputs is too many: this tool takes at most {max}.

### `S.tableDigits.one`
{n} input needs {digits} table digits; there are {length}.

### `S.tableDigits.other`
{n} inputs need {digits} table digits; there are {length}.

### `S.badJson`
This is not valid JSON: {message}

### `S.notCircuit`
This is JSON, but not a circuit (it needs an "elements" list).

### `S.failed`
The circuit could not be analyzed: {message}

### `S.writeLine`
write each line as  name = expression  (for example  Y = A'B + C).

### `S.badOutput`
"{name}" is not an output name (letters, digits and _, optionally with [n]).

### `S.usesInputs`
These expressions use {n} inputs; this tool takes at most {max}.

### `S.listInputsCheck`
list the inputs in brackets, for example Y(A,B) = 0110.

### `S.atMost`
at most 8 inputs.

### `S.checkDigits`
{n} inputs need {digits} table digits; there are {length}.

### `S.enterFirst`
Enter a circuit or expressions above first.

### `S.noCompare`
There is no table to compare: the circuit above is not combinational.

### `S.nameOutput`
Name the output (for example Y = ...), because the circuit has more than one.

### `S.noOutput`
The circuit has no output called {name}, or no table for it.

### `S.noCircuit`
There is no circuit.

### `S.notCircuitFile`
This is not a circuit file.

### `S.prefixNotCombinational`
Not combinational: {message}.

### `S.inputsMessage`
Too many inputs: {message}.

### `S.noStateMachine`
There is no state machine: the circuit is not analyzed, or it is not a state machine.

### `S.noFunction`
There is no function: the circuit is not analyzed, or it is not combinational.
