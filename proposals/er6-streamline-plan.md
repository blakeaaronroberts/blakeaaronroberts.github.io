# ER6 plan: streamline the Engineering Requirement tool

Plan only. Branch `er6`. Source of decisions: `docs/batches/ER6.md` (Blake, 2026-12-11). Every on-screen string below is unapproved.

## 1. IEEE property check (Blake's ask, 2026-12-10)

Checked: `docs/inbox/engineering_requirements.md` (lines 12, 15, 21: "Abstract, Traceable, Unambiguous, and Verifiable", "established in the IEEE Std. 1233-1998"); the ER1 plan; the core's `TRAITS` / `TRAIT_LABELS` in `tools/logic/requirements/src/model.js`. All three agree on the four names.

NOT verified: the standard's own text. The tool has no offline copy and the standard is behind the OSU network. From memory only: IEEE Std 1233-1998 (Guide for Developing System Requirements Specifications), clause on characteristics of a well-formed requirement, lists a requirement as unambiguous, traceable, verifiable and abstract (it also lists "complete, consistent, concise" for the set). That fits Blake's four but is unconfirmed. Also unconfirmed: whether 1233-1998 is superseded (ISO/IEC/IEEE 29148:2018 replaced the 1233 family and lists "necessary, appropriate, unambiguous, complete, singular, feasible, verifiable, correct, conforming"). Action: Blake opens the standard on the OSU network and confirms the four names and the clause number; the tool cites "IEEE Std. 1233-1998" by name only until then (the core already has `url: null`).

## 2. Removed

- Kinds and categories: the ten categories, the four kind cards (Customer/System/Project/Constraint), the category picker, per-category slot fields (`KIND_FIELDS`, `COMPARISON_FIELD`, `fieldsFor`), the "anatomy" worked example.
- Trait meters with "I confirm" tick boxes and the manual confirm state; trait gating logic tied to confirmation.
- Source block (stakeholder text, parent picker), Refine action, status field, notes, "max verify days" setting, document title field (title becomes the export name only).
- "Spot the flaw" mode and `flaws.js` (not in the decisions; rewrite examples replace it). Decision D5.
- CSV export and its button. SVG/PNG items in the shared export menu.
- Strings tied to the above in `strings.js`; CSS for `rq-kind`, `rq-meter`, `rq-anatomy` (specimen entries from SP1 go stale: Steward to retire).

## 3. Kept

- Tool interface 1 (`src/index.js`: `meta`, `mount`, `load`, `save`), session pattern in `state.js` (history, store, autosave, one Undo step per change), `view.js` skeleton, `index.qmd`, page load of shell CSS, `startEmbed`.
- LaTeX table, Markdown, JSON exports; the JSON/project ZIP that Doc Generator reads (storage key `requirements/requirements` stays).
- Failing checks never block adding (existing rule).
- Word lists from `tools/logic/requirements/src/words.js` (VAGUE, COMPARATIVES, HOW_TERMS, DEFINE_TERMS), reused as data.

## 4. New model (version 2)

```
{ version: 2, title,
  customers: [ { id: "C1", text } ],
  requirements: [ { id: "R1", customerId: "C1" | null, statement,
                    opener: "shall" | "must" | "users" | null,   // builder bookkeeping only
                    verification?: "", type?: "" } ] }
```

- `requirements[].statement` is plain text, so Doc Generator's autofill (`autofill.js` reads `src.requirements.requirements` and calls `assembleStatement(r)`) keeps working if `assembleStatement` returns `statement` for v2. Customer needs no longer sit in the same array, so the autofill list shows ERs only (as intended).
- Optional fields: `verification` (free text: how you would test it), `type` (free tag). Both default absent; collapsed in the UI.
- `customerId: null` = ungrouped ("No customer requirement yet" group).

