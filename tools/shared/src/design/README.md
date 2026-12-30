# tools/shared/src/design

The design-flow data contract: how customer requirements, engineering requirements, interfaces and blocks link by id. Pure data and functions. No DOM, no storage, no UI. Import from `index.js`.

Parent: [tools/shared/src](../README.md). Consumers (per `docs`): Block Diagram, Doc Generator, Interface Definition, Requirements. Status: draft (PLAN1).

## Who holds what

```mermaid
flowchart LR
  RQ["Requirements v2<br/>CRs C1, ERs R1, approval, ER verification"]
  IFS["design-interfaces/0.1<br/>interfaces I1, properties P1, verification per side"]
  BD["Block Diagram<br/>blocks b1, arrows e1"]
  IFS -->|"erIds"| RQ
  IFS -->|"from, to (block ids)"| BD
  BD -->|"edge.interfaceId"| IFS
  T["trace(docs)"] --> RQ & IFS & BD
  P["populate(docs)"] --> IFS
```

| Document | Holds | Links by id |
|---|---|---|
| Requirements (v2) | CRs `C1`, ERs `R1`, approval, ER verification | ER to CRs |
| `design-interfaces/0.1` | interfaces `I1`, properties `P1` (written `I1.P1`), verification per side | to ERs and blocks |
| Block Diagram | blocks `b1`, arrows `e1` | arrow to interface (`edge.interfaceId`) |

Any tool may create an interface. Each document works alone: a missing one is not checked and nothing is written for it.

## Files

| File | Holds |
|---|---|
| `index.js` | Re-exports `schema.js`, `interfaceName`, `readDiagram`, `readInterfaces`, `readRequirements`, `populate`, `trace` |
| `schema.js` | `INTERFACE_FORMAT = "design-interfaces/0.1"`, `OUTSIDE`, `SYSTEM`, `MIN_PROPERTIES = 3`, `WHY_KINDS`, `HOW_KINDS`, `RESULTS`, `newCheck`, `newInterfaceSet`, `addInterface`, `removeInterface`, `addProperty`, `problems` |
| `read.js` | `readRequirements`, `readDiagram`, `readInterfaces`, `interfaceName`: tolerant readers returning one plain shape or `null` |
| `interface.js` | `setInterface`, `setProperty`, `removeProperty`, `boundary`, `fromArrows`, `arrowsDiffer`, `interfaceFlags` |
| `link.js` | `arrowLinkFlags`, `stubInterfaces`, `followNames` (a rename in the diagram, taken over by the linked interfaces) |
| `merge.js` | `rebaseSet` (two editors of one set), `joinSet`, `flushSet`, `setChanged` (the editors open in one page) |
| `ends.js` | `fits(interface, arrow)`: whether an arrow's ends match an interface's |
| `populate.js` | `populate(docs)`: interface set with stubs, arrow links and arrows to draw |
| `trace.js` | `trace(docs)`: the traceability flags |
| `nav.js` | `TOOL_PAGES`, `toolHref(tool, id, { workbench })`, `targetId(hash)`, `focusTarget`, `openTool`: jump from a flag to the tool that owns it |

`nav.js` exports a `toolHref` of its own that differs in meaning from `src/tools.js` `toolHref` (it maps `TOOL_PAGES` and a Workbench tab). Reported in `docs/SCRIBE_HANDOFF.md`.

## Fields

- ER (read by `readRequirements`): `id`, `crIds` (from `customerIds` or the v2 `customerId`), `statement`, `testIdea` (the v2 `verification` text), `approval { by, date }`, `check { setup, steps, passRule, result }`.
- Interface: `id`, `type`, `from`, `to` (`"outside"`, `"system"`, a block id, or null), `fromLabel`, `toLabel`, `erIds`, `pseq`, `properties`; optional `name`, `description`, `signals` (`{ id, name, direction: "forward" | "reverse" | "both", width }`, direction relative to `from`/`to`) and `sseq`, edited in the Block Diagram. The set keeps `seq`. The name `from_to_type` is derived (`interfaceName`), never stored.
- Property: `id`, `name`, `value`, `why { kind: er | block | components, ref, text }`, `how { kinds: [calculation, simulation, datasheet], text }`, `checks { <block id>: check }`.
- `result` is `""`, `"pass"` or `"fail"`.

```js
newInterfaceSet = () => ({ format: INTERFACE_FORMAT, seq: 0, interfaces: [] })
```

## Functions

| Function | In | Out |
|---|---|---|
| `readRequirements`, `readDiagram`, `readInterfaces` | parsed JSON | one plain shape, or null |
| `problems` | interface set | shape problems as text |
| `newInterfaceSet`, `addInterface`, `addProperty`, `removeInterface`, `newCheck` | values | new values; inputs unchanged |
| `trace` | `{ requirements?, diagram?, interfaces? }` | `[{ code, id, severity: "warn" }]` |
| `populate` | `{ diagram?, interfaces? }` | interface set with stubs, arrow links, arrows to draw |

Flag codes: `orphan-cr`, `orphan-er`, `unknown-cr`, `er-unapproved`, `er-unverified`, `er-failed`, `missing-end`, `unknown-block`, `orphan-interface`, `unknown-er`, `few-properties`, `no-value`, `no-why`, `unknown-why`, `no-how`, `unverified`, `failed`, `unlinked-arrow`, `unknown-interface`, `end-mismatch`, `no-arrow`.

## Not yet (from the original plan; verify before relying)

- The Requirements tool saved no `customerIds`, `approval` or `check` when this was written (step 2); it reused the highest deleted CR or ER id.
- The Block Diagram did not keep `interfaceId` (step 6).
- Version 1 requirement files are not read here.

## Tests

Fixtures: `../../test/fixtures/design/`. Test: `../../test/design.test.js`. Run `quarto run tools/shared/test/run.js` from the repository root.

## How to extend

Add a flag code in `trace.js` or `interface.js`, with a case in `design.test.js`. A new document kind gets its own `read*` function here and a branch in `trace` and `populate`; keep each document working alone.
