// Double-click edits (NB1, Blake's note). What a double-click on a port, a label or an element edits, and writing the
// typed text back. No DOM; app.js draws the text box (typeOnCanvas).
//
// - A port or a free label under the pointer wins over the element beneath it.
// - An element edits its own label; a drawn block edits its block text. A module's block is not edited here: a
//   double-click on it opens it (F22.2).

import { EDIT } from "./strings.js";
import * as D from "./doc.js";
import { BLOCK, geometryOf } from "./block.js";

/** Does selecting this open the Selection pane? Elements, ports and free labels do (wires have no pane of their own to open). */
export const opensSelectionPane = (sel) => !!(sel.elements?.length || sel.ports?.length || sel.labels?.length);

/**
 * What a double-click at `hits` (from hitTest, nearest first) edits: {kind, id|index, name, text}, or null for nothing to
 * edit. `instanceOf(element)` names the module a block is an instance of, else null.
 */
export function editRequest(doc, hits, instanceOf) {
  const port = hits.find((h) => h.kind === "port");
  if (port) return { kind: "port", id: port.id, name: EDIT.portLabel, text: doc.ports.find((p) => p.id === port.id)?.label ?? "" };
  const label = hits.find((h) => h.kind === "label");
  if (label) return { kind: "label", index: label.index, name: EDIT.label, text: doc.labels[label.index]?.text ?? "" };
  const body = hits.find((h) => h.kind === "element");
  const el = body && doc.elements.find((e) => e.id === body.id);
  if (!el || instanceOf(el)) return null;
  const text = el.type === BLOCK ? (geometryOf(el.params)?.params.label ?? el.params?.label ?? "") : (el.label ?? "");
  return { kind: "element", id: el.id, name: EDIT.blockLabel, text };
}

/** The document with the typed text written to what `req` names. Throws a readable error for text that is not allowed. */
export function applyEdit(doc, pack, req, text) {
  const v = text.trim();
  if (req.kind === "port") return D.setPort(doc, pack, req.id, { label: v });
  if (req.kind === "label") {
    if (!v) throw new Error("A label needs some text; delete it to remove it.");
    return D.setLabel(doc, req.index, { text: v });
  }
  const el = doc.elements.find((e) => e.id === req.id);
  if (el?.type === BLOCK) return D.setBlockParams(doc, pack, req.id, { label: v });
  return D.setElementLabel(doc, req.id, v);
}
