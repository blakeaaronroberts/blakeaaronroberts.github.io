// U1.1: the start chooser. Pure decisions only; the dialog itself is built in app.js.
import { START } from "./strings.js";

/** The three ways to start, in order. `key` is the key that chooses it. */
export const CHOICES = [
  { id: "example", key: "1" },
  { id: "empty", key: "2" },
  { id: "open", key: "3" },
];

export const EXAMPLE_STATUS = START.aFullAdderToStart;
export const EMPTY_STATUS = START.pickAnElementOnThe;

/** "chooser" only when nothing was opened by link and there is no autosave; otherwise the figure loads as before. */
export function startAction({ opened, saved }) {
  return !opened && !saved ? "chooser" : "none";
}

/** The choice a key makes, or null. Escape is the same as Empty figure. */
export function choiceForKey(key) {
  if (key === "Escape") return "empty";
  return CHOICES.find((c) => c.key === key)?.id ?? null;
}
