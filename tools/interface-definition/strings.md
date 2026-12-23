# interface-definition

## STRINGS

### `STRINGS.toolName`
Interface Definition

### `STRINGS.title`
Interface Definition

### `STRINGS.count`
{n} interfaces

### `STRINGS.countOne`
1 interface

### `STRINGS.empty`
No interfaces yet.

### `STRINGS.add`
Add

### `STRINGS.addHead`
Add interface

### `STRINGS.addIn`
From outside

### `STRINGS.addOut`
To outside

### `STRINGS.addInternal`
Between blocks

### `STRINGS.addHelp`
Pick a starting point, then fill in the interface below.

### `STRINGS.added`
Added {id}.

### `STRINGS.removed`
Removed {id}.

### `STRINGS.undone`
Undone.

### `STRINGS.redone`
Redone.

### `STRINGS.loaded`
Loaded.

### `STRINGS.remove`
Remove interface

### `STRINGS.removeProperty`
Remove property

### `STRINGS.addProperty`
Add property

### `STRINGS.fillCommon`
Add suggested properties

### `STRINGS.nameLabel`
Name

### `STRINGS.from`
From

### `STRINGS.to`
To

### `STRINGS.type`
Type

### `STRINGS.typePick`
Choose a type

### `STRINGS.ers`
Engineering requirements (ids, separated by commas)

### `STRINGS.outside`
Outside

### `STRINGS.system`
System (block not chosen)

### `STRINGS.unset`
Not set

### `STRINGS.outsideLabel`
Name of what is outside

### `STRINGS.boundaryIn`
System interface, in (outside_to_type)

### `STRINGS.boundaryOut`
System interface, out (from_outside_type)

### `STRINGS.propertiesHead`
Properties ({n}; at least 3)

### `STRINGS.endsHead`
Ends

### `STRINGS.endsHelp`
Where the interface starts and where it ends.

### `STRINGS.typeHead`
Type and requirements

### `STRINGS.typeHelp`
The type suggests properties. Link the requirements this interface meets.

### `STRINGS.propertiesHelp`
Give each property a value, then say why it is that value and how you know.

### `STRINGS.noProperties`
No properties yet.

### `STRINGS.propName`
Property

### `STRINGS.propValue`
Value

### `STRINGS.propUnit`
Unit

### `STRINGS.unitNone`
No unit

### `STRINGS.chipOk`
Ready

### `STRINGS.chipWarn`
{n} to fix

### `STRINGS.whyHead`
Why is this value what it is?

### `STRINGS.whyKind`
Enforced by

### `STRINGS.whyEr`
An engineering requirement

### `STRINGS.whyBlock`
Another block

### `STRINGS.whyComponents`
This block's components

### `STRINGS.whyRef`
Which

### `STRINGS.whyText`
Because

### `STRINGS.howHead`
How do you know your design meets it?

### `STRINGS.howCalculation`
Calculation

### `STRINGS.howSimulation`
Simulation

### `STRINGS.howDatasheet`
Datasheet

### `STRINGS.howText`
Where is the evidence

### `STRINGS.resultsHead`
Flags

### `STRINGS.noFlags`
No problem found.

### `STRINGS.builderHead`
Interface

### `STRINGS.builderEditing`
Editing {id}

### `STRINGS.saveInterface`
Save

### `STRINGS.cancel`
Cancel

### `STRINGS.edit`
Edit

### `STRINGS.del`
Delete

### `STRINGS.listHead`
Interfaces

### `STRINGS.ungrouped`
Ungrouped

### `STRINGS.whyHowToggle`
Why and how

### `STRINGS.noBlocks`
No blocks yet

### `STRINGS.ersHelp`
Comma-separated ER ids

### `STRINGS.summaryOk`
no problem found

### `STRINGS.summaryFix`
{n} to fix

### `STRINGS.summaryLine`
From {from} to {to}, type {type}, {n} properties

### `STRINGS.noType`
no type

### `STRINGS.saved`
Saved {id}.

### `STRINGS.suggestHead`
Suggested properties

### `STRINGS.jumpDraft`
{id} (in the builder): {n} to fix

### `STRINGS.systemShort`
System

### `STRINGS.checkerHead`
Checker

### `STRINGS.flagsHead`
Flags

### `STRINGS.fixHead`
To fix

### `STRINGS.nothingToFix`
Nothing to fix.

### `STRINGS.showExample`
Example

### `STRINGS.weak`
Weak:

### `STRINGS.strong`
Stronger:

### `STRINGS.stateProblem`
problem found

### `STRINGS.stateOk`
no problem found

### `STRINGS.stateFix`
fix

### `STRINGS.stateHint`
check

### `STRINGS.stateAsk`
ask yourself

### `STRINGS.jumpTo`
{id}: {n} to fix

### `STRINGS.rows.ends.label`
Ends

### `STRINGS.rows.ends.explain`
Both ends are set, and each names a block in the Block Diagram or the outside.

### `STRINGS.rows.type.label`
Type

### `STRINGS.rows.type.explain`
The interface has a type, such as power or data, so you know which properties to give.

### `STRINGS.rows.ers.label`
Linked requirements

### `STRINGS.rows.ers.explain`
A system interface comes from an engineering requirement; link its id.

### `STRINGS.rows.value.label`
Value

### `STRINGS.rows.value.explain`
Every property has a value with its unit, and each interface has at least three properties.

### `STRINGS.rows.why.label`
Why

### `STRINGS.rows.why.explain`
Each value says why it is what it is: a requirement, another block, or this block's components.

### `STRINGS.rows.how.label`
How

### `STRINGS.rows.how.explain`
Each value says how you know your design meets it: a calculation, a simulation or a datasheet.

### `STRINGS.rows.arrow.label`
Arrow

### `STRINGS.rows.arrow.explain`
The interface is drawn as an arrow in the Block Diagram.

### `STRINGS.flagMissingEnd`
{id}: an end is not set.

### `STRINGS.flagUnknownBlock`
{id}: an end names a block that is not in the Block Diagram.

### `STRINGS.flagOrphanInterface`
{id}: a system interface needs an engineering requirement.

### `STRINGS.flagUnknownEr`
{id}: an engineering requirement id is not in the Requirements.

### `STRINGS.flagFewProperties`
{id}: has fewer than three properties.

### `STRINGS.flagNoValue`
{id}: has no value.

### `STRINGS.flagNoWhy`
{id}: does not say why.

### `STRINGS.flagUnknownWhy`
{id}: the requirement or block it names is not known.

### `STRINGS.flagNoHow`
{id}: does not say how you know.

### `STRINGS.flagNoArrow`
{id}: no arrow in the Block Diagram yet.

### `STRINGS.legacyHead`
Two older copies of the interface properties differ

### `STRINGS.legacyHelp`
The Interface Definition and the Block Diagram each kept their own copy. Choose the one to move over; the other is left untouched.

### `STRINGS.legacyChoice`
Use copy {n}: {props}

### `STRINGS.legacyNone`
Start empty

### `STRINGS.legacyUsed`
Moved the properties over.

### `STRINGS.legacyDeclined`
Started empty.

### `STRINGS.storageFailed`
The browser would not keep this work. Save the file to keep it.

### `STRINGS.exportJson`
JSON (interfaces.json)

### `STRINGS.exportMd`
Markdown (interfaces.md)

### `STRINGS.exported`
Exported {names}.

### `STRINGS.openRequirement`
Open requirement {id}

### `STRINGS.save`
Save a copy

### `STRINGS.loadFailed`
Could not open that file
