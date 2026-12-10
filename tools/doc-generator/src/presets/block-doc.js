// Outline data: a block design document, inferred from the system document (block diagram, description, interface
// validation table, artifacts, verification). Not an approved template: Blake refines it.
export default {
  format: "doc-outline/1",
  id: "block-doc",
  name: "Block design document",
  front: [
    { key: "title", label: "Block title", hint: "The block's title." },
    { key: "authors", label: "Owner and team members", hint: "The block owner first, then others, one per line." },
    { key: "block", label: "Block name in the diagram", hint: "The block's name exactly as in the Block Diagram or Interface tool. It picks this block's diagram and interfaces." },
  ],
  sections: [
    { id: "block-diagram", title: "Block-Level Block Diagram", autofill: "block-diagram",
      hint: "A block diagram of this block with its interfaces labelled from_to_type and an IEEE figure label." },
    { id: "description", title: "Description",
      hint: "What the block does, how it works, and how it supports the system's engineering requirements. Cite sources in IEEE format, written [@key]." },
    { id: "interfaces", title: "Interface Validation Table", autofill: "block-interfaces",
      hint: "Every interface of this block with at least three properties each. Values must match the system-level table. For each property: why this value, and how do you know the design meets it (cite sources in IEEE)?" },
    { id: "artifacts", title: "Artifacts",
      hint: "Schematics, code, simulations, calculations and test results that support this block. Label each figure and table." },
    { id: "verification", title: "Verification Process",
      hint: "Steps that another team could follow to verify each interface property of this block: setup, test, and pass or fail conditions. Exceptional work goes beyond the minimum." },
    { id: "references", title: "References", kind: "references",
      hint: "One item per reference, starting with its key: - [key] A. Author, \"Title,\" Journal, vol., no., pp., year." },
  ],
};
