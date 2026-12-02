export function midiFrequency(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

export function stepDuration(tempo, swing, index) {
  const base = 60 / tempo / 4;
  return base * (index % 2 === 0 ? 1 + swing : 1 - swing);
}

export function scheduleEnvelope(gain, start, gate, envelope) {
  const end = start + gate;
  gain.setValueAtTime(0, start);
  if (gate < envelope.attack) {
    gain.linearRampToValueAtTime(gate / envelope.attack, end);
  } else {
    gain.linearRampToValueAtTime(1, start + envelope.attack);
    const decayTime = Math.min(envelope.decay, gate - envelope.attack);
    const level = 1 - (1 - envelope.sustain) * decayTime / envelope.decay;
    if (decayTime > 0) gain.linearRampToValueAtTime(level, start + envelope.attack + decayTime);
    gain.setValueAtTime(level, end);
  }
  gain.linearRampToValueAtTime(0, end + envelope.release);
  return end + envelope.release;
}

export function noiseSamples(color, length, random = Math.random) {
  const result = new Float32Array(length);
  const bands = new Float32Array(8);
  let brown = 0;
  for (let i = 0; i < length; i++) {
    if (color === "white") {
      result[i] = random() * 2 - 1;
    } else if (color === "pink") {
      let sum = 0;
      for (let band = 0; band < bands.length; band++) {
        if (i % (2 ** band) === 0) bands[band] = random() * 2 - 1;
        sum += bands[band];
      }
      result[i] = sum / bands.length;
    } else if (color === "brown") {
      brown = 0.985 * brown + 0.02 * (random() * 2 - 1);
      result[i] = Math.max(-1, Math.min(1, brown * 3));
    } else {
      throw new RangeError(`Unknown noise color: ${color}`);
    }
  }
  return result;
}

export function factorySample(index, sampleRate) {
  const family = index % 4;
  const variation = Math.floor(index / 4);
  const duration = [0.55, 0.3, 0.16, 0.35][family];
  const result = new Float32Array(Math.ceil(sampleRate * duration));
  let seed = 0x9e3779b9 ^ index;
  let phase = 0;
  let previousNoise = 0;
  for (let i = 0; i < result.length; i++) {
    const time = i / sampleRate;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 0x100000000 * 2 - 1;
    if (family === 0) {
      phase += 2 * Math.PI * (38 + variation * 8 + 130 * Math.exp(-time * 22)) / sampleRate;
      result[i] = 0.8 * Math.sin(phase) * Math.exp(-time * 9);
    } else if (family === 1) {
      phase += 2 * Math.PI * (160 + variation * 40) / sampleRate;
      result[i] = (0.45 * noise + 0.3 * Math.sin(phase)) * Math.exp(-time * 13);
    } else if (family === 2) {
      result[i] = 0.38 * (noise - previousNoise) * Math.exp(-time * (28 + variation * 3));
    } else {
      const burst = Math.exp(-time * 18) + (time > 0.025 ? Math.exp(-(time - 0.025) * 24) : 0);
      result[i] = 0.28 * noise * burst;
    }
    previousNoise = noise;
  }
  return result;
}