### Migration
- Autosave envelope: `STORE_VERSION` 1 to 2. On load of v1: each `kind: "customer"` row becomes a customer `C<n>` (text = `assembleStatement`); every other row becomes an ER with `statement = assembleStatement(r)`, `customerId` = the customer whose id equals `source.parentId` mapped to its new id, else null; `verification = [method, condition]` joined; `type` = first category label if any; stakeholder, notes, status, fields, traits, substitute are dropped (kept lossless in an `_legacy` blob on each ER for one release? see D4). Ids R# are kept for ERs; customers get new C ids so traces survive.
- `fromJson` accepts v1 (migrates) and v2. `toJson` writes v2.
- Doc Generator: `sources.js` imports `fromJSON` from the logic core, which throws on version != 1, and `autofill.js` imports `assembleStatement` from the core. Both are outside this role's paths (logic core is builder-logic; doc-generator is builder-site/editor?). Needed there: core `fromJSON` accepts 2 (or delegates to the new migration), `assembleStatement` returns `statement` when present. Handed to Steward as one small cross-batch step (ER6.0 below); until it lands, v2 files would be rejected by Doc Generator. Safest order: land ER6.0 before the tool starts writing v2.
- The project ZIP (`requirements.json` role source) just carries the v2 file.

## 5. Checker rules (pure `check.js`, no DOM)

Input: sentence string (+ optional customer text). Output: `{ opener, flags: [...], properties: {abstract, traceable, unambiguous, verifiable}: { state: "ok"|"fix"|"unknown", reason } }`. Flags carry `{ id, span?, why, weak, strong }` (rewrite example).

Opener: starts (case-insensitive, trimmed) with "The system shall ", "The system must ", or "9 out of 10 users ". Else flag `opener`: "Start with 'The system shall', 'The system must' or '9 out of 10 users'."

Four properties, each with a reason, honest about limits (text cannot prove them):
- Abstract: "fix" if the sentence names a how-term (802.11, router, wireless network...) from HOW_TERMS; else "ok: no how-words found". Reason names the matched term.
- Traceable: "ok" if a customer requirement is chosen for this ER, else "fix: link it to a customer requirement". Automatic from the grouping.
- Unambiguous: "fix" on vague word (big, small, fast, cheap, long distance, better, closer), or a comparative with no reference ("bigger" with no "than <number unit>"); DEFINE_TERMS give a hint only, never fix.
- Verifiable: "fix" if there is no measurable value with a unit (digits plus a unit word, or a percentage, or "N out of M"); a "9 out of 10 users" opener counts as measurable once it names a task or a time. "ok" otherwise.

Per-sentence flags:
1. vague word, 2. comparative without reference, 3. missing measurable value or unit (value without unit: "needs a unit", unit without value: "needs a number"), 4. compound: more than one "shall/must", or " and " / " or " joining two verbs or two requirements (heuristic; "and/or" inside a noun pair like "red and blue" is a soft hint, not a fix), 5. missing opener.

Weak-to-strong examples (light, fun, one line each, shown beside the flag; unapproved):
- vague: "The system shall be fast." -> "The system shall respond within 200 ms."
- comparative: "The system must be smaller." -> "The system must be smaller than 4 in x 3 in."
- no unit: "The system shall run for 8." -> "The system shall run for 8 hours."
- compound: "The system shall log and upload data." -> two sentences: "...shall log data." and "...shall upload data."
- how-not-what: "The system must use an 802.11 router." -> "The system must connect to a local network."
- users: "Users will like it." -> "9 out of 10 users shall complete setup in under 5 minutes."
Examples may be seeded from the document's own pairs in `flaws.js` (the only source Blake approved).

Honesty rule: the checker shows reasons as hints; a green property reads "no problem found", never "proved".

## 6. UI layout (one page, no modes)

1. Header: Undo / Redo, Export menu (LaTeX, Markdown, JSON, project ZIP; SVG/PNG hidden).
2. Customer requirement box: type a need ("Customers want it small"), "Add customer requirement". Each becomes a group heading.
3. Builder for the active customer group: opener picker (three buttons), then a guided sentence, "[opener] [what] [measure] [unit]" with small slots that assemble live into the editable sentence. The sentence text area is always editable; typing detaches slots until "Rebuild from the slots".
4. Live checker directly under the sentence: four rows (Abstract, Traceable, Unambiguous, Verifiable) each with state word, mark and reason (colour never the only signal), then the flags list with the weak-to-strong example under each.
5. Collapsed "More (optional)": verification brainstorm (text), type tag. One `<details>`.
6. "Add to list" (never blocked by flags).
7. List grouped by customer requirement: group heading = customer text with Edit/Delete; under it the ERs with id, sentence, a compact four-mark summary, Edit/Delete. "No customer requirement yet" group last.

Keyboard: all controls native buttons/details; flags in an `aria-live=polite` region.

## 7. Steps (each: tests first, one builder, own commit)

