// Every on-screen string of the tool, in one place. All are unapproved (listed in docs/batches/ER6.md).
// {name} slots are filled with `fill`.
export const S = {
  title: "Engineering Requirement",
  docTitle: "Document title",
  count: "{n} requirements", countOne: "1 requirement",
  exportMd: "Markdown (requirements.md)", exportTex: "LaTeX (requirements.tex)", exportJson: "JSON (requirements.json)",
  exported: "Exported {names}.",
  customersHead: "Customer requirements",
  customerLabel: "Customer requirement",
  customerHelp: "A need in the customer's words, for example \"Customers want it small.\"",
  addCustomer: "Add customer requirement", saveCustomer: "Save customer requirement", cancel: "Cancel",
  builderHead: "Engineering requirement",
  forCustomer: "For customer requirement", noCustomer: "None yet (ungrouped)",
  openerHead: "Start with",
  slotWhat: "What", slotMeasure: "Measure", slotUnit: "Unit",
  sentenceLabel: "Your sentence (edit freely)", rebuild: "Rebuild from the slots",
  checkerHead: "Checker", flagsHead: "Flags",
  stateOk: "no problem found", stateProblem: "problem found",
  showExample: "Example", nothingToFix: "Nothing to fix.", fixHead: "To fix", stateFix: "fix", stateHint: "check", stateAsk: "ask yourself",
  weak: "Weak:", strong: "Stronger:",
  noFlags: "No flags.", emptySentence: "Write or build a sentence to see the checker.",
  more: "More (optional)", moreHint: "Verification, type and approval", resultsLive: "Live check of the sentence", toFix: "Requirements to fix", verifyLabel: "Verification ideas", typeLabel: "Type",
  add: "Add to list", save: "Save changes", cancelEdit: "Cancel edit",
  edit: "Edit", del: "Delete",
  listHead: "Requirements", empty: "Add a customer requirement first, or write an engineering requirement without one.",
  ungrouped: "No customer requirement yet", noERs: "No engineering requirements yet.",
  summaryOk: "no problem found", summaryFix: "Fix:",
  needsStatement: "Write or build a sentence first.",
  loaded: "Loaded.", loadFailed: "Could not load that file",
  storageFailed: "Could not save to this browser.",
  // BUG18a: freeform parts editor, approval, two-section checker (all unapproved)
  insertHead: "Insert", textPart: "Text", removePart: "Remove", movePartUp: "Move earlier", movePartDown: "Move later",
  partWord: "Words", partStart: "Words after the opener",
  sentencePreview: "Sentence", sentenceEmpty: "Insert a part or type words to build the sentence.",
  forCustomers: "Linked customer requirements", noCustomersYet: "No customer requirements yet.",
  approvalHead: "Approval", approvedBy: "Approved by", approvedOn: "Date", approve: "Record approval", unapprove: "Clear approval",
  approvedLine: "Approved by {by} on {date}.", notApproved: "Not approved.",
  approvalWarn: "Approved with open items: {list}.",
  measureIncomplete: "Measure needs a value and a unit.",
  siteHead: "Checked by this site", siteNote: "Hints only. \"No problem found\" is not proof.",
  youHead: "You check", youNote: "The site cannot judge these. Answer each yourself.",
  linkedCount: "{n} linked",
  exportName: "Requirements",
  added: "Added {id}.", saved: "Saved {id}.", deleted: "Deleted {id}.", undone: "Undone.", redone: "Redone.",
};

// Property names follow ISO/IEC/IEEE 29148:2018 (see model.js).
export const PROPERTY = {
  necessary: { label: "Necessary", ask: "Would the customer be unhappy if this were missing?" },
  appropriate: { label: "Appropriate", ask: "Does it say what, not how?" },
  unambiguous: { label: "Unambiguous", ask: "Can it be read only one way?" },
  complete: { label: "Complete", ask: "Is every value, unit and comparison stated?" },
  singular: { label: "Singular", ask: "Is it one requirement?" },
  feasible: { label: "Feasible", ask: "Can it be built within the project's limits?" },
  verifiable: { label: "Verifiable", ask: "Can a test show it is met?" },
  correct: { label: "Correct", ask: "Does it match what the customer actually needs?" },
  conforming: { label: "Conforming", ask: "Does it use an approved opener?" },
};

