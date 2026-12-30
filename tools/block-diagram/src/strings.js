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
  connectStart: "Start the edge on a port or on empty canvas, not inside a block.", connectMiss: "Drop the edge on another port. One end may be on empty canvas, clear of every block.",
  blockRemoved: "Block removed.", edgeRemoved: "Edge removed.", storageFailed: "Could not save to this browser.",
  opened: "Opened {name}.", openFailed: "Could not open {name}: {message}", noDiagram: "This project has no block diagram in it.",
  downloaded: "Downloaded {name}.",

  arrows: "Arrows", arrowEnd: "Arrow at end", arrowStart: "Arrow at start", arrowBoth: "Arrows at both ends", arrowNone: "No arrows",
  portRow: "Port {id}, side {side}", removePort: "Remove",
  fieldName: "Name (inside)", fieldTag: "Tag (outside)", fieldDesc: "Description (under the name)", fieldLink: "Link to child diagram",
  edgeTitle: "Edge {id}", edgeLabel: "Label", labelIs: "Label is", labelText: "Text", labelTex: "LaTeX",
  freeName: "Free end (outside the system)",
  interfaceId: "Interface (id)",
  interfaceNone: "(no interface)", interfaceNew: "New interface from this arrow", interfaceMissing: "{id} (not in the interface list)",
  interfaceUnlinked: "This arrow has no interface definition yet. Pick one or create a stub.",
  interfaceStub: "Create interface stub", interfaceOpen: "Open linked interface",
  interfaceCreated: "Interface {id} created from this arrow and linked.", interfaceOpened: "Opened interface {id} in the Interface Definition tool.", interfaceLinkedOnly: "Linked to interface {id}. Edit it in the Interface Definition tool.",
  labelPosition: "Label position along the edge (%)",

  editorLabel: "Block diagram editor", symbols: "Symbols", search: "Search symbols", count: "Blocks {n}",
  emptyTitle: "Empty diagram", emptyHint: "Choose a symbol in the Symbols pane, then click the canvas.",
  keysDo: "Click a block or an edge", keysResult: "Select it; the Selection pane edits its name, tag and labels",
};

export const PLACE_NAMES = { square: "Square", circle: "Circle", triangle: "Triangle", box: "Box", diamond: "Diamond", chevron: "Chevron" };
export const SIZE_NAMES = { small: "Small", medium: "Medium", large: "Large" };
export const SHAPE_NAMES = { rect: "Box", circle: "Circle", triangle: "Triangle", diamond: "Diamond", chevron: "Chevron" };

export const fill = (text, params = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