- ER6.0 (Steward / builder-logic, outside my paths): core `fromJSON` accepts v2 and v1 migration, `assembleStatement` uses `statement`; Doc Generator reads a v2 file in a test. Tests first: v1 sample and v2 sample through autofill.
- ER6.1 model + migration (`tools/requirements/src/model.js`, `migrate.js`): tests for v1 to v2 (customer rows, parentId mapping, dropped fields), v2 round trip, bad input.
- ER6.2 checker (`check.js`, `rules.js`): tests per rule and per example pair above, opener cases, compound heuristics, false-positive guards ("and" in a noun pair).
- ER6.3 session (`state.js` rewrite): customers CRUD, ER add/edit/delete under a group, undo one step each, autosave v2, v1 autosave migrates.
- ER6.4 exports (`exports.js`): grouped Markdown, grouped LaTeX longtable (customer as a spanning row), JSON v2; remove CSV; tests for escaping and grouping, ungrouped bucket.
- ER6.5 view and strings (`view.js`, `strings.js`, css): layout in section 6, `<details>`, checker rendering; DOM tests for the grouping and collapsed state (no screenshots).
- ER6.6 shell integration: hide SVG/PNG export items for this tool (shared menu is `output-actions.js`, in my paths; add a `cannotShow` or per-tool option with a test), project ZIP action, `index.qmd`, README stub.
- ER6.7 cleanup: delete `flaws.js` (if D5 agrees), dead strings and CSS; Steward retires the SP1 specimen entries; card `skills/requirements` update goes to Steward (docs).

Steps 6.1, 6.2 are independent and can run in parallel; 6.3 needs 6.1; 6.4 needs 6.1; 6.5 needs 6.2 to 6.4.

## 8. New strings (unapproved)

Opener buttons: "The system shall", "The system must", "9 out of 10 users". Headings: "Customer requirements", "Customer requirement", "Add customer requirement", "Engineering requirement", "Your sentence (edit freely)", "Rebuild from the slots", "Checker", "More (optional)", "Verification ideas", "Type", "No customer requirement yet". Properties: "Abstract", "Traceable", "Unambiguous", "Verifiable". States: "no problem found", "fix". Reasons: "Names how, not what: '802.11'.", "Link this to a customer requirement.", "Vague word: 'fast'. Say how fast.", "Compared with nothing: add 'than' and a value.", "Needs a number and a unit.", "Two requirements in one sentence. Split it.", "Start with 'The system shall', 'The system must' or '9 out of 10 users'." Hints: "Weak:" / "Stronger:". Empty: "Add a customer requirement first, or write an engineering requirement without one."

## 9. Risks

- Heuristics give false flags (and/or, units like "x") and false comfort. Mitigation: hint wording, never block, tests of known tricky sentences.
- Doc Generator breaks on v2 if ER6.0 slips. Mitigation: order ER6.0 first; the v2 `requirements[].statement` shape is autofill-compatible.
- Data loss on migration (stakeholder, notes, fields). Mitigation: D4.
- The logic core (`tools/logic/requirements`) becomes largely unused; the boundary test lists it. Steward decides to retire or keep for Doc Generator.
- IEEE names not verified offline (section 1); 29148 supersession may prompt a rename of the cited standard.
- Hiding SVG/PNG touches shared `output-actions.js` (my paths, but other tools use it): per-tool option, not a global change.

## 10. Decisions for Blake (recommended first)

- D1 Confirm IEEE names and clause on the OSU copy. Recommended: yes, one look; cite by name only until then.
- D2 Data model v2 with customers separate from ERs (section 4). Recommended: yes. Alternative: keep v1 shape with `kind` flag (no Doc Generator change, but grouping stays hacky).
- D3 Verification brainstorming: keep as a collapsed optional text. Recommended: keep, one box, collapsed.
- D4 Migration of dropped v1 fields. Recommended: drop them, but keep an `_legacy` copy for one release so nothing is lost silently. Alternative: drop outright.
- D5 Remove "Spot the flaw" (not in your decisions). Recommended: remove, reuse its pairs as rewrite examples. Alternative: keep it as a second tab.
- D6 Checker "Verifiable" counts "9 out of 10 users" as measurable only with a task or time. Recommended: yes.
- D7 Allow ERs with no customer requirement (an ungrouped bucket). Recommended: yes; Traceable shows "fix" until linked.
