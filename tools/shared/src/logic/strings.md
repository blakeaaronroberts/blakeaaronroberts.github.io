# shared-logic

## S

### `S.common.copied`
Copied

### `S.common.copyFailed`
Copy failed

### `S.common.output`
Output

### `S.common.stepLabel`
{label}, step {n}

### `S.common.answerLabel`
{label}, answer

### `S.common.truthTable`
Truth table

### `S.common.stateDiagram`
State diagram

### `S.common.mathNote`
Equations are shown as TeX text because the MathJax maths library could not be loaded. Check the connection and reload the page to try again.

### `S.common.badJson`
This is not valid JSON: {message}

### `S.common.notFunction`
This is not a function file.

### `S.common.nothingToExport`
Nothing to export yet.

### `S.common.downloaded.one`
Downloaded {n} file.

### `S.common.downloaded.other`
Downloaded {n} files.

### `S.common.formsFailed`
Could not find the smallest forms: {message}

### `S.best.none`
n/a

### `S.best.show`
minimal {kind}, {gates} ({terms}, {literals})

### `S.best.tie`
minimal SOP and minimal POS cost the same, {gates}

### `S.best.gateInputs.one`
{n} gate input

### `S.best.gateInputs.other`
{n} gate inputs

### `S.best.terms.one`
{n} term

### `S.best.terms.other`
{n} terms

### `S.best.literals.one`
{n} literal

### `S.best.literals.other`
{n} literals

### `S.fsm.moore`
Under each state: its code, then its outputs ({shown}).

### `S.fsm.mealy`
After each slash: the outputs ({shown}).

### `S.machine.storage.d_flipflop`
D flip-flop

### `S.machine.storage.d_flipflop_sr`
D flip-flop with set and reset

### `S.machine.storage.jk_flipflop`
JK flip-flop

### `S.machine.storage.t_flipflop`
T flip-flop

### `S.machine.latch`
Latches and feedback loops without a clock are not analyzed as state machines yet.

### `S.machine.word`
Registers, counters and memories are not analyzed as state machines yet.

### `S.machine.clocks`
Flip-flops clocked from different nets or through a gate are not analyzed yet.

### `S.machine.unreadable`
This circuit could not be read as a state machine.

### `S.machine.unreadableReason`
the circuit could not be read

### `S.machine.element`
{base} Element: {element}.

### `S.machine.moore`
Moore machine: the outputs depend on the state only.

### `S.machine.mealyWitness`
Mealy machine: {output} changes with {input} in state {state}.

### `S.machine.mealy`
Mealy machine: the outputs depend on the inputs too.

### `S.machine.syncReset`
Reset: {input} = 1 at a clock edge sends every state to {code}.

### `S.machine.asyncReset`
Asynchronous reset: {pins} sends every state to {code}.

### `S.machine.nextHeading`
{bit}⁺, the next value of {label}

### `S.machine.excitationHeading`
{pin} of {label} ({element}.{pin})

### `S.machine.sections.next`
Next-state equations

### `S.machine.sections.excitation`
Excitation equations

### `S.machine.sections.output`
Output equations

### `S.steps.sop.list`
Minterms

### `S.steps.sop.canonical`
Canonical SOP

### `S.steps.sop.minimal`
Minimal SOP

### `S.steps.pos.list`
Maxterms

### `S.steps.pos.canonical`
Canonical POS

### `S.steps.pos.minimal`
Minimal POS

### `S.steps.failed`
Could not find the smallest form: {message}

### `S.steps.mismatch`
The form {form} did not match the table (row {row}), so its steps are not shown. This is a fault in the tool; please report the table.

### `S.steps.status.essential`
essential

### `S.steps.status.chosen`
chosen

### `S.steps.status.unused`
not used

### `S.steps.ones`
1s

### `S.steps.rows`
Rows

### `S.steps.cube`
Cube

### `S.steps.dontCare`
\s(X)

### `S.steps.combined`
✓ combined

### `S.steps.prime`
prime

### `S.steps.primeHead`
Prime

### `S.steps.only`
× only

### `S.steps.cubeRows`
cube {cube}, rows {rows}

### `S.steps.group`
, group {group}

### `S.steps.onlyCovering`
: only prime covering {rows}

### `S.steps.heading`
Steps to the minimal {kind}

### `S.steps.noMinterms`
No minterms.

### `S.steps.noMaxterms`
No maxterms.

### `S.steps.byOnes`
Listed by number of 1s

