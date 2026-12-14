# PLAN1: design-flow alignment

Status: proposed 2026-12-14. Body paths are under `tools/`.

## 1. The flow
Customer requirements (CRs) and a concept become engineering requirements (ERs), each linked to CRs and approved. System interfaces (outside_to_type, from_outside_type) come directly from ERs. Then the top-level architecture, where every arrow has an interface definition of at least three properties, each with value, why, and how you know. Then block schematics and validation, build, block verification, integration, and system verification of ERs.

## 2. Data links
Each module owns one document and only reads the others, linking by stable ID.

| Owner | Holds | Links to |
|---|---|---|
| ER | CRs, ERs, approval | ER to CR IDs |
| Interface Definition | interfaces, properties (value, why, how) | ER IDs; ends are Outside, System or a block ID |
| Block Diagram | blocks, arrows, layout | arrow to interface ID |
| Verification | setup, steps, pass rule, result | property ID + block ID, or ER ID |
| Doc Generator | prose | reads all four |

"Why" is an ER, another block, or this block's components. "How" is calculation, simulation and/or datasheet. Names (`from_to_type`) and diagrams are derived, never retyped.

## 3. Overlaps and gaps
Overlaps:
- `interface-definition/src/config.js` is a second block editor.
- It autosaves its own copy of the diagram (`interface-definition/source` against `block-diagram/source`); `doc-generator/src/sources.js` prefers it even if stale.
- Both editors write arrow labels.
- ER checking exists twice: `requirements/src/rules.js` and `logic/requirements/src/traits.js`.

Gaps:
- Interfaces need blocks first, and the system view refuses edits.
- No interface-to-ER link, why, or how. `block-diagram/src/doc.js` stores name/value strings capped at 200 characters.
- `doc-generator/src/autofill.js` leaves why/how blank; typing there stops autofill, so values can drift. The three-property warning appears only here.
- "Outside" is a block tagged `external`, not the naming described.
- ERs take one CR or none, with no approval (`requirements/src/model.js`).
- Measure and unit are flagged, not enforced.
- No structured verification; no required block count.
- `doc-generator/src/state.js` reads browser sources automatically only when it holds none.

## 4. ER components
A sentence of insertable chips with free text between: opener (shall, must, 9 out of 10 users); action and object; measure (comparator, value and unit as one chip); condition (when, while, after); time (within, for, every); environment; reference (standard or baseline). CR links and test idea sit beside the sentence. Store `parts` and derive `statement`, so existing readers keep working; old ERs open as free text.

## 5. Checker: two headed sections
- **Checked by this site** (hints, not proof): opener; number with unit; vague words; comparative without reference; user-test time limit; compound statements; implementation words; CR link.
- **You check:** necessary, feasible, correct; right level; one meaning to another reader; nothing missing; truly one requirement; testable with your equipment.

Show "no problem found", never "passes".

## 6. Batches
1. Contract: schemas, IDs, pure readers and trace checks in `shared/src/design/`; fixtures cover CR through verification.
2. ER model: `parts.js`, many CR links, approval, migration; old files open unchanged in meaning.
3. ER page: `parts-editor.js`; split checker.
4. Interface model: pure module; move `types.js` use and naming onto it; migrate arrow `props`, asking if the two autosaves differ.
5. Interface page: same form layout as ER (`shared/src/editor/shell/form.js`); flag under three properties.
6. Block Diagram: arrows link to interfaces; unlinked arrows flagged and can create a stub; move system/architecture/block views from `interface-definition/src/views.js`; remove the old editor config.
7. Doc Generator: adapters for ER trace, interface tables, verification; "Refresh sources". Editable Markdown out, `markdown.js` the only LaTeX converter, outlines name adapters as data, hand edits never overwritten. Import/export regression tests first.
8. Verification module: block tests per property, system tests per ER.
9. End-to-end sample project; report orphan CRs, ERs, arrows, unverified properties.

Order: 1 first; 2-3 and 4-6 in parallel; then 7; 8 needs 4; 9 last.

## 7. Questions (recommended default)
1. ER approval: students record approver and date; warn only.
2. Measure and unit: drafts save without them; approval requires them.
3. Several parents for an ER or interface: yes.
4. "outside" replaces external block names: yes, with an optional label.
5. Internal interfaces: draw the arrow in Block Diagram, define in Interface Definition; system interfaces start in the latter.
6. Shared interface verification: each block records its own side.
7. Verification: a separate module.
8. Class block count: editable project setting, unset at first, warning only.

## Decisions (Blake, 2026-12-14)
- Approved all batches and remaining defaults; starts with the data contract after BUG4, BUG5, BUG7.
- ER approval and checks: warn only.
- Interfaces: "Interfaces should be able to be instantiated in any of the applicable tools, populating the others as necessary, and throwing flags as necessary. Just like the rest of our tools, this connection should be able to be severed if an individual tool is embedded somewhere on its own." This replaces question 5 and the single-owner creation rule in sections 2 and 6.
- Verification: fields in ER/interface, no separate module. This replaces question 7, the Verification row in section 2 and batch 8.
