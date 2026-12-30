// Every on-screen string of the tool, in one place; strings/block-diagram.md is the editable copy (scripts/strings.js).
// {name} slots are filled with `fill`. Interface Definition reuses these through ./index.js.
export const STRINGS = {
  toolName: "Block Diagram", newTitle: "Block diagram",
  select: "Select", connect: "Connect", undo: "Undo", redo: "Redo", remove: "Delete",
  scaleAll: "Scale all", scaleAllTitle: "Drag a handle to resize every block together (Shift+Drag Corner)",
  open: "Open", saveProject: "Save project", saveJson: "Save file",
  place: "Place {name}",
  hintSelect: "Click a shape button, then click the canvas to place it. Drag a block to move it; drag a handle to resize. Drag from a box's border to connect.",
  hintConnect: "Drag from one port to another to join them. Drag from a port to empty canvas, or the other way, for an open arrow.",
  none: "Nothing selected. Select a block or an edge to edit its labels.",

  size: "Size", boxes: "Boxes", shapes: "Shapes",
  placed: "{name} placed.", portRemoved: "Port removed.", edgeAdded: "Edge added.", openAdded: "Open arrow added. Name its free end in the Selection pane.", cleared: "Cleared.",
  connectStart: "Start the edge on a port or on empty canvas, not inside a block.", connectMiss: "Drop the edge on another port. With Connect on, one end may be on empty canvas, clear of every block.",
  blockRemoved: "Block removed.", edgeRemoved: "Edge removed.", storageFailed: "Could not save to this browser.",
  opened: "Opened {name}.", openFailed: "Could not open {name}: {message}", noDiagram: "This project has no block diagram in it.",
  downloaded: "Downloaded {name}.",

  arrows: "Arrows", arrowEnd: "Arrow at end", arrowStart: "Arrow at start", arrowBoth: "Arrows at both ends", arrowNone: "No arrows",
  portRow: "Port {id}, side {side}", removePort: "Remove",
  fieldName: "Name (inside)", fieldTag: "Tag (outside)", fieldDesc: "Description (under the name)", fieldLink: "Link to child diagram",
  edgeTitle: "Edge {id}", edgeLabel: "Label", labelIs: "Label is", labelText: "Text", labelTex: "LaTeX",
  freeName: "Free end (outside the system)", freeNameIn: "Free end (inside the system)",
  interfaceId: "Interface (id)",
  // BDHOT1 step 4: the linked interface's own fields (unapproved wording)
  ifHead: "Interface {id}", ifShared: "Shared by {n} arrows. A change here changes it for all of them.", ifName: "Name", ifDescription: "Description",
  ifSignals: "Signals", ifNoSignals: "No signals yet.", ifAddSignal: "Add signal", ifRemoveSignal: "Remove", ifRemoveSignalOf: "Remove signal {id}",
  ifSignalName: "Signal", ifSignalNameOf: "Name of signal {id}", ifDirection: "Direction", ifDirectionOf: "Direction of signal {id}", ifWidth: "Width (bits)", ifWidthOf: "Width of signal {id} in bits",
  ifForward: "{from} to {to}", ifBoth: "Both ways", ifUnset: "end not set",
  ifSaved: "Interface {id} saved.", ifSignalAdded: "Signal added.", ifSignalRemoved: "Signal removed.",
  ifGone: "Interface {id} is no longer in the interface list.", ifNotKept: "The browser would not keep the interface, so nothing was changed.", ifUndoNotKept: "The browser would not keep the interface, so its last change stays.",
  ifBadWidth: "Width must be a whole number of bits, 1 to {max}.", ifBadDirection: "Choose a direction from the list.", ifNameUsed: "Another signal already has that name.", ifNoSignal: "That signal is no longer there.",
  interfaceNone: "(no interface)", interfaceNew: "New interface from this arrow", interfaceMissing: "{id} (not in the interface list)",
  interfaceUnlinked: "This arrow has no interface definition yet. Pick one or create a stub.",
  interfaceBothOutside: "Both ends of this arrow are outside the system, so it has no interface to define.",
  interfaceStub: "Create interface stub", interfaceOpen: "Open linked interface",
  interfaceCreated: "Interface {id} created from this arrow and linked.", interfaceOpened: "Opened interface {id} in the Interface Definition tool.", interfaceLinkedOnly: "Linked to interface {id}.",
  labelPosition: "Label position along the edge (%)",

  editorLabel: "Block diagram editor", symbols: "Symbols", search: "Search symbols", count: "Blocks {n}",
  emptyTitle: "Empty diagram", emptyHint: "Choose a symbol in the Symbols pane, then click the canvas.",
  starter: "Start from an example", starterAdded: "Example added. Undo takes it back.",
  keysDo: "Click a block or an edge", keysResult: "Select it; the Selection pane edits its name, tag and labels",
  keysRenameDo: "Double-click a block or an edge", keysRename: "Edit its name or label",
  keysDuplicateDo: "Ctrl+D", keysDuplicate: "Duplicate the selected blocks", duplicated: "Duplicated.", duplicateNone: "Select a block to duplicate.",
};

/** The words in the starter example (starter.js). */
export const STARTER = { first: "Sensor", second: "Amplifier", third: "ADC", fourth: "Processor", label: "Samples", out: "Data" };
export const PLACE_NAMES = { square: "Square", circle: "Circle", triangle: "Triangle", box: "Box", diamond: "Diamond", chevron: "Chevron" };
export const SIZE_NAMES = { small: "Small", medium: "Medium", large: "Large" };
export const SHAPE_NAMES = { rect: "Box", circle: "Circle", triangle: "Triangle", diamond: "Diamond", chevron: "Chevron" };

export const fill = (text, params = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