### `S.steps.pass`
Combine, pass {pass}

### `S.steps.combine`
Combine

### `S.steps.primes`
Prime implicants

### `S.steps.none`
None.

### `S.steps.chart`
Chart

### `S.steps.essentialRow`
Essential

### `S.steps.chosenRow`
Chosen

### `S.steps.noneNeeded`
None needed.

### `S.steps.covers`
{n} covers are equally small; this is cover {i}.

### `S.steps.cost`
\s({terms}, {literals})

### `S.steps.terms.one`
{n} term

### `S.steps.terms.other`
{n} terms

### `S.steps.literals.one`
{n} literal

### `S.steps.literals.other`
{n} literals

### `S.table.nameOne`
Name at least one input, for example  A B C.

### `S.table.badInput`
"{name}" is not an input name: use a letter, then digits if you like (A, B, X1).

### `S.table.sameInput`
Two inputs have the same name.

### `S.table.tooMany`
{n} inputs is too many: this tool takes at most {max}.

### `S.table.badOutput`
"{name}" is not an output name (letters, digits and _).

### `S.table.line`
Line {n}:\s

### `S.table.missing`
The expressions use {names}, which is not in the input list.

### `S.table.uses`
These expressions use {n} inputs; this tool takes at most {max}.

### `S.table.sameLine`
Two lines are named {name}.

### `S.table.names`
Internal: wrong number of names.

### `S.table.sameOutput`
Two outputs have the same name.

### `S.table.paste`
Paste a table: a heading row of names, then one row per input combination.

### `S.table.heading`
Start the table with a heading row of names, for example  A B F .

### `S.table.rowCount.one`
{n} row was pasted. A truth table has one row per combination of its inputs: 2, 4, 8, 16 ... rows.

### `S.table.rowCount.other`
{n} rows were pasted. A truth table has one row per combination of its inputs: 2, 4, 8, 16 ... rows.

### `S.table.noColumn`
{rows} rows means {inputs} inputs, so the table needs at least one output column after them.

### `S.table.sameColumn`
Two columns have the same name.

### `S.table.width`
Row {row} has {n} values; the heading has {head}.

### `S.table.bit`
Row {row}: an input is "{bad}"; inputs are 0 or 1.

### `S.table.twice`
The inputs {bits} appear twice (row {row}).

### `S.table.value`
Row {row}: "{value}" is not 0, 1 or X.

### `S.table.noFile`
No function file given.

### `S.table.file`
File {n}:\s

### `S.table.notFunction`
{label}this is not a function file.

### `S.table.more`
\s(and {n} more)

### `S.table.differ`
{label}the inputs ({these}) differ from the first file's ({first}), so they cannot share one table.

### `S.table.sameFile`
Two files are both named {name}.

### `S.exports.tableMarkdown`
Markdown table

### `S.exports.tableLatex`
LaTeX table

### `S.exports.tableCsv`
CSV table

### `S.exports.functionFiles`
Function files (one per output)

### `S.exports.formsMarkdown`
Minterms, maxterms and forms (Markdown)

### `S.exports.formsLatex`
Equations (LaTeX, one block per output)

### `S.exports.formsLatexAll`
Equations (LaTeX, one block for all outputs)

### `S.exports.formsCsv`
Minterms, maxterms and forms (CSV)

### `S.exports.formsVerilog`
Verilog assign (cheapest form)

### `S.exports.missingFigure`
SVG or PDF of the table

### `S.exports.missingReason`
No exporter for a table exists in the suite yet; the tables leave as Markdown, LaTeX or CSV.

### `S.exports.unknown`
There is no export called {id}.

### `S.exports.failed`
Could not make {label}: {message}

### `S.exports.formsError`
Could not work out the forms: {message}

### `S.kmap.answer`
Final expression

### `S.kmap.blank`
Blank K-map

### `S.kmap.filled`
Filled K-map

### `S.kmap.circled`
K-map with groups circled

### `S.kmap.tooMany`
A K-map here takes up to {max} inputs; this function has {n}. Maps for 5 and 6 inputs are not built (circuit-model has no layout for them yet).

### `S.kmap.mismatch`
The form {form} did not match the table (rows {rows}), so it is not shown. This is a fault in the tool; please report the table.

### `S.positional.onePoint`
A number can have only one point.

### `S.positional.noDigit`
Type at least one digit.

### `S.positional.badDigit`
"{ch}" is not a digit in base {base}.

