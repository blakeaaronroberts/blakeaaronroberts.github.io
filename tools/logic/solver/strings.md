# solver

## GOALS

### `GOALS.sop`
Minimal sum of products (SOP)

### `GOALS.pos`
Minimal product of sums (POS)

### `GOALS.nand`
NAND-only form

### `GOALS.nor`
NOR-only form

## S

### `S.name`
Boolean Solver

### `S.samples.0`
Distributive: (A + B)(A + C)

### `S.samples.1`
Absorption and consensus: AB + A'C + BC

### `S.samples.2`
Product of sums: AB + A'C

### `S.samples.3`
NAND-only: AB + C'

### `S.samples.4`
NOR-only: (A + B)C'

### `S.samples.5`
Prove De Morgan: (AB)' = A' + B'

### `S.samples.6`
Prove (and fail): A + B = AB

### `S.sample`
Sample

### `S.chooseSample`
Choose a sample…

### `S.open`
Open function file…

### `S.openTitle`
Read a function/0.1 file: its expression, or its smallest sum of products

### `S.expression`
Expression

### `S.secondExpression`
Second expression

### `S.goal`
Goal

### `S.prove`
Prove two expressions equal

### `S.yourTurn`
Your turn

### `S.secondHint`
Second expression:

### `S.sampleGroup`
Sample and files

### `S.working`
Working

### `S.turnLabel`
\sYour turn: I choose the law for each line

### `S.hint`
Type one expression. A' or ~A is NOT, AB or A*B is AND, + is OR, ^ is XOR. Start with a name, such as  Y = , to label the steps; without one it is F.

### `S.workingLabel`
Boolean working

### `S.substeps.one`
{n} substep

### `S.substeps.other`
{n} substeps

### `S.times`
\s×{n}

### `S.includeSubsteps`
\sInclude substeps in copies and exports

### `S.canonical`
Algebra from the canonical sum of minterms to the minimal form

### `S.backwards`
Read backwards.\s

### `S.wholeLine`
Applied to the whole line.

### `S.removed`
Removed\s

### `S.appliedTo`
Applied to\s

### `S.giving`
\sgiving\s

### `S.given`
given

### `S.notSmallest`
This form is correct but the tool could not confirm it is the smallest.

### `S.rows.one`
{n} row

### `S.rows.other`
{n} rows

### `S.checked`
Every line equals the original expression on all {rows} of its truth table (checked in code before it is shown).

### `S.checkedBoth`
Every line equals both expressions on all {rows} of the truth table (checked in code before it is shown).

### `S.checkedOwn`
Every line equals its own expression on all {rows} of the truth table.

### `S.copySteps`
Copy steps

### `S.markdown`
Markdown

### `S.copyLatex`
Copy LaTeX

### `S.copyLatexTitle`
An aligned block, one line per step, with the law named

### `S.download`
Download function file

### `S.downloadTitle`
The result as a function/0.1 file, for the truth table generator and the other logic tools

### `S.noFunctionFile`
Could not make the function file: {message}

### `S.lawPick`
Law for the next line

### `S.check`
Check

### `S.correct`
Yes: {law}.

### `S.notThatLaw`
That is not the law used for the next line in this working. Another law might also apply to the line, so try again, or press Hint.

### `S.hintButton`
Hint

### `S.nextUses`
The next line uses {law}.

### `S.showNext`
Show the next line

### `S.lastLine`
That is the last line.

### `S.whichLaw`
Which law turns line {from} into line {to}?

### `S.notEqual`
\sNot equal: they differ on {rows} of {total}

### `S.first`
First

### `S.second`
Second

### `S.counterexample`
A counterexample: {values} gives {a} for the first and {b} for the second.

### `S.listed`
The first {n} are listed.

### `S.typeTwo`
Type two expressions, or choose a sample.

### `S.typeOne`
Type an expression, or choose a sample.

### `S.equal`
\sEqual

### `S.chain`
The chain reduces the first expression to its minimal sum of products, then follows the second expression's reduction backwards. Laws are equalities, so each reversed line uses the same law.

### `S.firstExpression`
First expression

### `S.secondExpressionHeading`
Second expression

### `S.steps.one`
{n} step

### `S.steps.other`
{n} steps

### `S.summary`
{goal}: {steps}. Inputs: {inputs}.

### `S.badJson`
{file} is not valid JSON: {message}

### `S.noSchema`
The function schema did not load, so the file cannot be checked.

### `S.noForm`
{file} has no expression or sum of products to work on.

### `S.opened`
Opened {file}.

### `S.openedDontCares`
Opened {file} (it has don't-care rows; the solver treats them as the rows the expression gives).

### `S.tooMany`
{n} inputs is too many: this tool takes at most {max}.

### `S.noFormHere`
This function has no expression or sum of products to work on.

### `S.failedCheck`
A step failed its check against the truth table (line {line}), so no steps are shown. This is a fault in the tool, not in your expression; please report the expression.

### `S.notSop`
The simplifier did not end in a sum of products.

### `S.trivial`
This function is a constant or a single literal, so it needs no gates beyond an inverter at most.

### `S.nandNote`
Two levels of NAND gates: the first level has one NAND for each product term of the minimal SOP, and the second NANDs their outputs. A complemented input needs an inverter, which is a NAND with its inputs tied together.

### `S.norNote`
Two levels of NOR gates: the first level has one NOR for each sum of the minimal POS, and the second NORs their outputs. A complemented input needs an inverter, which is a NOR with its inputs tied together.

### `S.unknownGoal`
Unknown goal "{goal}".

### `S.usesInputs`
This expression uses {n} inputs; the tool takes at most {max}.

### `S.useInputs`
These expressions use {n} inputs; the tool takes at most {max}.

### `S.firstError`
First expression: {message}

### `S.secondError`
Second expression: {message}

### `S.twoReductions`
The truth tables match, so the expressions are equal. Their reductions end in two different sums of products of the same size, so one chain of laws does not join them; each reduction is shown.
