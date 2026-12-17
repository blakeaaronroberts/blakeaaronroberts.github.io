# Engineering Requirement core (`tools/logic/requirements`)

DOM-free data core for engineering requirements: kinds, categories and fields, the version 1 document shape, the v1 to v2 migration, trait checks and draft word lists. It has no page and no UI. Its consumers are `tools/requirements` (the UI) and `tools/doc-generator`.

> **Two requirements models exist.** This folder holds the original model (v1: customer, system, project and constraint kinds, ten categories, four traits) plus the v1 to v2 bridge. `tools/requirements/src/` holds the v2 model (customers plus ERs with `parts`, `approval`, nine ISO 29148 properties and its own `check.js`). Both export `VERSION`; this one is `1`, that one is `2`. `tools/requirements/src/core.js` imports this folder, and `migrate.js` calls this folder's `migrateToV2`. Engineer review E3 recommends one model owner. Read [tools/requirements](../../requirements/README.md) for the live model.

## Position in the hierarchy

```mermaid
flowchart TD
  subgraph LR["tools/logic/requirements/src"]
    IDX["index.js: export * from model, traits, words"]
    MOD["model.js"]
    TR["traits.js"]
    WD["words.js"]
  end
  IDX --> MOD & TR & WD
  TR --> MOD & WD
  REQ["tools/requirements/src/core.js"] -->|"export * from index.js"| IDX
  DG["tools/doc-generator/src/sources.js, autofill.js"] -->|"fromJSON, assembleStatement"| IDX
```

`src/index.js` is three lines (`export * from "./model.js"`, `"./traits.js"`, `"./words.js"`). It is the only file other tools may import (boundary test). It is a library: no `meta`, no `mount`.

## Public interface

```js
// model.js
export const VERSION = 1;           export const VERSION_2 = 2;
export const KINDS = [ { id: "customer", ... }, { id: "system", categorised: true },
                       { id: "project", categorised: true }, { id: "constraint", ... } ];
export const CATEGORIES = [ /* performance, project, functional, usability, reliability, economic, energy,
                               environmental, healthSafety, manufacturability: { id, label, fields, example } */ ];
export const TRAITS = ["abstract", "traceable", "unambiguous", "verifiable"];
export function newRequirement(id, kind, categories = [])
export const newDocument = (title = "") => ({ version: VERSION, title, requirements: [] });
export function assembleStatement(req)   // v2 ER: its statement; v1: filled fields in schema order unless edited
export const isV2Requirement = (req) => !!req && typeof req.statement === "string" && !req.fields && !req.kind;
export function migrateToV2(doc)         // v1 document -> v2 { version: 2, title, customers, requirements }
export const toJSON = (doc) => JSON.stringify(doc, null, 2);
export function fromJSON(text)           // accepts version 1 and 2 as is; throws otherwise
```

`migrateToV2`: each customer requirement becomes `{ id: "C<n>", text }`; each other requirement becomes `{ id, customerId, statement, opener: null, type?, verification?, _legacy }`. Dropped v1 fields stay in `_legacy` for one release (Blake, D4).

```js
// traits.js
checkTraits(req, { ids, maxVerifyDays })
// -> { applicable, traits: { abstract, traceable, unambiguous, verifiable }, allMet, failing }
//    each trait: { ok, reason, auto }. auto: true = decided on form alone.
export const findWords = (text, list) => ...   // whole word, case-insensitive
export function hasNumberWithUnit(text)
export function danglingComparatives(text)
```

Only form checks are automatic. Judgement traits (Abstract, Unambiguous, Verifiable) stay unmet until the student confirms. No AI.

`words.js` holds DRAFT lists (`VAGUE`, `COMPARATIVES`, `HOW_TERMS`, `DEFINE_TERMS`). Each entry is `{ word, source, approved: false }`; `source` names the passage in `docs/inbox/engineering_requirements.md`. All stay `approved: false` until Blake approves. `IEEE_HINTS` in `model.js` has `url: null` until Blake supplies links.

## Data flow

```mermaid
flowchart LR
  V1["v1 document / autosave"] -->|"fromJSON"| D1["v1 doc"]
  D1 -->|"migrateToV2"| D2["v2 doc"]
  D2 --> UI["tools/requirements (its own model.js validates v2)"]
  D1 -->|"assembleStatement"| TXT["statement text"]
  TXT --> DG["doc-generator 'er' autofill"]
```

## Tests

`quarto run tools/logic/requirements/test/run.js` (`requirements.test.js`, 18 tests: model shapes, statement assembly, migration, traits, word lists). **Not run in CI** (engineer review E1). Run by hand after any change. The `tools/requirements` tests also exercise `migrateToV2` through its `migrate.js`.

## Extend

Do not extend this model for new work: new requirement features go in `tools/requirements/src/` (v2). Change this folder only to fix reader or migration bugs, and run both test suites.
