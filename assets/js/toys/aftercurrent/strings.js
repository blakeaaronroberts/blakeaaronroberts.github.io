// Aftercurrent on-screen strings (STR1). Edit strings.md beside this file, then /updatestrings.
export const S = {
  "range": {
    "mu": "Gain μ",
    "omega": "Natural ω",
    "sigma": "Disorder σ",
    "beta": "Nonlinear β",
    "K": "Coupling K",
    "alpha": "Reactive α",
    "F": "Drive F",
    "wd": "Drive ωd",
    "dt": "Step Δt"
  },
  "preset": [
    "Counter-rotating spirals",
    "Synchronization",
    "Spiral formation",
    "Wave interference",
    "Turbulence",
    "Vortex ring"
  ],
  "presetNote": [
    "Opposite winding · detuning ±0.09",
    "Random phases",
    "Single winding",
    "Two coherent drives",
    "Disordered phases",
    "Eight alternating spiral cores"
  ],
  "visual": {
    "persistence": "Persistence",
    "intensity": "Intensity",
    "contrast": "Contrast",
    "offset": "Phase offset"
  },
  "mode": {
    "Electric Nebula": "Electric Nebula",
    "Liquid Electricity": "Liquid Electricity",
    "Mathematical Hallucination": "Mathematical Hallucination",
    "Living Circuitry": "Living Circuitry",
    "Flow": "Flow",
    "Storm": "Storm",
    "Crystal": "Crystal"
  },
  "tool": {
    "Probe": "Probe",
    "Vortex pair": "Vortex pair",
    "Impulse": "Impulse",
    "Drive": "Drive",
    "Detune": "Detune",
    "Erase": "Erase",
    "Inspect": "Inspect"
  },
  "brush": {
    "phase": "Phase"
  },
  "scope": {
    "window": "Window t",
    "scale": "Scale · 0 auto",
    "length": "Portrait t",
    "trail": "Trail fade"
  },
  "levels": {
    "rate": "t / second",
    "gain": "Gain"
  },
  "visibility": {
    "probes": "probes",
    "markers": "markers",
    "legend": "legend"
  },
  "plot": {
    "trace": "Oscilloscope",
    "portrait": "Phase portrait",
    "frequency": "Frequency spectrum",
    "phase": "Phase difference",
    "coherence": "Synchronization"
  },
  "tabs": [
    "System",
    "Measure",
    "Compare",
    "Sound"
  ],
  "slider": "{label} slider",
  "target": {
    "both": "Both"
  },
  "button": {
    "run": "Run",
    "pause": "Pause",
    "freeze": "Freeze",
    "resume": "Resume",
    "less": "Less",
    "instruments": "Instruments",
    "fill": "Fill",
    "fitGrid": "Fit grid",
    "outline": "Outline",
    "expandAll": "Expand all",
    "enableSound": "Enable sound",
    "disableSound": "Disable sound"
  },
  "warn": {
    "selectSpatial": "Select a spatial view to edit cells",
    "restore": "{error} · Restore checkpoint"
  },
  "guide": {
    "world": "World {world} · ",
    "difference": "Difference",
    "reference": "Isolated reference at the current settings, with zero detuning, drive and coupling. The attracting radius is {radius} and the steady angular frequency is {frequency} rad/t. Compare the probe rates above with this prediction.",
    "decay": "At this gain, a nonzero isolated oscillator without forcing decays toward zero. The late-time phase becomes unreliable as the amplitude vanishes.",
    "population": "{count} oscillators · {total} winding detections (+{plus} / −{minus})",
    "differenceMode": "Each pixel encodes the magnitude of the local complex voltage difference. Section 12 derives the RMS measurement. The readings above describe the selected world.",
    "modes": [
      "Blue and pink filaments pick out different parts of each voltage cycle. The faint trails follow the local change in phase. Texture and glow help separate the wavefronts.",
      "Slopes in the voltage surface catch the light. A ripple marks a change in the voltages of neighboring cells.",
      "Eight mirrored sectors sample the same field. A single change appears in many places. Switch to Flow to locate the original cell.",
      "Each trace follows a local phase gradient. Its color changes as the cells move through their cycles. The paths show which way phase changes fastest.",
      "Color follows the angle of the oscillator. Brightness depends on both phase and amplitude. Look for places where every hue meets.",
      "Brightness tracks the magnitude of the voltage derivative. Even a perfectly steady oscillation has a nonzero derivative. The signs indicate the direction of spatial phase winding.",
      "The central Fourier coefficient is the sum of all complex cell voltages. Peaks farther out correspond to more closely spaced waves. Return to Flow to edit individual cells."
    ],
    "phaseDifference": "Phase difference  {degrees}°",
    "phaseUndefined": "Phase undefined at low amplitude"
  },
  "legend": {
    "art": [
      "phase current",
      "voltage relief",
      "folded phase",
      "neighbor coupling"
    ],
    "crystal": "log(1 + |FFT|)  ·  cycles / lattice",
    "storm": "|dz/dt|  ·  + / − winding"
  },
  "scopeText": {
    "defects": "defects +{plus} / −{minus}",
    "cells": "{value} cells",
    "collecting": "Collecting samples"
  },
  "storage": {
    "saved": "Saved",
    "replace": "Replace {name}?",
    "delete": "Delete {name}?"
  }
};

/** Puts values into the {name} slots of a template. */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (slot, name) => (name in values ? String(values[name]) : slot));