// ER8: one line per property, from ISO/IEC/IEEE 29148:2018 (unapproved wording).
export const EXPLAIN = {
  necessary: "Why it exists: it traces to a customer requirement, and the design suffers without it.",
  appropriate: "Says what the system does, not how it is built.",
  unambiguous: "Has one reading: no vague words such as fast or user-friendly.",
  complete: "Comparisons name a reference and numbers carry units.",
  singular: "States one requirement, with no compound actions.",
  feasible: "Can be built within the course's budget and time.",
  verifiable: "A number or a test can prove it is met.",
  correct: "Matches the customer requirement it came from.",
  conforming: "Starts with an agreed opener, such as \"The system shall\".",
};

export const PART = {
  opener: "Opener", action: "Action", object: "Object", measure: "Measure", tolerance: "Tolerance", mode: "State or mode", condition: "Condition", time: "Time", environment: "Environment", reference: "Reference",
  cmp: "Comparator", value: "Value", unit: "Unit", lead: "Lead word",
  cmps: ["at least", "at most", "exactly", "less than", "more than", "within"], pickUnit: "Unit",
  conditionLeads: ["when", "while", "after"], timeLeads: ["within", "for", "every"],
};

// What only the student can judge (BUG18a, from PLAN1 section 5). The first three are the old manual properties.
export const STUDENT = {
  necessary: "Would the customer be unhappy if this were missing?",
  feasible: "Can it be built within the project's limits?",
  correct: "Does it match what the customer actually needs?",
  level: "Is it at the right level: not a design choice, not a vague wish?",
  oneMeaning: "Would another reader take exactly one meaning from it?",
  nothingMissing: "Is anything missing: a value, a condition, a case?",
  singular: "Is it truly one requirement?",
  testable: "Can you test it with the equipment you have?",
};

export const REASON = {
  noCustomer: "Link at least one customer requirement.",
  opener: "Start with 'The system shall', 'The system must' or '9 out of 10 users'.",
  vague: "Vague word: '{word}'. Say how much.",
  comparative: "Compared with nothing: '{word}'. Add 'than' and a value.",
  number: "Has a unit but no number.",
  unit: "Needs a unit.",
  noMeasure: "Needs a number and a unit.",
  usersTime: "Name a task and a time ('...complete setup in under 5 minutes').",
  compound: "Two requirements in one sentence. Split it.",
  andOr: "Check that '{word}' joins one thing, not two requirements.",
  how: "Names how, not what: '{word}'. If it is truly mandated, it is a constraint.",
};

export const EXAMPLES = {
  vague: { weak: "The system shall be fast.", strong: "The system shall respond within 200 ms." },
  vagueDoc: { weak: "The system can transmit long distances.", strong: "The system can transmit at least 100'." },
  comparative: { weak: "The system must be bigger.", strong: "The system must be bigger than 4 inches." },
  unit: { weak: "The system shall run for 8.", strong: "The system shall run for 8 hours." },
  number: { weak: "The system shall run for hours.", strong: "The system shall run for 8 hours." },
  noMeasure: { weak: "The system shall be accurate.", strong: "The system shall be accurate to within 0.5 %." },
  users: { weak: "Users will like it.", strong: "9 out of 10 users shall complete setup in under 5 minutes." },
  usersTime: { weak: "9 out of 10 users shall like it.", strong: "9 out of 10 users shall complete setup in under 5 minutes." },
  compound: { weak: "The system shall log and upload data.", strong: "Two sentences: \"The system shall log data.\" and \"The system shall upload data.\"" },
  how: { weak: "The system must use an 802.11 wireless network.", strong: "The system must communicate over a distance of 100 feet." },
  howShort: { weak: "The system must use an 802.11 router.", strong: "The system must connect to a local network." },
  opener: { weak: "It should be quick.", strong: "The system shall respond within 200 ms." },
  // Not checkable by a tool: shown as author prompts (feasible/verifiable by test).
  testable: { weak: "The system will operate without error for 9 months.", strong: "The system will work at a pressure of 226 mmHg or less and a temperature of -46.64C or lower." },
};
export const PROBLEM = {
  notDocument: "Not a requirements document", version: "Unsupported version {version}", invalid: "Invalid requirements document: {list}",
  notObject: "not an object", badVersion: "version {version}", customersList: "customers is not a list", requirementsList: "requirements is not a list",
  customerRow: "bad customer row", duplicateCustomer: "duplicate customer id {id}", requirementRow: "bad requirement row",
  duplicateRequirement: "duplicate requirement id {id}", statementText: "{id}: statement is not text",
  badParts: "{id}: bad parts", badApproval: "{id}: bad approval",
  unknownCustomer: "{id}: unknown customer {customer}", unknownOpener: "{id}: unknown opener {opener}",
};

export const fill = (text, params = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
