# number-systems

## STEP

### `STEP.expand`
Write each digit times its place value

### `STEP.sum`
Add the terms

### `STEP.divide`
Divide by {b}; keep the remainder

### `STEP.readUp`
Read the remainders from bottom to top

### `STEP.multiply`
Multiply the fraction by {b}; keep the whole part

### `STEP.readDown`
Read the whole parts from top to bottom

### `STEP.repeats`
The fraction repeats from row {k}

### `STEP.stopped`
Stopped after {k} digits

### `STEP.split`
Write each digit as {k} bits

### `STEP.pad`
Pad with zeros

### `STEP.group`
Group the bits in {k}s from the point

### `STEP.range`
Check the range for {n} bits

### `STEP.magnitude`
Write the magnitude in {n} bits

### `STEP.sameBits`
A value of 0 or more is written the same way in every system it fits

### `STEP.signBit`
Sign-magnitude: set the leftmost bit to 1

### `STEP.invert`
Invert every bit of the magnitude (ones' complement)

### `STEP.addOne`
Add 1 (two's complement)

### `STEP.weights`
Check by weights

### `STEP.pattern`
Write the pattern in {n} bits

### `STEP.lookSign`
Look at the leftmost bit

### `STEP.clearSign`
Sign-magnitude: clear the leftmost bit

### `STEP.invertAll`
Invert every bit

### `STEP.readMagnitude`
Read the bits as the magnitude

### `STEP.readValue`
Read the bits as a number

### `STEP.extendSign`
Sign extension: copy the leftmost bit into the {k} new bits

### `STEP.extendMag`
Sign extension: keep the sign bit leftmost and fill the {k} new bits with 0

### `STEP.extendZero`
Fill the {k} new bits with 0

### `STEP.addColumns`
Add the columns from the right; a column that reaches {b} writes the rest and carries 1

### `STEP.addInverted`
Add A, the changed B and 1 (the carry into the right column is 1)

### `STEP.invertB`
Invert every bit of B

### `STEP.complementB`
Replace each digit of B by {m} minus that digit

### `STEP.columnGrid`
Carries, the two numbers and the sum

### `STEP.unsignedOverflow`
Unsigned: a carry out of the left column means the sum does not fit in {n} bits

### `STEP.twosFlag`
Two's complement: compare the carry into and out of the sign column

### `STEP.borrow`
Carry out 1 means no borrow; carry out 0 means a borrow

### `STEP.checkValue`
Check by value

### `STEP.bcdEncode`
Write each digit of {name} as 4 bits

### `STEP.bcdPlain`
Compare with the number in plain binary

### `STEP.bcdPad`
Pad on the left with {k} zero bits to make whole groups of 4

### `STEP.bcdGroup`
Split the bits into groups of 4

### `STEP.bcdRead`
Read each group as a decimal digit

### `STEP.bcdAdd`
Add each pair of digits and the carry as 4-bit numbers; if the sum is more than 1001 (9), add 0110

### `STEP.bcdJoin`
Write the corrected digits; a final carry is a new leading digit 0001

### `STEP.grayEncode`
Keep the leftmost bit; each next Gray bit is the XOR of two neighboring binary bits

### `STEP.grayDecode`
Keep the leftmost bit; each next binary bit is the last binary bit XOR the Gray bit

### `STEP.xs3Encode`
Add 3 to each decimal digit and write it as 4 bits

### `STEP.xs3Decode`
Read each group of 4 bits and subtract 3

### `STEP.offsetBias`
The bias for {n} bits is half of the number of patterns

### `STEP.offsetAdd`
Add the bias to the value

### `STEP.offsetSubtract`
Read the bits as unsigned, then subtract the bias

### `STEP.text`
{label}

### `STEP.fxScale`
Multiply by 2^{n} to get the raw integer

### `STEP.fxRange`
Check that the raw integer fits

### `STEP.fxBits`
Write the raw integer in {w} bits

### `STEP.fxPoint`
Put the binary point after the first {m} bits

### `STEP.fxOperand`
Write {name} as a raw integer and as bits

### `STEP.flSign`
Sign bit: 1 for a negative number, 0 otherwise

### `STEP.flExponent`
Add the bias {bias} to the exponent

### `STEP.flFraction`
Keep the bits after the leading digit as the fraction

### `STEP.flPack`
Pack the sign, exponent and fraction

### `STEP.flUnpack`
Split the bits into sign, exponent and fraction

### `STEP.flRead`
Rebuild the number from the fields

### `STEP.flOperand`
Write {name} in the format

## UI

### `UI.tasks.0`
Convert

### `UI.tasks.1`
Signed

### `UI.tasks.2`
Add and subtract

### `UI.tasks.3`
BCD

### `UI.tasks.4`
Fixed point

### `UI.tasks.5`
Floating point

### `UI.tasks.6`
Codes

### `UI.codeModes.gray`
Binary to Gray

### `UI.codeModes.ungray`
Gray to binary

### `UI.codeModes.xs3`
Decimal to excess-3

### `UI.codeModes.unxs3`
Excess-3 to decimal

### `UI.codeModes.offset`
Decimal to offset binary

### `UI.codeModes.unoffset`
Offset binary to decimal

### `UI.task`
Task

### `UI.number`
Number

### `UI.fromBase`
From base

### `UI.toBase`
To base

### `UI.answer`
Answer

### `UI.convertedBack`
Converted back

### `UI.workedSteps`
Worked steps

### `UI.reference`
Reference

### `UI.stepThrough`
Step through

### `UI.nextStep`
Next step

### `UI.previousStep`
Previous step

### `UI.value`
Value

### `UI.width`
Width in bits

### `UI.enteredAs`
Entered as

### `UI.system`
System

### `UI.extendTo`
Extend to

### `UI.readBack`
Read back by weights

### `UI.checkedByValue`
Checked by value

### `UI.firstNumber`
First number

### `UI.secondNumber`
Second number

### `UI.operation`
Operation

### `UI.ops.add`
Add

### `UI.ops.sub`
Subtract

### `UI.carry`
Carry

### `UI.carryOutHead`
Out

### `UI.column`
Column

### `UI.sumRow`
Sum

### `UI.bcdModes.encode`
Decimal to BCD

### `UI.bcdModes.decode`
BCD to decimal

### `UI.bcdModes.add`
Add in BCD

### `UI.bcdNumber`
Number

### `UI.name`
Number systems converter

### `UI.sample`
Sample

### `UI.valueGroup`
Value

### `UI.format`
Format

### `UI.operands`
Operands

### `UI.rounding`
Rounding

### `UI.representation`
Representation

### `UI.onOverflow`
On overflow

### `UI.integerBits`
Integer bits, m

### `UI.fractionBitsN`
Fraction bits, n

### `UI.exponentBits`
Exponent bits

### `UI.fractionBits`
Fraction bits

### `UI.outputs.codes`
Code conversion

### `UI.outputs.add`
Binary addition

### `UI.outputs.bcd`
BCD conversion

### `UI.outputs.convert`
Base conversion

### `UI.outputs.signed`
Signed number

### `UI.outputs.fixed`
Fixed-point output

### `UI.outputs.float`
Floating-point output

## COLS

### `COLS.divide`
Divide

### `COLS.quotient`
Quotient

### `COLS.remainder`
Remainder

### `COLS.digit`
Digit

### `COLS.multiply`
Multiply

### `COLS.product`
Product

### `COLS.wholePart`
Whole part

### `COLS.bcdCols.0`
Place

### `COLS.bcdCols.1`
A

### `COLS.bcdCols.2`
B

### `COLS.bcdCols.3`
Carry in

### `COLS.bcdCols.4`
A + B + carry

### `COLS.bcdCols.5`
More than 9?

### `COLS.bcdCols.6`
Add 0110

### `COLS.bcdCols.7`
Digit

### `COLS.bcdCols.8`
Carry out

### `COLS.bits`
Bits

### `COLS.decimal`
Decimal

### `COLS.binary`
Binary

### `COLS.hex`
Hexadecimal

### `COLS.bcd`
BCD

### `COLS.system`
System

## FRAME

### `FRAME.empty`
Type a number, or choose a sample.

### `FRAME.later`
This task is built in a later step. It is not available yet.

### `FRAME.refDigits`
Digits

### `FRAME.refRanges`
Ranges

### `FRAME.refSame`
The same bits in each system

### `FRAME.noBcd`
none

### `FRAME.rangeFor`
{n} bits

### `FRAME.stepOf`
Step {i} of {n}

### `FRAME.sample`
Choose a sample…

### `FRAME.checkFailed`
The check does not match the answer.

### `FRAME.cut`
cut after {k} digits

### `FRAME.extendedTo`
Extended to {k} bits

### `FRAME.doesNotFit`
does not fit

### `FRAME.rangeHead.0`
System

### `FRAME.rangeHead.1`
Smallest

### `FRAME.rangeHead.2`
Largest

### `FRAME.rangeHead.3`
Fits

### `FRAME.addOverflow`
! overflow, it does not fit in {n} bits

### `FRAME.yes`
yes

### `FRAME.no`
no

### `FRAME.typeName`
Type {name}, or choose a sample.

### `FRAME.hints.fixed`
Qm.n has m integer bits and n fraction bits, m + n bits in all. In a signed (two's complement or sign-magnitude) format the sign bit is one of the m integer bits, so Q1.15 is 16 bits. An unsigned format is written UQm.n. A value is a decimal such as -2.75 or a fraction such as 1/3; a bit pattern is hexadecimal, or binary with the prefix 0b.

### `FRAME.hints.float`
A value is a decimal such as 0.1, a fraction such as 1/3, or inf, -inf, nan or -0. A bit pattern is hexadecimal, or binary with the prefix 0b. With the entry set to Value, each operand is first rounded to the format.

## NAMES

### `NAMES.system.unsigned`
Unsigned

### `NAMES.system.signmag`
Sign-magnitude

### `NAMES.system.ones`
Ones' complement

### `NAMES.system.twos`
Two's complement

### `NAMES.base.2`
Binary

### `NAMES.base.10`
Decimal

### `NAMES.base.16`
Hexadecimal

### `NAMES.baseWord.2`
binary

### `NAMES.baseWord.10`
decimal

### `NAMES.baseWord.16`
hexadecimal

### `NAMES.digitHelp.2`
use 0 and 1

### `NAMES.digitHelp.10`
use 0 to 9

### `NAMES.digitHelp.16`
use 0 to 9 and A to F

### `NAMES.op.convert`
Convert

### `NAMES.op.add`
Add

### `NAMES.op.sub`
Subtract

### `NAMES.op.mul`
Multiply

### `NAMES.entry.value`
Value

### `NAMES.entry.bits`
Bit pattern

### `NAMES.float.half`
Half (16 bits)

### `NAMES.float.single`
Single (32 bits)

### `NAMES.float.double`
Double (64 bits)

### `NAMES.float.custom`
Custom

### `NAMES.representation.0`
Unsigned

### `NAMES.representation.1`
Two's complement

### `NAMES.representation.sm`
Sign-magnitude

### `NAMES.overflow.wrap`
Wrap around

### `NAMES.overflow.saturate`
Saturate

### `NAMES.field.sign`
Sign

### `NAMES.field.exponent`
Exponent

### `NAMES.field.fraction`
Fraction

### `NAMES.flag.invalid`
invalid

### `NAMES.flag.overflow`
overflow

### `NAMES.flag.underflow`
underflow

### `NAMES.flag.inexact`
inexact

### `NAMES.floatClass.subnormal`
subnormal

### `NAMES.floatClass.infinity`
infinity

### `NAMES.floatClass.nan`
NaN

## ERRORS

### `ERRORS.width`
The width must be a whole number from 1 to {max}.

### `ERRORS.signNotDecimal`
A sign goes only with decimal entry. A {base} entry is a bit pattern; choose decimal to enter a negative number.

### `ERRORS.signNeedsDigits`
A sign needs digits after it.

### `ERRORS.noDigits`
No digits after the prefix.

### `ERRORS.notDigit`
"{ch}" is not a {base} digit ({help}).

### `ERRORS.baseRange`
A base must be a whole number from 2 to 16.

### `ERRORS.noSign`
{which}: a sign is not used here. Type the digits only.

### `ERRORS.wholeOnly`
{which}: only whole numbers are added here.

### `ERRORS.firstTooWide`
First number needs {len} bits, but the width is {n}.

### `ERRORS.secondTooWide`
Second number needs {len} bits, but the width is {n}.

### `ERRORS.maxDigits`
Use at most {max} digits.

### `ERRORS.maxDigitsBits`
Use at most {max} digits ({bits} bits).

### `ERRORS.decimalOnly`
{which}: type decimal digits only (0 to 9).

### `ERRORS.bitsOnly`
Type bits only (0 and 1).

### `ERRORS.groupsOf4`
Use bits 0 and 1, in groups of 4.

### `ERRORS.notXs3`
{group} is not an excess-3 digit. The digits run from 0011 to 1100.

### `ERRORS.integerOnly`
Type a whole number, such as -45.

### `ERRORS.offsetRange`
The value does not fit. The range is {min} to {max}.

### `ERRORS.tooManyBits`
The pattern has more than {n} bits.

### `ERRORS.notBcd`
{g} is not a BCD digit: it is {v} in decimal. A BCD digit is 0000 to 1001.

### `ERRORS.chooseSystem`
Choose a system.

### `ERRORS.tooWide`
{source} needs {len} bits, but the width is {n}. The largest pattern is {largest}.

### `ERRORS.newWidth`
The new width must be a whole number larger than {n}, up to {max}.

## TEXT

### `TEXT.codeOut.gray`
Gray

### `TEXT.codeOut.ungray`
Binary

### `TEXT.codeOut.xs3`
Excess-3

### `TEXT.codeOut.unxs3`
Decimal

### `TEXT.codeOut.offset`
Offset binary

### `TEXT.codeOut.unoffset`
Decimal

### `TEXT.column`
column {i}: {terms} = {rest}: write {digit}, carry {carry}

### `TEXT.carryOut`
carry out {c}

### `TEXT.withCarry`
{sum}, carry out {c}

### `TEXT.invertedB`
Inverted B

### `TEXT.complementedB`
{m} − B digits

### `TEXT.noBorrow`
A is not less than B, so there is no borrow and the answer is not negative

### `TEXT.hasBorrow`
A is less than B: there is a borrow, so the answer is negative

### `TEXT.difference`
Difference

### `TEXT.wrapped`
{a} − {b} = {d} (the digits are {base}^{n} − {m} = {want})

### `TEXT.borrow`
Borrow

### `TEXT.borrowNo`
no, {a} − {b} = {d}

### `TEXT.borrowYes`
yes, {a} − {b} is negative

### `TEXT.sum`
Sum

### `TEXT.unsignedOver`
carry out 1: the sum does not fit, so unsigned overflow

### `TEXT.unsignedFits`
carry out 0: the sum fits, so no unsigned overflow

### `TEXT.carryIn`
carry into the sign column: {c}

### `TEXT.carryOff`
carry out of the sign column: {c}

### `TEXT.twosOver`
different, so two's-complement overflow

### `TEXT.twosFits`
the same, so no two's-complement overflow

### `TEXT.unsignedRange`
unsigned: {line}, range {min} to {max}: {fit}

### `TEXT.twosRange`
two's complement: {line}, range {min} to {max}: {fit}

### `TEXT.fits`
fits

### `TEXT.doesNotFit`
does not fit

### `TEXT.flagsAgree`
the flags agree with the range test: {answer}

### `TEXT.unsigned`
Unsigned

### `TEXT.twos`
Two's complement

### `TEXT.digitsAgree`
the digits agree

### `TEXT.digitsDisagree`
the digits do not agree

### `TEXT.theNumber`
the number

### `TEXT.plainBinary`
{d} in plain binary = {plain}

### `TEXT.bcdBits`
BCD has {bcd} bits; plain binary has {plain}

### `TEXT.readGroups`
read each group as a digit: {back}

### `TEXT.bcd`
BCD

### `TEXT.plainBinaryLabel`
Plain binary

### `TEXT.readsBack`
{bcd} reads back as {back}

### `TEXT.bitCount`
{n} bits

### `TEXT.groupCount.one`
{n} group of 4 bits

### `TEXT.groupCount.other`
{n} groups of 4 bits

### `TEXT.writeDigits`
write each digit of {value} as 4 bits: {bits}

### `TEXT.groupsAgree`
the groups agree (leading zero groups aside)

### `TEXT.groupsDisagree`
the groups do not agree

### `TEXT.decimal`
Decimal

### `TEXT.corrected.one`
{n} digit corrected

### `TEXT.corrected.other`
{n} digits corrected

### `TEXT.noneCorrected`
no digit needed correcting

### `TEXT.fitsIn`
{v} fits in {list}

### `TEXT.fitsNone`
{v} fits in none

### `TEXT.notIn`
; does not fit in {list}

### `TEXT.negative`
{bit}, so the number is negative

### `TEXT.notNegative`
{bit}, so the number is not negative

### `TEXT.valueIs`
{bits} = {mag}, so the value is {value}

### `TEXT.negativeZero`
\s(negative zero)

### `TEXT.none`
(none)

### `TEXT.overflowLine`
! overflow, {name}: {message}

### `TEXT.rangeIs`
the range is {min} to {max}

### `TEXT.rawLine`
{text} = raw {raw} = {bits}

### `TEXT.readsRaw`
the bits read back as raw {raw}, which is {value}

### `TEXT.withinStep`
within one step of what was typed

### `TEXT.rawAgrees`
raw {x} {op} {y} agrees

### `TEXT.hex`
Hexadecimal

### `TEXT.value`
Value

### `TEXT.rounded`
Rounded

### `TEXT.storedAs`
stored as {value}

### `TEXT.storedError`
; stored minus typed is {error}

### `TEXT.overflow`
Overflow

### `TEXT.saturated`
! overflow (saturated); the exact result {exact} does not fit

### `TEXT.wrappedAround`
! overflow (wrapped around); the exact result {exact} does not fit

### `TEXT.rebuild`
the fields rebuild {exact}

### `TEXT.withinUlpTyped`
within one unit of the last place of what was typed

### `TEXT.withinUlpExact`
within one unit of the last place of the exact result

### `TEXT.equalsExact`
equals the exact result

### `TEXT.allOnesNan`
the exponent bits are all 1s: NaN

### `TEXT.allOnesInf`
the exponent bits are all 1s: infinity

### `TEXT.signNeg`
negative, so the sign bit is {s}

### `TEXT.signPos`
not negative, so the sign bit is {s}

### `TEXT.subnormalField`
field 0 stands for 2^{emin}, and the leading bit is 0

### `TEXT.expZero`
all exponent bits are 0

### `TEXT.expOnes`
all exponent bits are 1

### `TEXT.significand`
significand {s}; drop the leading {lead}

### `TEXT.bits`
Bits

### `TEXT.flag`
Flag

### `TEXT.cls`
Class

### `TEXT.magnitudeIn`
Magnitude {mag} in {n} bits

### `TEXT.setSign`
Set the sign bit to 1

### `TEXT.addOne`
Add 1

### `TEXT.clearSign`
Clear the sign bit

### `TEXT.magnitudeValue`
Magnitude {mag}, so the value is {value}

## SAMPLE_LABELS

### `SAMPLE_LABELS.signed.0`
-45 as 8 bits

### `SAMPLE_LABELS.signed.1`
1011 0100 as 8-bit two's complement

### `SAMPLE_LABELS.signed.2`
1011 as 4-bit two's complement, extended to 8 bits

### `SAMPLE_LABELS.signed.3`
200 as 8 bits

### `SAMPLE_LABELS.signed.4`
F0 as 8-bit sign-magnitude

### `SAMPLE_LABELS.add.0`
0110 + 0101 as 4 bits

### `SAMPLE_LABELS.add.1`
1001 + 1100 as 4 bits

### `SAMPLE_LABELS.add.2`
3A + 2F hexadecimal

### `SAMPLE_LABELS.add.3`
245 + 316 in base 7

### `SAMPLE_LABELS.add.4`
0011 − 0101 as 4 bits

### `SAMPLE_LABELS.add.5`
5C − 2F hexadecimal

### `SAMPLE_LABELS.convert.0`
2A.C hexadecimal to decimal

### `SAMPLE_LABELS.convert.1`
156 decimal to hexadecimal

### `SAMPLE_LABELS.convert.2`
0.3 decimal to binary

### `SAMPLE_LABELS.convert.3`
10110110.1 binary to hexadecimal

### `SAMPLE_LABELS.convert.4`
45.25 decimal to binary

### `SAMPLE_LABELS.bcd.0`
395 to BCD

### `SAMPLE_LABELS.bcd.1`
0011 1001 0101 to decimal

### `SAMPLE_LABELS.bcd.2`
58 + 27 in BCD

### `SAMPLE_LABELS.bcd.3`
99 + 99 in BCD

### `SAMPLE_LABELS.bcd.4`
1010 is not a BCD digit

### `SAMPLE_LABELS.fixed.0`
Q4.4: encode -2.75

### `SAMPLE_LABELS.fixed.1`
Q1.15: encode 0.1

### `SAMPLE_LABELS.fixed.2`
Q4.4: 7.5 + 1 overflows

### `SAMPLE_LABELS.fixed.3`
Q4.4: 1.5625 x 1.5625

### `SAMPLE_LABELS.fixed.4`
Q4.4 sign-magnitude: encode -0

### `SAMPLE_LABELS.codes.0`
1010 binary to Gray

### `SAMPLE_LABELS.codes.1`
1111 Gray to binary

### `SAMPLE_LABELS.codes.2`
395 to excess-3

### `SAMPLE_LABELS.codes.3`
Excess-3 to decimal

### `SAMPLE_LABELS.codes.4`
-45 in 8-bit offset binary

### `SAMPLE_LABELS.codes.5`
01010011 offset binary to decimal

### `SAMPLE_LABELS.float.0`
Single: encode -6.25

### `SAMPLE_LABELS.float.1`
Single: encode 0.1

### `SAMPLE_LABELS.float.2`
Half: encode 1/3

### `SAMPLE_LABELS.float.3`
Single: 0.1 + 0.2

### `SAMPLE_LABELS.float.4`
Half: 65504 + 16 overflows

### `SAMPLE_LABELS.float.5`
Single: infinity - infinity

### `SAMPLE_LABELS.float.6`
Custom e = 4, f = 3: encode 0.1
