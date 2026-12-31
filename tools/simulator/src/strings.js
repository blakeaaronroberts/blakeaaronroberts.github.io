// The Simulator's on-screen strings (STR1.15). Edit them in ../strings.md.
// Slots are {name}; fill() puts the values in.

export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (m, k) => (Object.hasOwn(values, k) ? String(values[k]) : m));

export const S = {
  run: "Run", pause: "Pause", step: "Step", back: "Back", reset: "Reset", speed: "Speed", goto: "Go to t", go: "Go",
  speeds: ["1 per s", "2 per s", "5 per s", "10 per s", "50 per s"],
  delays: "Unit delays", filter: "Filter", outputs: "Show element outputs", copyLog: "Copy log", copyReport: "Copy report", saveLog: "Save log",
  withCircuit: "Include circuit in report",
  stimulus: "Stimulus", fill: "Fill", fillWith: "with", period: "period", apply: "Apply", clock: "Clock", hold: "Hold",
  openScenario: "Open scenario", saveScenario: "Save scenario", circuit: "Circuit", openCircuit: "Open circuit", inWorkbench: "Open in the Workbench",
  breakpoints: "Breakpoints", breakOn: "Break on", anyChange: "any change", set: "Set", none: "None set.",
  noCircuit: "No circuit loaded.", runNoCircuit: "Nothing to run: no circuit is loaded. Pick one from the Circuit list or open a circuit file.", noInputs: "The circuit has no input ports.",
  beforeRun: "Before the run. Press Step or Run.", copied: "Copied.", copyFailed: "Could not copy. Select the log and copy it by hand.",
  atEnd: "End of the run.",
  undo: "Undo", redo: "Redo", state: "Start state and forces", startState: "Start state", stateOf: "of", force: "Force", forceAt: "at", forceFrom: "from step", forceTo: "to step", addForce: "Add", clearState: "Not set",
  noState: "No start state or force set.", poke: "Poke", pokeTip: "Append a step with this input flipped, from the values at the playhead",
  noStateElements: "The circuit has no flip-flop or latch with stored state.",
  gridLabel: "Stimulus grid: one row per step, one column per input",
  logLabel: "Simulation log",
  waves: "Waveforms", waveZoomIn: "Zoom in", waveZoomOut: "Zoom out", waveFit: "Fit", waveLeft: "Pan left", waveRight: "Pan right", waveUp: "Move up", waveDown: "Move down",
  waveSignals: "Signals", waveNone: "No signals shown.", outputWave: "Waveforms",
  outputLog: "Simulation log", outputGrid: "Stimulus grid",   // names of the outputs in the shared Copy and Export controls (EX1C)
  title: "Simulator", transport: "Transport", logHeading: "Log", headIndex: "#", headLabel: "Label", headDur: "Dur",
  fillInput: "Input to fill", fillPattern: "Pattern", clockPeriod: "Clock period in steps",
  startLevel: "Start level", forceLevel: "Force level", signal: "Signal", level: "Level",
  addStep: "Add a step after step {step}", addStepTip: "Add a step after this one",
  deleteStep: "Delete step {step}", deleteStepTip: "Delete this step",
  stepLabel: "Label of step {step}", stepDuration: "Duration of step {step}", cell: "{input}, step {step}: {level}",
  badCircuit: "Could not open that circuit: {error}", badCircuitFile: "Could not read that circuit: {error}", badScenario: "Could not open that scenario: {error}",
  cannotSimulate: "Cannot simulate: {error}", logError: "error: {error}",
  dropped: "{n} breakpoint(s) removed: the signal is no longer in the circuit.",
  stoppedAt: "Stopped at breakpoint: {what}, t={t}.", breakpointAt: "Breakpoint: {what}.", badTime: "Enter a time as a number.",
  position: "t={t}   step {step} of {last}   instant {instant} of {count}",
  earlier: "({n} earlier lines not shown; Copy log has them all)",
  startsAt: "{id} starts at {level}", startOf: "start state of {id}", forced: "{net} forced to {level}, steps {from} to {to}", forceOn: "force on {net}",
  removeEntry: "Remove the {what}", removeBreakpoint: "Remove the breakpoint on {signal}",
};

/** Domain-mode notes (EMB1.7, modes.js). */
export const MODE = {
  noInputs: "Add an input port in the Schematic to drive the circuit.",
  noStateElements: "Add a flip-flop or latch in the Schematic to give the circuit stored state.",
};

/** Lines of the log and the notes above it (log.js). */
export const LOG = {
  noModel: "note: {id} ({type}) has no simulation model; nothing drives its outputs.",
  circuitLine: "{schema}  circuit {circuit}  scenario {scenario}",
  sizeLine: "{signals} signals, {steps} steps, end t={end}",
  forced: "note: {net} is forced from step {from} to step {to}.",
  step: "-- step {index} (t={start} to {end})",
  noChange: "t={t}  no change",
  warning: "warning: {kind} in step {step}: {signals}",
  end: "-- end of run at t={end}",
  allSimulated: "Every element in this circuit simulates.",
  notSimulated: "Not simulated: {list}. Nothing drives their outputs.",
  notYet: "Not simulated yet in any circuit: {list}. A decoder wider than 1 bit is refused. A register file or SRAM shows its words in the log only when its params.trace is \"words\".",
};
