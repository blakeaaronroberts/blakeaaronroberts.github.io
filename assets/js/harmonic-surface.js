// Resonance Studio's spectrum surface: analyser data in, heights out. Pure; no DOM.
/** `count` bands spaced evenly in pitch from 32 Hz to 12 kHz: the loudest bin of each, with -96 to -18 dB mapped to 0 to 1. */
export function spectrumBands(data, sampleRate, fftSize, count) {
  const binWidth = sampleRate / fftSize;
  const maximum = Math.min(12000, sampleRate / 2);
  return Array.from({ length: count }, (_, index) => {
    const low = 32 * (maximum / 32) ** (index / count);
    const high = 32 * (maximum / 32) ** ((index + 1) / count);
    if (!data) return 0;
    let first = Math.max(0, Math.ceil(low / binWidth));
    let last = Math.min(data.length - 1, Math.floor(high / binWidth));
    if (first > last) first = last = Math.min(data.length - 1, Math.round(Math.sqrt(low * high) / binWidth));
    let db = -Infinity;
    for (let bin = first; bin <= last; bin++) db = Math.max(db, data[bin]);
    return Math.max(0, Math.min(1, (db + 96) / 78));
  });
}

/** A surface point's height from its band's level and the waveform sample. */
export function surfaceDisplacement(magnitude, waveform, peakGain, waveGain) {
  const wave = Math.max(-1, Math.min(1, waveform));
  return magnitude * peakGain * (0.6 + 0.4 * wave) + wave * waveGain;
}
