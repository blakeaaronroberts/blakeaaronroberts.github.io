// "Spot the flaw": pairs built only from the document's own flawed/better examples (docs/inbox/engineering_requirements.md).
// Each pair: the flawed statement, the better one, the trait at issue, the document's reason, and where it comes from. No scoring.
export const FLAW_PAIRS = [
  { trait: "unambiguous", bad: "The system can transmit long distances.", good: "The system can transmit at least 100'.",
    why: "\"Long distances\" is up to interpretation by stakeholders. Use a specific numerical and measurable value.", source: "Unambiguous Requirements" },
  { trait: "abstract", bad: "The system must use an 802.11 wireless network.", good: "The system must communicate over a distance of 100 feet.",
    why: "Naming 802.11 says how, not what. It blocks an 802.15 network without a change to the requirement. If 802.11 is truly mandated, it is a constraint.", source: "Abstract Requirements" },
  { trait: "unambiguous", bad: "The system must be bigger.", good: "The system must be bigger than 4 inches.",
    why: "A requirement that something must be bigger is not complete unless it is compared.", source: "System Requirements" },
  { trait: "verifiable", bad: "The system will operate without error for 9 months.", good: "The system will work at a pressure of 226 mmHg or less and a temperature of -46.64C or lower.",
    why: "Proving 9 months needs 9 months of testing, which may not fit the project. The document's rocket example swaps in properties that can be tested on the ground.", source: "Verifiable Requirements" },
];

// Pair i alternates which side the flawed statement is on.
export function roundFor(i, pairs = FLAW_PAIRS) {
  const p = pairs[((i % pairs.length) + pairs.length) % pairs.length];
  const first = i % 2 === 0;
  return { pair: p, options: first ? [p.bad, p.good] : [p.good, p.bad], flawedIndex: first ? 0 : 1 };
}
