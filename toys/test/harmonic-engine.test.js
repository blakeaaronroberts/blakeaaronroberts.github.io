// Resonance Studio's sound maths.
import { factorySample, midiFrequency, noiseSamples, scheduleEnvelope, stepDuration } from "../../assets/js/toys/harmonic-loom/harmonic-engine.js";
import { spectrumBands, surfaceDisplacement } from "../../assets/js/toys/harmonic-loom/harmonic-surface.js";

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const close = (a, b) => Math.abs(a - b) < 1e-8;

Deno.test("swing alternates step lengths without changing the paired duration", () => {
  const base = 60 / 120 / 4;
  assert(close(stepDuration(120, 0.4, 0), base * 1.4), "even step is not delayed");
  assert(close(stepDuration(120, 0.4, 1), base * 0.6), "odd step is not shortened");
  assert(close(stepDuration(120, 0.4, 0) + stepDuration(120, 0.4, 1), base * 2), "swing changed pair duration");
  assert(close(midiFrequency(69), 440) && close(midiFrequency(81), 880), "note frequency is incorrect");
});

Deno.test("ADSR releases from the actual level when a gate ends mid-attack or mid-decay", () => {
  const events = [];
  const gain = {
    setValueAtTime: (level, time) => events.push(["set", level, time]),
    linearRampToValueAtTime: (level, time) => events.push(["ramp", level, time])
  };
  const envelope = { attack: 0.2, decay: 0.4, sustain: 0.2, release: 0.3 };
  assert(close(scheduleEnvelope(gain, 1, 0.1, envelope), 1.4), "release end is incorrect");
  assert(close(events[1][1], 0.5) && close(events[1][2], 1.1), "short gate did not stop during attack");
  assert(close(events[2][1], 0) && close(events[2][2], 1.4), "attack release is incorrect");
  events.length = 0;
  scheduleEnvelope(gain, 1, 0.4, envelope);
  assert(close(events[2][1], 0.6) && close(events[2][2], 1.4), "short gate did not stop during decay");
  assert(close(events.at(-1)[2], 1.7), "decay release is incorrect");
});

Deno.test("noise colors and factory pads produce bounded, distinct audio", () => {
  function random() {
    let seed = 123456;
    return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x100000000; };
  }
  const white = noiseSamples("white", 8192, random());
  const pink = noiseSamples("pink", 8192, random());
  const brown = noiseSamples("brown", 8192, random());
  const roughness = data => data.slice(1).reduce((sum, item, index) => sum + (item - data[index]) ** 2, 0);
  assert(roughness(white) > roughness(pink) && roughness(pink) > roughness(brown), "noise colors are not spectrally distinct");
  for (const data of [white, pink, brown, ...Array.from({ length: 16 }, (_, index) => factorySample(index, 8000))]) {
    assert(data.some(sample => sample !== 0), "generated audio is silent");
    assert(data.every(sample => Number.isFinite(sample) && Math.abs(sample) <= 1), "generated audio is invalid");
  }
  const first = factorySample(0, 8000), second = factorySample(0, 8000);
  assert(first.every((sample, index) => sample === second[index]), "factory pad is not repeatable");
});

Deno.test("surface bands capture FFT peaks and remain quiet without a signal", () => {
  const sampleRate = 48000, fftSize = 4096;
  const data = new Float32Array(fftSize / 2).fill(-Infinity);
  const silent = spectrumBands(data, sampleRate, fftSize, 36);
  assert(silent.every(band => band === 0), "silent FFT created a peak");
  data[Math.round(440 * fftSize / sampleRate)] = -18;
  const bands = spectrumBands(data, sampleRate, fftSize, 36);
  const index = Math.floor(Math.log(440 / 32) / Math.log(12000 / 32) * 36);
  assert(bands[index] === 1, "440 Hz peak was missed");
  assert(bands[0] === 0 && bands.at(-1) === 0, "peak appeared at unrelated frequencies");
  const quiet = spectrumBands(null, sampleRate, fftSize, 36);
  assert(quiet.every(band => band === 0), "uninitialized FFT created a peak");
});

Deno.test("surface height follows magnitude and real waveform motion", () => {
  assert(surfaceDisplacement(0, 0, 0.2, 0.05) === 0, "silence moved the surface");
  assert(surfaceDisplacement(1, 0, 0.2, 0.05) > surfaceDisplacement(0.5, 0, 0.2, 0.05), "stronger spectrum did not rise higher");
  assert(surfaceDisplacement(1, 1, 0.2, 0.05) > surfaceDisplacement(1, -1, 0.2, 0.05), "waveform did not move the surface");
  assert(surfaceDisplacement(1, 0, 0, 0) === 0, "zero display gains did not remove displacement");
});
