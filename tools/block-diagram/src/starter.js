// The starter example the empty canvas offers (BDHOT1 step 5): a signal chain that shows names, arrows, a label and an open arrow.
// Pure: a document in, a document out. Its words are in strings.js.
import * as D from "./doc.js";
import { STARTER } from "./strings.js";

const GAP = 180, SIZE = [5, 3], MID = 3;   // px between left edges; modules; the grid mark half way down a side

/** `doc` with the example added; its title stays. */
export function starter(doc) {
  const ids = [];
  for (const [i, name] of [STARTER.first, STARTER.second, STARTER.third, STARTER.fourth].entries()) {
    const r = D.addBlock(doc, "square", [i * GAP, 0], SIZE);
    ids.push(r.id); doc = D.setBlockField(r.doc, r.id, "name", name);
  }
  let last;
  for (let i = 1; i < ids.length; i++) ({ doc, id: last } = D.addEdge(doc, { block: ids[i - 1], port: `@e${MID}` }, { block: ids[i], port: `@w${MID}` }));
  doc = D.setEdgeLabel(doc, last, { text: STARTER.label });
  return D.addEdge(doc, { block: ids[3], port: `@e${MID}` }, { at: [4 * GAP, 30], name: STARTER.out }).doc;
}
