# ER1 plan: Engineering Requirement tool

Branch `er1`. Plan only. Source: `docs/inbox/engineering_requirements.md` (quoted below), UPDATES Feature 3.
All on-screen strings are unapproved until Blake approves them (`docs/STRINGS_TO_APPROVE.md`). Colours: theme roles only.

## 1. Types and categories (verbatim headings)

Kind (step 1), from "Types of Requirements" and later sections:
- "Customer/Marketing/Project Partner Requirements"
- "System Requirements" (also "System (Engineering) requirements")
- "Project Requirements"
- "Constraints"

Category (step 2, System and Project kinds; "not mutually exclusive", so multi-select allowed):
Performance, Project, Functional, Usability, Reliability/Availability, Economic, Energy, Environmental, Health and Safety, Manufacturability.

## 2. Fields per category

Taken from the document's own breakdowns of each example. Labels are the document's phrases.

| Category | Fields (document's phrases) | Document example |
|---|---|---|
| Performance | "what the system can do"; "quality metric" | "The system will measure acceleration in 3 axes from at least -2G to 2G with an accuracy of 5% or .05G, whichever is greater." |
| Project | "action that needs to be performed"; "deadline"; "quality metric" | "The project will have a final user guide completed by the 1st of December that the project partner has approved." |
| Functional | "functions/abilities"; "input conditions"; "output conditions" | "The system will allow for users to calibrate, take measurements, and calculate averages." |
| Usability | "user group"; "what the user group is able to do"; "quality metric"; "qualifier" | "9 out of 10 senior students can operate the system without instruction in under 1 minute." |
| Reliability/Availability | "action"; "duration"; "quality metric" | "The system will operate for 9 months without a failure." |
| Economic | "quality metric"; "qualifier" | "The system will cost no more than $15 to produce in quantities of 1000 or more units." |
| Energy | "quality metric"; "qualifier" | "The system will consume no more than 10W averaged over an hour of use." |
| Environmental | "description of the task"; "quality metric" | "The system will be composed of at least 50% modular components that will be repairable and/or reusable in similar products." |
| Health and Safety | "action"; "qualifier for detection"; "action causing a safety need" | "The system will stop all motion within 100ms of an object over 2" in profile entering the combustion chamber." |
| Manufacturability | "quality metric"; term to define | "The project will have a failure rate of completed boards of no more than 10%" |

Kind-specific fields:
- Customer: stakeholder; the vague word ("big, small, fast, or cheap"); stakeholder's "worldview"; link to the ERs that refine it.
- Constraint: "something that either is or is not". Fields: imposed by; why. No metric, no "better or closer".
- Comparative wording: "These words require a reference to be included in the statement itself." Field type "comparison" = relation + reference value + unit.

Fields are optional and addable ("fields of your choosing"): the student ticks which to show; the sentence builds from those filled.

## 3. Interactive flow

1. Pick kind (large cards). 2. Pick category (chips; skip for Constraint/Customer). 3. Fields appear as a sentence with slots; the document's example is shown as a worked "anatomy" strip with each part labelled as in the document ("This is the quality metric"). 4. The four trait meters beside the sentence update live. 5. Add to list; list view is a table.

Fun, no new content: (a) "Spot the flaw" mode using only the document's own bad/good pairs ("transmit long distances" vs "at least 100'"; 802.11 vs "100 feet"); (b) trait meters fill as each is satisfied; all four lit = badge on the row; (c) "Refine" action on a Customer requirement spawns linked child ERs (builds the trace).

## 4. Trait checks (no AI)

Honest split: the tool detects form; the student judges meaning. Each trait shows a status: met by tool / needs your confirmation / flagged.

- **Abstract** ("what a system can do, not how it does it"). Auto: flags names from a small editable word list (protocol or part numbers such as "802.11"), a hint only. Student: ticks "Describes what, not how". If truly mandated, offer "make it a Constraint" (the document's own advice).
- **Traceable** ("clear why the requirement exists"). Auto: a source link is set (stakeholder or parent requirement id) and exists. Student: the source is picked, not typed free.
- **Unambiguous** ("specific numerical and measurable value"). Auto: a number with unit is present; flags the document's vague words ("big, small, fast, cheap, long distances") and comparatives with no reference. Student: ticks "Stakeholders could not disagree".
- **Verifiable** ("proveable"; time and money). Auto: a verification field exists (method, and test condition); flags durations over a threshold the student sets (the 9 months example). Student: ticks "I can test this in my project's time and budget"; may record a substitute ("pressure of 226 mmHg or less ...").

Rule of thumb: auto checks can only fail or pass a requirement on form. All four lit needs the student's tick on the judgement ones. Word lists live in one data file, editable by Blake.

## 5. Data model and exports

```
requirement { id, kind, categories[], fields{key:value}, statement,
  source{stakeholder | parentId}, verification{method, condition, substitute?},
  traits{abstract, traceable, unambiguous, verifiable: {auto, confirmed}},
  status, notes }
document { version, title, requirements[] }
```
`statement` is assembled from fields; the student may edit it (then auto checks run on the edit). Autosave in local storage, versioned, same as the editors.

Exports, like other tools: copy/save Markdown (table plus per-requirement detail), copy/save LaTeX (`longtable`, IEEE-style "TABLE I" caption), JSON (round trip), CSV. Exports refuse if a requirement fails a trait? No: they mark it, never block (open question 3).

## 6. Suite fit

- Own page `tools/requirements/`, `html.ts-embed` support so it embeds (EMB1 pattern), ui.css components and tokens only, specimen entry for any new control (trait meter, kind card).
- Not a drawing editor, so no editor-core. It reuses `storage`, `exports.js` patterns and `ui.css`.
- Feeds: requirement table (Markdown/LaTeX) pasted into the Documentation Generator (Feature 4) as a section; verification field lists a test, later usable by a test plan. Block Diagram: optional link of a requirement id to a block or interface (later; needs Blake's yes).
- Receives: "Customer" requirements imported from JSON of a prior session.

## 7. Batch split

| ID | Role | Scope |
|---|---|---|
| ER2 | builder-logic | Data model, field schema per category from the document, trait checks, word lists, unit tests. No DOM. |
| ER3 | builder-editor | UI: flow, anatomy strip, live trait meters, list/table, spot-the-flaw mode, specimen entries, embed. |
| ER4 | builder-site | Markdown/LaTeX/CSV/JSON exports, page, navbar, noindex, README stub. May merge with ER3 if small. |
| ER5 | builder-editor | Link to Block Diagram and Doc Generator feed (after Feature 4). |

ER2 first; ER3 and ER4 after in parallel. Builders start only on Blake's approval. Scribe documents after.

## 8. Open questions for Blake

1. Scope of categories: all ten from the document, or start with the five most used (Performance, Functional, Usability, Reliability/Availability, Project)? Option C: all ten, but Economic and Manufacturability hidden unless the course ships to production.
2. Trait gating: (a) tool shows status only, (b) a requirement may be added only when all four traits are met or overridden with a reason, (c) status only, plus a class-level "strict" switch.
3. Export with failing traits: (a) export all, failing ones marked, (b) block export, (c) ask each time.
4. Fun layer: (a) trait meters and refine-tree only, (b) add "Spot the flaw" using only the document's bad/good pairs, (c) add scoring and streaks.
5. Word lists (vague words, "how" terms): (a) fixed list from the document, (b) editable by the student, (c) instructor-supplied file loaded by URL for embeds on Canvas.
6. IEEE Std. 1233-1998 hints: (a) cite by name only, as the document does, (b) show a link on each trait (OSU network only), (c) none.
