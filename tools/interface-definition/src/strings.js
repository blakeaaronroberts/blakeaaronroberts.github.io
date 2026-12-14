// Every on-screen string the tool adds to the Block Diagram's (strings/block-diagram.md), or changes; strings/interface-definition.md
// is the editable copy (scripts/strings.js). The type list and example lists are data, in types.js.
export const STRINGS = {
  toolName: "Interface Definition", newTitle: "Interface definition",
  viewGroup: "View", system: "System", architecture: "Architecture", block: "Block",
  systemTitle: "One block, with only the interfaces that cross to outside blocks (tag a block \"external\" to put it outside)",
  architectureTitle: "Every block and every interface",
  blockTitle: "The selected block and the blocks it joins to",
  names: "Interface names", full: "Full (from_to_type)", abbreviated: "Abbreviated (type only)",
  type: "Type", interface: "Interface", typePick: "Choose a type", preset: "Example list", presetPick: "Fill from an example",
  common: "Common properties", possible: "Possible properties", more: "Other properties",
  systemLocked: "Switch to the Architecture or Block view to add ports or edges.",
  none: "Nothing selected. Select a block or an interface to edit it.",
  namePosition: "Name position along the edge (%)",
  editorLabel: "Interface editor", views: "Views", count: "Interfaces {n}", emptyTitle: "Empty interface diagram",
};
