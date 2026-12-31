// Still Point on-screen strings (STR1). Edit strings.md beside this file, then /updatestrings.
export const S = {
  pause: "Pause",
  resume: "Resume",
  motionPaused: "Motion paused",
  fieldActive: "Field active",
  soundOff: "Sound off",
  soundOn: "Sound on",
  soundEnabled: "Sound enabled",
  noWebAudio: "Web Audio is unavailable.",
  audioNotStarted: "Audio could not be started.",
  soundUnavailable: "Sound unavailable.",
  soundUnavailableReason: "Sound unavailable: {reason}",
  closeFailed: "Could not close sound: {reason}",
};

/** Puts values into the {name} slots of a template. */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (slot, name) => (name in values ? String(values[name]) : slot));
