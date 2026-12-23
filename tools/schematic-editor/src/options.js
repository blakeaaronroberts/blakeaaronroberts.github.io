// The Schematic Editor's saved view options (the editor's OPTIONS key). Pure: app.js reads the stored text through readOptions.
//
// Version 2 turned level tags on by default (UXFIX-E: logic levels are never colour alone). The editor saves its whole
// options object, so every file saved before v2 holds levelTags from the old default; readOptions drops that once.

export const OPTIONS_VERSION = 2;

export const DEFAULT_OPTIONS = Object.freeze({
  optionsVersion: OPTIONS_VERSION,
  frame: null, scale: 1, labelPt: null,
  levelTags: true, levelTagPt: null, levelTagColour: false,
  netNames: true, timingMarker: true, timingColour: false,
  drafts: false, grid: 1, canvas: "auto", exportDark: false,
});

/** The options from saved text (or null): stored values win, the defaults fill the rest. Unreadable text gives the defaults. */
export function readOptions(text) {
  let saved = {};
  try { saved = JSON.parse(text ?? "{}") ?? {}; } catch { saved = {}; }
  if (typeof saved !== "object" || Array.isArray(saved)) saved = {};
  if (saved.optionsVersion !== OPTIONS_VERSION) delete saved.levelTags;   // pre-v2: the old default was false, not a choice
  return { ...DEFAULT_OPTIONS, ...saved, optionsVersion: OPTIONS_VERSION };
}
