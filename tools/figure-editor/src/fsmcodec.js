// SHELL1.11: the FSM module's file in the project ZIP is fsm/0.1 text; the module keeps its own file (fsm-diagram) in storage.
// This turns one into the other, through the FSM Editor's index.js (the Schematic Editor does not import that tool).
//
//   fromStored(text)   the stored FSM Editor file -> fsm/0.1 text; throws when it is not one
//   toStored(text)     fsm/0.1 text -> the FSM Editor's own file (states placed by the suite's layout); throws the reason when it can not be drawn
import { fromFsm, toFsm } from "../../fsm-editor/src/index.js";

const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
/** Between fsm/0.1 text (the project ZIP) and the FSM Editor's own stored file. */
export const fsmCodec = {
  fromStored(text) {
    const d = JSON.parse(text);
    if (!d || !Array.isArray(d.states) || !d.machine) throw new Error("this is not a state machine file");
    return json(toFsm(d));
  },
  toStored(text) { return json(fromFsm(JSON.parse(text))); },
};