### `S.rounding.modes.nearest-even`
Round to nearest, ties to even

### `S.rounding.modes.nearest-away`
Round to nearest, ties away from zero

### `S.rounding.modes.toward-zero`
Round toward zero (truncate the magnitude)

### `S.rounding.modes.up`
Round toward +infinity

### `S.rounding.modes.down`
Round toward -infinity

### `S.rounding.zeroDen`
A fraction cannot have 0 as its denominator.

### `S.rounding.notNumber`
"{text}" is not a number. Use digits with an optional point, such as 3.14 or -2.5e-3, or a fraction such as 1/3.

### `S.rounding.bigExponent`
That exponent is too large for this tool.

### `S.fixed.wholeBits`
The integer and fraction bit counts must be whole numbers, 0 or more.

### `S.fixed.signBit`
A signed format needs at least 1 integer bit, because the sign bit is counted in it.

### `S.fixed.noBits`
The format needs at least 1 bit.

### `S.fixed.tooWide`
{width} bits is too many: this tool takes at most {max}.

### `S.fixed.signMagName`
{name} sign-magnitude

### `S.fixed.noneBits`
(none)

### `S.fixed.split`
Split the {width} bits at the binary point

### `S.fixed.splitDetail`
{int} . {frac}  ({m} integer, {n} fraction)

### `S.fixed.signRead`
Read the sign bit, then the other bits as the magnitude

### `S.fixed.signDetail`
sign {sign}, raw = {raw}

### `S.fixed.readSigned`
Read the bits as a two's complement integer

### `S.fixed.readUnsigned`
Read the bits as an unsigned integer

### `S.fixed.raw`
raw = {raw}

### `S.fixed.divide`
Divide by 2^{n}

### `S.fixed.overflow`
{shown} does not fit in {name}{rounded}. The range is {min} to {max}.

### `S.fixed.onceRounded`
\sonce it is rounded

### `S.fixed.multiply.one`
Multiply by 2^{n} (the format has {n} fraction bit)

### `S.fixed.multiply.other`
Multiply by 2^{n} (the format has {n} fraction bits)

### `S.fixed.whole`
The product is a whole number, so nothing is rounded

### `S.fixed.roundWhole`
Round to a whole number: {mode}

### `S.fixed.between`
between {floor} and {next}; {where}; raw = {raw}

### `S.fixed.below`
below the halfway point

### `S.fixed.above`
above the halfway point

### `S.fixed.half`
exactly halfway

### `S.fixed.checkRange`
Check the range

### `S.fixed.outside`
{value} is outside {min} to {max}

### `S.fixed.inside`
{value} is inside {min} to {max}

### `S.fixed.writeSignMag`
Write the sign bit, then the magnitude

### `S.fixed.writeTwos`
Write the raw integer in two's complement

### `S.fixed.writeBinary`
Write the raw integer in binary

### `S.fixed.noFit`
The result does not fit: overflow

### `S.fixed.noFitDetail`
{exact} is outside {min} to {max}; {action} to {value}

### `S.fixed.saturate`
saturate

### `S.fixed.wrap`
wrap around

### `S.fixed.readBoth`
Read both operands (same format, so the binary points already line up)

### `S.fixed.bothDetail`
{a} (raw {ra}) and {b} (raw {rb})

### `S.fixed.add`
Add the raw integers

### `S.fixed.subtract`
Subtract the raw integers

### `S.fixed.sum`
{a} {op} {b} = {sum}, which is {exact}

### `S.fixed.writeResult`
Write the result in bits

### `S.fixed.readRaw`
Read both operands as raw integers

### `S.fixed.rawDetail`
{a} is raw {ra}; {b} is raw {rb}

### `S.fixed.multiplyRaw`
Multiply the raw integers: the product is {name}, with {bits} fraction bits

### `S.fixed.product`
{a} x {b} = {p}, which is {exact}

### `S.fixed.drop.one`
Drop {n} fraction bit to get back to {name}

### `S.fixed.drop.other`
Drop {n} fraction bits to get back to {name}

### `S.fixed.dropDetail`
{kept} | {dropped}  ({magnitude}kept | dropped)

### `S.fixed.magnitude`
magnitude:\s

### `S.fixed.allZero`
The dropped bits are all 0, so nothing is rounded

### `S.fixed.round`
Round: {mode}

### `S.fixed.roundDetail`
dropped {dropped}: guard {guard}, sticky {sticky}, {where}; raw = {raw}

