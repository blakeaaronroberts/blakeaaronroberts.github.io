# Design-flow data contract

Draft (PLAN1 step 1). Links customer requirements, engineering requirements, interfaces, blocks, verification and, later,
the document. No DOM, no storage, no UI. No tool uses it yet. Import from `index.js`.

## Who holds what

| Document | Holds | Links by id |
|---|---|---|
| Requirements (v2) | CRs `C1`, ERs `R1`, approval, ER verification | ER to CRs |
| `design-interfaces/0.1` | interfaces `I1`, properties `P1` (in text: `I1.P1`), verification per side | to ERs and blocks |
| Block Diagram | blocks `b1`, arrows `e1` | arrow to interface (`edge.interfaceId`) |

Any tool may create an interface. Each document works alone: a missing one is not checked and nothing is written for it.

## Fields

- ER (read by `readRequirements`): `id`, `crIds` (from `customerIds` or the v2 `customerId`), `statement`, `testIdea`
  (the v2 `verification` text), `approval { by, date }`, `check { setup, steps, passRule, result }`.
- Interface: `id`, `type`, `from`, `to` (`"outside"`, `"system"`, a block id, or null), `fromLabel`, `toLabel`, `erIds`,
  `pseq`, `properties`. The set keeps `seq`. The name `from_to_type` is derived (`interfaceName`), never stored.
- Property: `id`, `name`, `value`, `why { kind: er | block | components, ref, text }`,
  `how { kinds: [calculation, simulation, datasheet], text }`, `checks { <block id>: check }`.
- `result` is `""`, `"pass"` or `"fail"`.

## Functions

| Function | In | Out |
|---|---|---|
| `readRequirements`, `readDiagram`, `readInterfaces` | parsed JSON | one plain shape, or null |
| `problems` | interface set | shape problems as text |
| `newInterfaceSet`, `addInterface`, `addProperty`, `removeInterface`, `newCheck` | values | new values; inputs unchanged |
| `trace` | `{ requirements?, diagram?, interfaces? }` | `[{ code, id, severity: "warn" }]` |
| `populate` | `{ diagram?, interfaces? }` | interface set with stubs, arrow links, arrows to draw |

Flag codes: `orphan-cr`, `orphan-er`, `unknown-cr`, `er-unapproved`, `er-unverified`, `er-failed`, `missing-end`,
`unknown-block`, `orphan-interface`, `unknown-er`, `few-properties`, `no-value`, `no-why`, `unknown-why`, `no-how`,
`unverified`, `failed`, `unlinked-arrow`, `unknown-interface`, `end-mismatch`, `no-arrow`.

## Not yet

- The Requirements tool saves no `customerIds`, `approval` or `check` (step 2). It reuses the highest deleted CR or ER id.
- The Block Diagram does not keep `interfaceId` (step 6).
- Version 1 requirement files are not read here.

Fixtures: `../../test/fixtures/design/`. Tests: `quarto run tools/shared/test/run.js`
