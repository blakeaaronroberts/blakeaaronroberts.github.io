// Outline data: Junior Design I (design_doc_outlines.md): the system document with one design section per block.
export default {
  format: "doc-outline/1",
  id: "jd1",
  name: "Junior Design I design document",
  front: [
    { key: "title", label: "Project title", hint: "The project's title." },
    { key: "authors", label: "Team members", hint: "Names and ONID IDs, one per line." },
  ],
  sections: [
    { id: "toc", title: "Table of contents", kind: "toc" },
    { id: "video", title: "Video link", hint: "Link to the demonstration video, shared with the instructional team." },
    { id: "team", title: "Team Member Work Distribution", hint: "Each member's name, contributions with hour estimates, and total hours.",
      starter: "Table: Team member work distribution {#tbl:team}\n\n| Name | Contributions | Hours worked (total) |\n| :--- | :--- | :--- |\n|  |  |  |\n|  |  |  |" },
    { id: "system-diagram", title: "System Level Block Diagram", autofill: "system-diagram", hint: "One block for the whole system with only system-level interfaces labelled from_to_type." },
    { id: "description", title: "System Description", hint: "What the system does, with the names and functions of all system-level interfaces." },
    { id: "details-group", title: "System Design Details and Validation", body: false, children: [
      { id: "architecture", title: "Top Level Architecture", autofill: "architecture-diagram", hint: "The top-level architecture block diagram, with system-level and internal interfaces." },
      { id: "blocks", title: "Block {n}: {name} (owner: {owner})", body: false, repeat: { id: "block", label: "Block" }, children: [
        { id: "block-diagram", title: "Block-Level Block Diagram", autofill: "block-diagram", hint: "A block diagram of this block." },
        { id: "description", title: "Description", hint: "What this block does and how." },
        { id: "interfaces", title: "Interface Validation Table", autofill: "block-interfaces", hint: "This block's interfaces with at least three properties each." },
        { id: "artifacts", title: "Artifacts", hint: "Schematics, code, simulations and results for this block." },
        { id: "verification", title: "Verification Process (exceptional work)", hint: "How another team could verify each interface property of this block." },
      ] },
    ] },
    { id: "interfaces", title: "System Level Interface Validation Table", autofill: "system-interfaces", hint: "Only system-level interfaces, each with at least three properties." },
    { id: "ers", title: "Engineering Requirements", autofill: "er", hint: "All required and approved engineering requirements, as a numbered list." },
    { id: "verification", title: "Verification Process", hint: "A process any junior in the class could follow, with Setup and Test sections and pass or fail conditions." },
    { id: "artifacts", title: "Artifacts", hint: "Supporting material for the whole system." },
    { id: "references", title: "References", kind: "references", hint: "One item per reference, starting with its key: - [key] A. Author, \"Title,\" year." },
  ],
};
