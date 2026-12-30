// How an arrow's ends compare with an interface's ends.
import { SYSTEM, OUTSIDE } from "./schema.js";

/** "system" stands for any block; an unset end stands for nothing. */
const same = (want, got) => want === got || (want === SYSTEM && got !== OUTSIDE);
/** True when the arrow and the interface join the same two ends, in the same direction. */
export const fits = (i, arrow) => same(i.from, arrow.from) && same(i.to, arrow.to);