### `S.fixed.belowHalf`
below halfway

### `S.fixed.aboveHalf`
above halfway

### `S.ieee.expBits`
The exponent bits must be a whole number from {min} to {max}.

### `S.ieee.fracBits`
The fraction bits must be a whole number from {min} to {max}.

### `S.ieee.custom`
the custom format

### `S.ieee.noDigits`
No digits after the prefix.

### `S.ieee.notDigits`
"{s}" is not a {kind} number.

### `S.ieee.binary`
binary

### `S.ieee.hex`
hexadecimal

### `S.ieee.tooBig`
That needs more than {width} bits, the width of {name}.

### `S.ieee.zeroRound`
The result is zero, so there is nothing to round

### `S.ieee.exact`
no bits are lost, so nothing is rounded

### `S.ieee.guard`
guard {guard}, sticky {sticky}: {where}, so the magnitude {effect}

### `S.ieee.half`
exactly halfway

### `S.ieee.above`
above halfway

### `S.ieee.below`
below halfway

### `S.ieee.up`
goes up one unit in the last place

### `S.ieee.stays`
stays

### `S.ieee.roundTo`
Round to {bits} significand bits ({mode})

### `S.ieee.kept`
kept {kept}{dropped}; {where}

### `S.ieee.dropped`
\s| dropped {bits}

### `S.ieee.pack`
Pack the fields

### `S.ieee.packDetail`
sign {sign} | exponent {exponent} | fraction {fraction} = {hex}

### `S.ieee.flags`
Exception flags

### `S.ieee.noFlags`
none

### `S.ieee.unpack`
Unpack both operands

### `S.ieee.unpackDetail`
A = {a}   B = {b}{verb}

### `S.ieee.nanOperand`
An operand is NaN: the result is that NaN, made quiet

### `S.ieee.signalling`
a signalling NaN raises the invalid flag

### `S.ieee.invalid`
Invalid operation: {why}

### `S.ieee.defaultNan`
the result is the default quiet NaN

### `S.ieee.subtraction`
subtraction: B's sign is flipped, then the two are added

### `S.ieee.flip`
Flip the sign of B

### `S.ieee.becomes`
B becomes {formula}

### `S.ieee.infMinusInf`
infinity plus minus infinity

### `S.ieee.infOperand`
An operand is infinite: the result is that infinity

### `S.ieee.align`
Align the exponents

### `S.ieee.alignDetail`
write both as an integer times 2^{e}: A = {a}, B = {b}

### `S.ieee.addSig`
Add the aligned significands

### `S.ieee.zeroSum`
The sum is exactly zero

### `S.ieee.zeroSign`
the sign of a zero sum is {sign} {why}

### `S.ieee.negative`
negative

### `S.ieee.positive`
positive

### `S.ieee.bothZeros`
(both operands were zeros of one sign)

### `S.ieee.roundDown`
when rounding toward -infinity

### `S.ieee.otherModes`
in every other mode

### `S.ieee.normalise`
Normalise

### `S.ieee.leading`
the leading 1 is at 2^{e}

### `S.ieee.overflow`
Overflow

### `S.ieee.above_emax`
the exponent is above {emax}, so the result is {result} in this mode

### `S.ieee.infinity`
infinity

### `S.ieee.largest`
the largest finite number

### `S.ieee.signs`
The sign is the exclusive-or of the two signs

### `S.ieee.infTimesZero`
infinity times zero

### `S.ieee.infResult`
An operand is infinite: the result is an infinity

### `S.ieee.zeroResult`
An operand is zero: the result is a zero

### `S.ieee.multiply`
Multiply the significands and add the exponents

### `S.ieee.multiplyDetail`
{a} x {b} = {m}; the exponents add: 2^{ea} x 2^{eb} = 2^{e}

### `S.ieee.nanPattern`
NaN: exponent all 1s, fraction not 0 (top fraction bit 1 for a quiet NaN)

### `S.ieee.infPattern`
Infinity: exponent all 1s, fraction 0

### `S.ieee.ratio`
Read the value as an exact ratio

### `S.ieee.findPower`
Normalise: find the power of 2

### `S.ieee.power`
2^{e} <= |value| < 2^{next}{subnormal}

### `S.ieee.subnormal`
, below the smallest normal exponent {emin}, so the result is subnormal

### `S.ieee.emaxOnly`
the exponent is above {emax}
